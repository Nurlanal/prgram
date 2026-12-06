package az.maas.hesablayici.util

import android.content.ClipData
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import az.maas.hesablayici.domain.MonthRecord
import az.maas.hesablayici.domain.ReportBuilder
import az.maas.hesablayici.domain.SalaryResult
import java.io.File

object ShareHelper {

    fun shareText(context: Context, record: MonthRecord, result: SalaryResult) {
        val text = ReportBuilder.toText(ReportBuilder.build(record, result))
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_SUBJECT, "Maaş hesabatı")
            putExtra(Intent.EXTRA_TEXT, text)
        }
        context.startActivity(Intent.createChooser(intent, "Nəticəni paylaş"))
    }

    fun sharePdf(context: Context, record: MonthRecord, result: SalaryResult) {
        val report = ReportBuilder.build(record, result)
        val dir = File(context.cacheDir, "shared").apply { mkdirs() }
        dir.listFiles()?.forEach { it.delete() }
        val file = File(dir, "maas-${record.key}.pdf")
        writePdf(report, file)

        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "Maaş hesabatı — ${report.subtitle}")
            clipData = ClipData.newRawUri(file.name, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "PDF paylaş"))
    }

    private fun writePdf(report: ReportBuilder.Report, file: File) {
        val pageWidth = 595 // A4, 72 dpi
        val pageHeight = 842
        val margin = 48f
        val doc = PdfDocument()
        val page = doc.startPage(PdfDocument.PageInfo.Builder(pageWidth, pageHeight, 1).create())
        val c = page.canvas

        val emerald = Color.rgb(11, 93, 75)
        val gold = Color.rgb(224, 177, 90)
        val grey = Color.rgb(90, 100, 96)

        // Başlıq zolağı
        val band = Paint().apply { color = emerald }
        c.drawRect(0f, 0f, pageWidth.toFloat(), 120f, band)
        c.drawRect(0f, 120f, pageWidth.toFloat(), 124f, Paint().apply { color = gold })

        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.WHITE; textSize = 26f; typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(205, 239, 229); textSize = 15f }
        c.drawText(report.title, margin, 62f, titlePaint)
        c.drawText("Aylıq hesabat · ${report.subtitle}", margin, 92f, subPaint)

        val label = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(30, 36, 34); textSize = 13f }
        val value = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.rgb(30, 36, 34); textSize = 13f; textAlign = Paint.Align.RIGHT
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val section = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = emerald; textSize = 15f; typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val divider = Paint().apply { color = Color.rgb(220, 226, 224); strokeWidth = 1f }

        var y = 168f
        val right = pageWidth - margin

        fun sectionTitle(text: String) {
            c.drawText(text, margin, y, section)
            y += 12f
            c.drawLine(margin, y, right, y, Paint().apply { color = emerald; strokeWidth = 1.5f })
            y += 22f
        }

        fun row(l: String, v: String) {
            c.drawText(l, margin, y, label)
            c.drawText(v, right, y, value)
            y += 9f
            c.drawLine(margin, y, right, y, divider)
            y += 19f
        }

        sectionTitle("Parametrlər")
        report.parameters.forEach { row(it.label, it.value) }
        y += 14f
        sectionTitle("Nəticə")
        report.results.forEach { row(it.label, it.value) }

        // Yekun kart
        y += 12f
        val box = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(232, 245, 240) }
        c.drawRoundRect(margin, y, right, y + 72f, 14f, 14f, box)
        val finalLabel = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = grey; textSize = 14f }
        val finalValue = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = emerald; textSize = 28f; textAlign = Paint.Align.RIGHT
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        c.drawText(report.finalLabel, margin + 18f, y + 44f, finalLabel)
        c.drawText(report.finalValue, right - 18f, y + 47f, finalValue)

        val foot = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = grey; textSize = 10f }
        c.drawText("Maaş Hesablayıcı ilə offline hesablanıb.", margin, pageHeight - 32f, foot)

        doc.finishPage(page)
        file.outputStream().use { doc.writeTo(it) }
        doc.close()
    }
}
