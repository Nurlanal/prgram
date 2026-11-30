package az.qiymetcap.print

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import az.qiymetcap.barcode.BarcodeUtils
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.Product
import az.qiymetcap.util.Fmt
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.MultiFormatWriter
import com.google.zxing.common.BitMatrix
import kotlin.math.max
import kotlin.math.min

/** Qiymət etiketini printerin nöqtə ölçüsündə ağ-qara Bitmap kimi çəkir. */
object LabelRenderer {

    fun render(product: Product, s: AppSettings, spec: LabelSpec = LabelSpec.from(s)): Bitmap {
        val dpi = s.dpi
        val w = spec.widthDots(dpi)
        val h = spec.heightDots(dpi)
        val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val c = Canvas(bmp)
        c.drawColor(Color.WHITE)
        val dotsPerMm = dpi / 25.4f
        val margin = (1.5f * dotsPerMm)
        val contentW = w - 2 * margin
        var y = margin

        val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.BLACK }

        // Sahələrin nisbi hündürlükləri
        val showStore = s.showStoreName && s.storeName.isNotBlank()
        val barcodeFormat = if (s.showBarcode) BarcodeUtils.labelFormat(product.barcode, s.labelBarcodeFormat) else null
        val showDigits = s.showBarcodeDigits
        val extraLine = buildList {
            if (s.showCode && product.code.isNotBlank()) add("Kod: ${product.code}")
            if (s.showDate) add(Fmt.date(System.currentTimeMillis()))
        }.joinToString("   ")

        val avail = h - 2 * margin
        var wStore = if (showStore) 0.11f else 0f
        var wName = 0.25f
        var wPrice = 0.32f
        var wBar = if (barcodeFormat != null) 0.22f else 0f
        var wDigits = if (showDigits) 0.08f else 0f
        var wExtra = if (extraLine.isNotEmpty()) 0.08f else 0f
        val total = wStore + wName + wPrice + wBar + wDigits + wExtra
        wStore /= total; wName /= total; wPrice /= total; wBar /= total; wDigits /= total; wExtra /= total

        // Mağaza adı
        if (showStore) {
            val bh = avail * wStore
            paint.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            paint.textSize = fitSize(paint, s.storeName.uppercase(), contentW, bh * 0.85f)
            drawCentered(c, paint, ellipsize(paint, s.storeName.uppercase(), contentW), w / 2f, y, bh)
            y += bh
            // ayırıcı xətt
            c.drawRect(margin, y - max(1f, dotsPerMm * 0.25f), w - margin, y, paint)
        }

        // Məhsul adı (2 sətirə qədər)
        run {
            val bh = avail * wName
            paint.typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD)
            val lines = fitLines(paint, product.name, contentW, bh, maxLines = 2)
            val lineH = bh / lines.size
            lines.forEachIndexed { i, line -> drawCentered(c, paint, line, w / 2f, y + i * lineH, lineH) }
            y += bh
        }

        // Qiymət
        run {
            val bh = avail * wPrice
            val priceStr = Fmt.price(product.price)
            val cur = " ${s.currency}"
            val big = Paint(paint).apply { typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) }
            val small = Paint(paint).apply { typeface = Typeface.create(Typeface.SANS_SERIF, Typeface.BOLD) }
            var size = bh * 1.15f
            while (size > 6f) {
                big.textSize = size
                small.textSize = size * 0.45f
                if (big.measureText(priceStr) + small.measureText(cur) <= contentW) break
                size -= 1f
            }
            val totalW = big.measureText(priceStr) + small.measureText(cur)
            val startX = (w - totalW) / 2f
            val fm = big.fontMetrics
            val capH = -fm.ascent * 0.72f
            val baseline = y + (bh + capH) / 2f
            c.drawText(priceStr, startX, baseline, big)
            c.drawText(cur, startX + big.measureText(priceStr), baseline, small)
            y += bh
        }

        // Barkod
        if (barcodeFormat != null) {
            val bh = avail * wBar
            drawBarcode(c, product.barcode, barcodeFormat, margin, y + bh * 0.05f, contentW, bh * 0.95f)
            y += bh
        }
        if (showDigits) {
            val bh = avail * wDigits
            paint.typeface = Typeface.MONOSPACE
            paint.textSize = fitSize(paint, product.barcode, contentW, bh * 0.95f)
            drawCentered(c, paint, product.barcode, w / 2f, y, bh)
            y += bh
        }
        if (extraLine.isNotEmpty()) {
            val bh = avail * wExtra
            paint.typeface = Typeface.SANS_SERIF
            paint.textSize = fitSize(paint, extraLine, contentW, bh * 0.9f)
            drawCentered(c, paint, extraLine, w / 2f, y, bh)
        }
        return bmp
    }

    private fun drawCentered(c: Canvas, p: Paint, text: String, cx: Float, top: Float, boxH: Float) {
        val fm = p.fontMetrics
        val textH = fm.descent - fm.ascent
        val baseline = top + (boxH - textH) / 2f - fm.ascent
        c.drawText(text, cx - p.measureText(text) / 2f, baseline, p)
    }

    private fun fitSize(p: Paint, text: String, maxW: Float, maxH: Float): Float {
        var size = maxH
        while (size > 5f) {
            p.textSize = size
            val fm = p.fontMetrics
            if (p.measureText(text) <= maxW && (fm.descent - fm.ascent) <= maxH * 1.05f) break
            size -= 0.5f
        }
        return max(size, 5f)
    }

    private fun ellipsize(p: Paint, text: String, maxW: Float): String {
        if (p.measureText(text) <= maxW) return text
        var t = text
        while (t.isNotEmpty() && p.measureText("$t…") > maxW) t = t.dropLast(1)
        return "$t…"
    }

    /** Mətni maksimum [maxLines] sətirə yerləşdirib şrift ölçüsünü seçir. */
    private fun fitLines(p: Paint, text: String, maxW: Float, boxH: Float, maxLines: Int): List<String> {
        val words = text.trim().split(Regex("\\s+"))
        var size = boxH * 0.8f
        while (size > 6f) {
            p.textSize = size
            for (n in 1..maxLines) {
                val lineH = boxH / n
                val fm = p.fontMetrics
                if (fm.descent - fm.ascent > lineH * 1.02f) continue
                val lines = wrap(p, words, maxW)
                if (lines.size <= n && lines.all { p.measureText(it) <= maxW }) return lines
            }
            size -= 1f
        }
        p.textSize = 6f
        val lines = wrap(p, words, maxW)
        return if (lines.size <= maxLines) lines else lines.take(maxLines - 1) + ellipsize(p, lines.drop(maxLines - 1).joinToString(" "), maxW)
    }

    private fun wrap(p: Paint, words: List<String>, maxW: Float): List<String> {
        val lines = ArrayList<String>()
        var cur = ""
        for (w in words) {
            val cand = if (cur.isEmpty()) w else "$cur $w"
            if (p.measureText(cand) <= maxW || cur.isEmpty()) cur = cand else {
                lines.add(cur); cur = w
            }
        }
        if (cur.isNotEmpty()) lines.add(cur)
        return lines
    }

    fun encodeBarcode(code: String, format: BarcodeUtils.LabelFormat): BitMatrix? {
        val zf = when (format) {
            BarcodeUtils.LabelFormat.EAN_13 -> BarcodeFormat.EAN_13
            BarcodeUtils.LabelFormat.EAN_8 -> BarcodeFormat.EAN_8
            BarcodeUtils.LabelFormat.UPC_A -> BarcodeFormat.UPC_A
            BarcodeUtils.LabelFormat.CODE_128 -> BarcodeFormat.CODE_128
        }
        return try {
            MultiFormatWriter().encode(code, zf, 0, 0, mapOf(EncodeHintType.MARGIN to 0))
        } catch (e: Exception) {
            if (format != BarcodeUtils.LabelFormat.CODE_128) encodeBarcode(code, BarcodeUtils.LabelFormat.CODE_128) else null
        }
    }

    private fun drawBarcode(c: Canvas, code: String, format: BarcodeUtils.LabelFormat, left: Float, top: Float, maxW: Float, height: Float) {
        val m = encodeBarcode(code, format) ?: return
        val modules = m.width
        val module = max(1, (maxW / modules).toInt())
        val barW = modules * module
        val scale = if (barW > maxW) maxW / barW else 1f
        val totalW = barW * scale
        val x0 = left + (maxW - totalW) / 2f
        val p = Paint().apply { color = Color.BLACK; isAntiAlias = false }
        var x = 0
        while (x < modules) {
            if (m.get(x, 0)) {
                var run = 1
                while (x + run < modules && m.get(x + run, 0)) run++
                c.drawRect(x0 + x * module * scale, top, x0 + (x + run) * module * scale, top + height, p)
                x += run
            } else x++
        }
    }

    /** Bitmap → 1 bit/nöqtə sətir-sətir (MSB solda). [blackIsOne]=false TSPL üçün. */
    fun toMonochrome(bmp: Bitmap, blackIsOne: Boolean = true): ByteArray {
        val w = bmp.width
        val h = bmp.height
        val px = IntArray(w * h)
        bmp.getPixels(px, 0, w, 0, 0, w, h)
        return Raster.pack(px, w, h, blackIsOne)
    }
}

object Raster {
    fun isBlack(argb: Int): Boolean {
        val a = (argb ushr 24) and 0xFF
        if (a < 128) return false
        val r = (argb shr 16) and 0xFF
        val g = (argb shr 8) and 0xFF
        val b = argb and 0xFF
        return (r * 299 + g * 587 + b * 114) / 1000 < 150
    }

    fun pack(px: IntArray, w: Int, h: Int, blackIsOne: Boolean): ByteArray {
        val bpr = (w + 7) / 8
        val out = ByteArray(bpr * h)
        if (!blackIsOne) out.fill(0xFF.toByte())
        for (y in 0 until h) {
            for (x in 0 until w) {
                if (isBlack(px[y * w + x])) {
                    val idx = y * bpr + x / 8
                    val bit = 0x80 ushr (x % 8)
                    out[idx] = if (blackIsOne) (out[idx].toInt() or bit).toByte()
                    else (out[idx].toInt() and bit.inv()).toByte()
                }
            }
        }
        return out
    }

    fun min(a: Int, b: Int) = kotlin.math.min(a, b)
}
