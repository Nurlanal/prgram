package az.sayim.barkod.export

import android.content.Context
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.TextUtils
import android.text.TextPaint
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.ExportRow
import az.sayim.barkod.data.db.SessionEntity
import az.sayim.barkod.excel.XlsxWriter
import az.sayim.barkod.excel.XlsxWriter.Style
import az.sayim.barkod.excel.XlsxWriter.V
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

enum class ExportFormat(val ext: String, val mime: String, val title: String) {
    XLSX("xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Excel (.xlsx)"),
    CSV("csv", "text/csv", "CSV"),
    PDF("pdf", "application/pdf", "PDF"),
}

enum class ExportScope(val title: String) {
    SCANNED("Yalnız skan edilmiş məhsullar"),
    ALL("Bütün məhsullar (skan edilməyənlər 0)"),
}

class ExportService(private val context: Context, private val db: AppDatabase) {

    private val dir get() = File(context.cacheDir, "exports").apply { mkdirs() }

    /** Sətirləri hissə-hissə verir (100.000+ məhsulda yaddaşı qorumaq üçün). */
    private suspend fun forEachRow(session: SessionEntity, scope: ExportScope, block: (ExportRow) -> Unit) {
        val sid = session.id
        if (scope == ExportScope.SCANNED) {
            val items = db.countDao().items(sid)
            val ids = items.map { it.productId }
            val sys = HashMap<Long, Double?>()
            for (chunk in ids.chunked(500)) for (id in chunk) db.productDao().getById(id)?.let { sys[id] = it.systemQty }
            for (it in items) block(ExportRow(it.productId, it.name, it.barcode, it.code, sys[it.productId], it.quantity, it.price))
        } else {
            var after = 0L
            val seen = HashSet<Long>()
            while (true) {
                val chunk = db.productDao().exportChunk(sid, after, 2000)
                if (chunk.isEmpty()) break
                for (r in chunk) { seen += r.productId ?: 0; block(r) }
                after = chunk.last().productId ?: break
            }
            // Bazadan silinmiş, amma sayımda qalan məhsullar
            for (it in db.countDao().items(sid)) if (it.productId !in seen)
                block(ExportRow(it.productId, it.name, it.barcode, it.code, null, it.quantity, it.price))
        }
    }

    suspend fun export(session: SessionEntity, scope: ExportScope, format: ExportFormat): File = withContext(Dispatchers.IO) {
        dir.listFiles()?.forEach { if (System.currentTimeMillis() - it.lastModified() > 86_400_000L) it.delete() }
        val suffix = if (scope == ExportScope.ALL) "_hamisi" else ""
        val file = File(dir, "${Fmt.safeFileName(session.name)}_${Fmt.fileStamp()}$suffix.${format.ext}")
        when (format) {
            ExportFormat.XLSX -> writeXlsx(file, session, scope)
            ExportFormat.CSV -> writeCsv(file, session, scope)
            ExportFormat.PDF -> writePdf(file, session, scope)
        }
        file
    }

    private val headers = listOf("Məhsul adı", "Barkod", "Məhsul kodu", "Sistem üzrə miqdar", "Faktiki say", "Fərq", "Qiymət", "Ümumi məbləğ", "Sayım tarixi")

    private suspend fun writeXlsx(file: File, s: SessionEntity, scope: ExportScope) {
        val date = Fmt.dateTime(s.createdAt)
        var totalQty = 0.0
        var totalSum = 0.0
        var count = 0
        file.outputStream().use { os ->
            XlsxWriter(os).use { x ->
                x.beginSheet("Sayım", listOf(38.0, 17.0, 14.0, 12.0, 11.0, 10.0, 10.0, 14.0, 17.0))
                x.row(headers.map { V.Str(it, Style.HEADER) })
                forEachRow(s, scope) { r ->
                    val sum = r.quantity * r.price
                    totalQty += r.quantity; totalSum += sum; count++
                    x.row(listOf(
                        V.Str(r.name), V.Str(r.barcode ?: ""), V.Str(r.code),
                        r.systemQty?.let { V.Num(it, Style.QTY) } ?: V.Str(""),
                        V.Num(r.quantity, Style.QTY),
                        r.systemQty?.let { V.Num(r.quantity - it, Style.QTY) } ?: V.Str(""),
                        V.Num(r.price, Style.MONEY), V.Num(sum, Style.MONEY), V.Str(date),
                    ))
                }
                x.row(listOf(V.Str("CƏMİ ($count məhsul)", Style.BOLD), V.Str(""), V.Str(""), V.Str(""),
                    V.Num(totalQty, Style.BOLD_QTY), V.Str(""), V.Str(""), V.Num(totalSum, Style.BOLD_MONEY), V.Str("")))
                x.endSheet()

                val unknown = db.countDao().unknown(s.id)
                if (unknown.isNotEmpty()) {
                    x.beginSheet("Tapılmayan barkodlar", listOf(22.0, 12.0, 20.0, 20.0))
                    x.row(listOf("Barkod", "Skan sayı", "İlk skan", "Son skan").map { V.Str(it, Style.HEADER) })
                    for (u in unknown) x.row(listOf(V.Str(u.barcode), V.Num(u.count.toDouble()), V.Str(Fmt.dateTime(u.firstAt)), V.Str(Fmt.dateTime(u.lastAt))))
                    x.endSheet()
                }

                x.beginSheet("Məlumat", listOf(28.0, 40.0), 0)
                x.row(listOf(V.Str("Sayım", Style.TITLE), V.Str(s.name, Style.TITLE)))
                x.row(listOf(V.Str("Sayım tarixi"), V.Str(date)))
                s.completedAt?.let { x.row(listOf(V.Str("Tamamlanma"), V.Str(Fmt.dateTime(it)))) }
                x.row(listOf(V.Str("İxrac"), V.Str(scope.title)))
                x.row(listOf(V.Str("Məhsul sayı"), V.Num(count.toDouble())))
                x.row(listOf(V.Str("Ümumi miqdar"), V.Num(totalQty, Style.QTY)))
                x.row(listOf(V.Str("Ümumi məbləğ"), V.Num(totalSum, Style.MONEY)))
                x.row(listOf(V.Str("Tapılmayan barkodlar"), V.Num(unknown.size.toDouble())))
                x.row(listOf(V.Str("Hazırlanıb"), V.Str(Fmt.dateTime(System.currentTimeMillis()))))
                x.endSheet()
            }
        }
    }

    private suspend fun writeCsv(file: File, s: SessionEntity, scope: ExportScope) {
        val date = Fmt.dateTime(s.createdAt)
        fun q(v: String) = if (v.any { it == ';' || it == '"' || it == '\n' }) "\"" + v.replace("\"", "\"\"") + "\"" else v
        fun n(v: Double) = Fmt.qty(v).replace(",", "")
        file.bufferedWriter(Charsets.UTF_8).use { w ->
            w.write("﻿")
            w.write(headers.joinToString(";")); w.write("\r\n")
            forEachRow(s, scope) { r ->
                w.write(listOf(q(r.name), q(r.barcode ?: ""), q(r.code), r.systemQty?.let { n(it) } ?: "", n(r.quantity),
                    r.systemQty?.let { n(r.quantity - it) } ?: "", "%.2f".format(java.util.Locale.US, r.price),
                    "%.2f".format(java.util.Locale.US, r.quantity * r.price), date).joinToString(";"))
                w.write("\r\n")
            }
        }
    }

    private suspend fun writePdf(file: File, s: SessionEntity, scope: ExportScope) {
        val doc = PdfDocument()
        val pw = 595; val ph = 842; val m = 32f
        val title = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 16f; typeface = Typeface.DEFAULT_BOLD }
        val small = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 9f }
        val bold = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 9f; typeface = Typeface.DEFAULT_BOLD }
        val headBg = Paint().apply { color = 0xFF0D47A1.toInt() }
        val headTxt = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = 9f; typeface = Typeface.DEFAULT_BOLD; color = 0xFFFFFFFF.toInt() }
        val zebra = Paint().apply { color = 0xFFF1F4F9.toInt() }
        val line = Paint().apply { color = 0xFFBDBDBD.toInt(); strokeWidth = 0.5f }
        // sütunlar: №, Ad, Barkod, Kod, Say, Qiymət, Məbləğ
        val cols = floatArrayOf(26f, 185f, 88f, 60f, 50f, 54f, 68f)
        val heads = listOf("№", "Məhsul adı", "Barkod", "Kod", "Say", "Qiymət", "Məbləğ")
        val right = setOf(0, 4, 5, 6)
        val rowH = 15f
        var pageNo = 0
        var page: PdfDocument.Page? = null
        var y = 0f
        fun drawRow(values: List<String>, paint: TextPaint, bg: Paint?) {
            val c = page!!.canvas
            if (bg != null) c.drawRect(m, y, pw - m, y + rowH, bg)
            var x = m
            values.forEachIndexed { i, v ->
                val w = cols[i] - 6
                val t = TextUtils.ellipsize(v, paint, w, TextUtils.TruncateAt.END).toString()
                val tx = if (i in right) x + cols[i] - 3 - paint.measureText(t) else x + 3
                c.drawText(t, tx, y + rowH - 4.5f, paint)
                x += cols[i]
            }
            c.drawLine(m, y + rowH, pw - m, y + rowH, line)
            y += rowH
        }
        fun newPage() {
            page?.let { doc.finishPage(it) }
            pageNo++
            page = doc.startPage(PdfDocument.PageInfo.Builder(pw, ph, pageNo).create())
            y = m
            if (pageNo == 1) {
                page!!.canvas.drawText("Sayım nəticəsi: ${s.name}", m, y + 14, title); y += 24
                page!!.canvas.drawText("Tarix: ${Fmt.dateTime(s.createdAt)}   •   ${scope.title}", m, y + 10, small); y += 18
            }
            drawRow(heads, headTxt, headBg)
        }
        fun footer() {
            page?.canvas?.drawText("Səhifə $pageNo  •  Barkod Sayım (offline)", m, ph - 14f, small)
        }
        newPage()
        var idx = 0
        var tq = 0.0; var ts = 0.0
        forEachRow(s, scope) { r ->
            if (y + rowH > ph - m - 14) { footer(); newPage() }
            idx++
            val sum = r.quantity * r.price
            tq += r.quantity; ts += sum
            drawRow(listOf("$idx", r.name, r.barcode ?: "", r.code, Fmt.qty(r.quantity), Fmt.money(r.price), Fmt.money(sum)),
                small, if (idx % 2 == 0) zebra else null)
        }
        if (y + rowH * 3 > ph - m - 14) { footer(); newPage() }
        drawRow(listOf("", "CƏMİ: $idx məhsul", "", "", Fmt.qty(tq), "", Fmt.money(ts)), bold, zebra)
        val unknown = db.countDao().unknown(s.id)
        if (unknown.isNotEmpty()) {
            y += 6
            page!!.canvas.drawText("Tapılmayan barkodlar: ${unknown.size} (ümumi ${unknown.sumOf { it.count }} skan)", m, y + 10, bold)
            y += 16
        }
        footer()
        doc.finishPage(page!!)
        file.outputStream().use { doc.writeTo(it) }
        doc.close()
    }
}
