package az.qiymetcap.print

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.pdf.PdfDocument
import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentInfo
import android.print.PrintManager
import androidx.core.content.FileProvider
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.Product
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream

/** Etiketləri PDF faylına çevirir (hər etiket ayrı səhifə, etiket ölçüsündə). */
object LabelPdf {

    private fun mmToPt(mm: Float) = mm * 72f / 25.4f

    suspend fun create(context: Context, items: List<Pair<Product, Int>>, s: AppSettings): File = withContext(Dispatchers.IO) {
        val hi = s.copy(dpi = 300) // PDF üçün daha kəskin
        val spec = LabelSpec.from(hi)
        val pageW = mmToPt(spec.paperWidthMm).toInt()
        val pageH = mmToPt(spec.heightMm).toInt()
        val doc = PdfDocument()
        val paint = Paint(Paint.FILTER_BITMAP_FLAG)
        var page = 1
        for ((p, copies) in items) {
            if (copies <= 0) continue
            val bmp = LabelRenderer.render(p, hi, spec)
            val printW = mmToPt(spec.printWidthMm)
            val left = (pageW - printW) / 2f
            repeat(copies) {
                val pg = doc.startPage(PdfDocument.PageInfo.Builder(pageW, pageH, page++).create())
                pg.canvas.drawBitmap(bmp, null, RectF(left, 0f, left + printW, pageH.toFloat()), paint)
                doc.finishPage(pg)
            }
            bmp.recycle()
        }
        val dir = File(context.cacheDir, "labels").apply { mkdirs() }
        dir.listFiles()?.forEach { it.delete() }
        val file = File(dir, "etiketler_${Fmt.fileStamp(System.currentTimeMillis())}.pdf")
        FileOutputStream(file).use { doc.writeTo(it) }
        doc.close()
        file
    }

    fun share(context: Context, file: File) {
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.files", file)
        val send = Intent(Intent.ACTION_SEND).apply {
            type = "application/pdf"
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(send, "Etiketləri paylaş").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    fun print(activity: Activity, file: File, spec: LabelSpec) {
        val pm = activity.getSystemService(Context.PRINT_SERVICE) as PrintManager
        val mils = { mm: Float -> (mm / 25.4f * 1000f).toInt() }
        val media = PrintAttributes.MediaSize("qc_${spec.id}", spec.title, mils(spec.paperWidthMm), mils(spec.heightMm))
        val attrs = PrintAttributes.Builder()
            .setMediaSize(media)
            .setColorMode(PrintAttributes.COLOR_MODE_MONOCHROME)
            .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
            .build()
        pm.print("Qiymət etiketləri", object : PrintDocumentAdapter() {
            override fun onLayout(
                oldAttributes: PrintAttributes?, newAttributes: PrintAttributes?, cancellationSignal: CancellationSignal?,
                callback: LayoutResultCallback, extras: Bundle?,
            ) {
                if (cancellationSignal?.isCanceled == true) { callback.onLayoutCancelled(); return }
                val info = PrintDocumentInfo.Builder(file.name)
                    .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                    .build()
                callback.onLayoutFinished(info, oldAttributes != newAttributes)
            }

            override fun onWrite(
                pages: Array<out PageRange>?, destination: ParcelFileDescriptor, cancellationSignal: CancellationSignal?,
                callback: WriteResultCallback,
            ) {
                try {
                    FileInputStream(file).use { input ->
                        FileOutputStream(destination.fileDescriptor).use { output -> input.copyTo(output) }
                    }
                    callback.onWriteFinished(arrayOf(PageRange.ALL_PAGES))
                } catch (e: Exception) {
                    callback.onWriteFailed(e.message)
                }
            }
        }, attrs)
    }
}
