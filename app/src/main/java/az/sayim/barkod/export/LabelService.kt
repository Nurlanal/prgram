package az.sayim.barkod.export

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.text.TextUtils
import az.sayim.barkod.data.db.PrintItemEntity
import az.sayim.barkod.ui.components.BarcodeRender
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream

/** Etiket ölçüləri (mm). A4 vərəqdə şəbəkə ilə, termal printerdə hər səhifə bir etiketdir. */
enum class LabelSize(val title: String, val wMm: Float, val hMm: Float, val cols: Int = 1, val rows: Int = 1) {
    T58x40("58 × 40 mm — termal printer", 58f, 40f),
    T40x30("40 × 30 mm — termal printer", 40f, 30f),
    T58x30("58 × 30 mm — termal printer", 58f, 30f),
    A4_24("A4 vərəq — 24 etiket (70 × 37 mm)", 70f, 37.125f, 3, 8),
    A4_40("A4 vərəq — 40 etiket (52.5 × 29.7 mm)", 52.5f, 29.7f, 4, 10),
}

class LabelService(private val context: Context) {
    private fun pt(mm: Float) = mm * 72f / 25.4f

    /** Bütün etiketləri (nüsxə sayına görə) PDF-ə çəkir. */
    suspend fun createPdf(items: List<PrintItemEntity>, size: LabelSize, showCode: Boolean): File = withContext(Dispatchers.IO) {
        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(dir, "qiymet_etiketleri_${Fmt.fileStamp()}.pdf")
        val labels = items.flatMap { item -> List(item.copies.coerceAtLeast(1)) { item } }
        val doc = PdfDocument()
        val sheet = size.cols * size.rows > 1
        val pageW = if (sheet) pt(210f) else pt(size.wMm)
        val pageH = if (sheet) pt(297f) else pt(size.hMm)
        val perPage = size.cols * size.rows
        val lw = pt(size.wMm); val lh = pt(size.hMm)
        val offX = (pageW - lw * size.cols) / 2; val offY = (pageH - lh * size.rows) / 2
        var index = 0
        var pageNo = 0
        while (index < labels.size || pageNo == 0) {
            pageNo++
            val page = doc.startPage(PdfDocument.PageInfo.Builder(pageW.toInt(), pageH.toInt(), pageNo).create())
            for (k in 0 until perPage) {
                if (index >= labels.size) break
                val c = k % size.cols; val r = k / size.cols
                val rect = RectF(offX + c * lw, offY + r * lh, offX + (c + 1) * lw, offY + (r + 1) * lh)
                drawLabel(page.canvas, rect, labels[index], showCode, sheet)
                index++
            }
            doc.finishPage(page)
            if (labels.isEmpty()) break
        }
        FileOutputStream(file).use { doc.writeTo(it) }
        doc.close()
        file
    }

    internal fun drawLabel(cv: Canvas, r: RectF, item: PrintItemEntity, showCode: Boolean, border: Boolean, pixelSnap: Boolean = false) {
        val pad = r.height() * 0.06f
        if (border) cv.drawRect(r, Paint().apply { style = Paint.Style.STROKE; color = Color.LTGRAY; strokeWidth = 0.5f })
        val inner = RectF(r.left + pad, r.top + pad, r.right - pad, r.bottom - pad)
        val h = inner.height()

        // 1) Ad (2 sətrə qədər)
        val nameP = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = h * 0.14f; typeface = Typeface.DEFAULT_BOLD; color = Color.BLACK }
        val layout = StaticLayout.Builder.obtain(item.name, 0, item.name.length, nameP, inner.width().toInt())
            .setMaxLines(2).setEllipsize(TextUtils.TruncateAt.END).setAlignment(Layout.Alignment.ALIGN_NORMAL).build()
        cv.save(); cv.translate(inner.left, inner.top); layout.draw(cv); cv.restore()
        val nameBottom = inner.top + layout.height

        // 2) Barkod (aşağıda)
        val digitsP = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = h * 0.09f; typeface = Typeface.MONOSPACE; color = Color.BLACK; textAlign = Paint.Align.CENTER }
        val bars = item.barcode?.let { BarcodeRender.modules(it) }
        var bottom = inner.bottom
        if (bars != null) {
            cv.drawText(item.barcode!!, inner.centerX(), bottom - digitsP.descent(), digitsP)
            bottom -= digitsP.textSize + 1f
            val barH = h * 0.24f
            // termal printerdə hər modul tam nöqtə olmalıdır, əks halda zolaqlar bulanıq çıxır
            val m = if (pixelSnap) Math.floor((inner.width() * 0.92f / bars.size).toDouble()).toFloat().coerceAtLeast(1f)
                else inner.width() * 0.92f / bars.size
            val bw = m * bars.size
            val x0 = if (pixelSnap) Math.round(inner.centerX() - bw / 2).toFloat() else inner.centerX() - bw / 2
            val black = Paint().apply { color = Color.BLACK }
            var i = 0
            while (i < bars.size) {
                if (bars[i]) { var j = i; while (j < bars.size && bars[j]) j++; cv.drawRect(x0 + i * m, bottom - barH, x0 + j * m, bottom, black); i = j } else i++
            }
            bottom -= barH + h * 0.03f
        }

        // 3) Qiymət — qalan sahədə ən böyük ölçüdə
        val price = Fmt.money(item.price) + " ₼"
        val avail = (bottom - nameBottom).coerceAtLeast(h * 0.2f)
        val priceP = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { typeface = Typeface.DEFAULT_BOLD; color = Color.BLACK; textAlign = Paint.Align.CENTER }
        var size = avail * 0.85f
        priceP.textSize = size
        val maxW = inner.width() * (if (showCode && item.code.isNotEmpty()) 0.72f else 0.98f)
        while (priceP.measureText(price) > maxW && size > 4f) { size -= 0.5f; priceP.textSize = size }
        val baseline = nameBottom + avail / 2 + (-priceP.ascent() - priceP.descent()) / 2
        val px = if (showCode && item.code.isNotEmpty()) inner.left + maxW / 2 else inner.centerX()
        cv.drawText(price, px, baseline, priceP)
        if (showCode && item.code.isNotEmpty()) {
            val codeP = TextPaint(Paint.ANTI_ALIAS_FLAG).apply { textSize = h * 0.09f; color = Color.DKGRAY; textAlign = Paint.Align.RIGHT }
            cv.drawText(TextUtils.ellipsize(item.code, codeP, inner.width() * 0.26f, TextUtils.TruncateAt.END).toString(),
                inner.right, baseline, codeP)
        }
    }

    /**
     * Etiketi termal printer üçün şəkil kimi çəkir. [widthDots] — printerin nöqtə eni
     * (203 dpi printerdə 1 mm = 8 nöqtə). Hündürlük etiketin nisbətinə görə hesablanır.
     */
    fun renderBitmap(item: PrintItemEntity, size: LabelSize, showCode: Boolean, widthDots: Int): android.graphics.Bitmap {
        val w = (widthDots / 8) * 8
        val h = (w * size.hMm / size.wMm).toInt()
        val bmp = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888)
        val cv = Canvas(bmp)
        cv.drawColor(Color.WHITE)
        drawLabel(cv, RectF(0f, 0f, w.toFloat(), h.toFloat()), item, showCode, false, pixelSnap = true)
        return bmp
    }

    /** Android çap xidməti (USB/Wi-Fi/Bluetooth printer plaginləri və ya "PDF kimi saxla"). İnternet tələb etmir. */
    fun print(activityContext: Context, pdf: File, size: LabelSize) {
        val pm = activityContext.getSystemService(Context.PRINT_SERVICE) as PrintManager
        val media = if (size.cols * size.rows > 1) PrintAttributes.MediaSize.ISO_A4
        else PrintAttributes.MediaSize("label_${size.name}", size.title, (size.wMm / 25.4f * 1000).toInt(), (size.hMm / 25.4f * 1000).toInt())
        val attrs = PrintAttributes.Builder().setMediaSize(media).setMinMargins(PrintAttributes.Margins.NO_MARGINS).build()
        pm.print("Qiymət etiketləri", object : PrintDocumentAdapter() {
            override fun onLayout(old: PrintAttributes?, new: PrintAttributes?, cancel: CancellationSignal?, cb: LayoutResultCallback, extras: Bundle?) {
                if (cancel?.isCanceled == true) { cb.onLayoutCancelled(); return }
                cb.onLayoutFinished(PrintDocumentInfo.Builder(pdf.name).setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).build(), true)
            }
            override fun onWrite(pages: Array<out PageRange>?, dest: ParcelFileDescriptor, cancel: CancellationSignal?, cb: WriteResultCallback) {
                try {
                    pdf.inputStream().use { input -> FileOutputStream(dest.fileDescriptor).use { input.copyTo(it) } }
                    cb.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
                } catch (e: Exception) { cb.onWriteFailed(e.message) }
            }
        }, attrs)
    }
}
