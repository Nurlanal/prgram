package az.sayim.barkod

import az.sayim.barkod.ui.components.BarcodeRender
import com.google.zxing.BinaryBitmap
import com.google.zxing.MultiFormatReader
import com.google.zxing.RGBLuminanceSource
import com.google.zxing.common.HybridBinarizer
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/** Proqramın çəkdiyi barkod şəkli yenidən oxunanda eyni kodu verməlidir (skan edilə bilən şəkil). */
class BarcodeScanBackTest {
    private class Img(val w: Int, val h: Int, val px: IntArray)

    private fun render(code: String, scale: Int = 3, h: Int = 120): Img {
        val bars = BarcodeRender.modules(code)!!
        val quiet = 12 * scale
        val w = bars.size * scale + quiet * 2
        val px = IntArray(w * h) { 0xFFFFFF }
        for (y in 10 until h - 10) bars.forEachIndexed { i, b ->
            if (b) for (x in 0 until scale) px[y * w + quiet + i * scale + x] = 0
        }
        return Img(w, h, px)
    }

    @Test fun renderedBarcodesScanBack() {
        val out = System.getenv("SHOT_DIR")?.let { File(it).apply { mkdirs() } }
        for (c in listOf("4006381333931", "96385074", "012345678905", "4761234567890", "CC500-ABC", "0012345678905")) {
            val img = render(c)
            out?.let { d ->
                File(d, "barkod_$c.pgm").outputStream().use { o ->
                    o.write("P5 ${img.w} ${img.h} 255\n".toByteArray())
                    o.write(ByteArray(img.px.size) { if (img.px[it] == 0) 0 else -1 })
                }
            }
            val read = MultiFormatReader().decode(BinaryBitmap(HybridBinarizer(RGBLuminanceSource(img.w, img.h, img.px)))).text
            // 0 ilə başlayan EAN-13 oxuyucularda UPC-A (12 rəqəm) kimi qaytarılır — proqram bunu eyniləşdirir
            val expected = if (c.length == 13 && c[0] == '0') c.substring(1) else c
            assertEquals(expected, read)
            assertEquals(true, read == c || az.sayim.barkod.util.BarcodeUtil.alternatives(read).contains(c))
        }
    }
}
