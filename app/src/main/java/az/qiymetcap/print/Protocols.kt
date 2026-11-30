package az.qiymetcap.print

import android.graphics.Bitmap
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.ProtocolType
import java.io.ByteArrayOutputStream
import java.util.Locale

/** Printer komanda dili. Yeni printer dili əlavə etmək üçün bu interfeysi implementasiya edin. */
interface PrinterProtocol {
    val id: String
    val title: String
    fun encode(bmp: Bitmap, spec: LabelSpec, copies: Int, s: AppSettings): ByteArray
}

object Protocols {
    val all: List<PrinterProtocol> = listOf(EscPosProtocol, TsplProtocol)
    fun get(id: String): PrinterProtocol = all.firstOrNull { it.id == id } ?: EscPosProtocol
}

/** ESC/POS — əksər çek (58/80 mm) termal printerləri (Xprinter, Goojprt, Rongta, Epson TM və s.). */
object EscPosProtocol : PrinterProtocol {
    override val id = ProtocolType.ESCPOS
    override val title = "ESC/POS (çek printerləri)"

    override fun encode(bmp: Bitmap, spec: LabelSpec, copies: Int, s: AppSettings): ByteArray {
        val data = LabelRenderer.toMonochrome(bmp, blackIsOne = true)
        return encodeRaster(data, bmp.width, bmp.height, copies, s.cutPaper, spec.isReceipt)
    }

    fun encodeRaster(data: ByteArray, w: Int, h: Int, copies: Int, cut: Boolean, receipt: Boolean): ByteArray {
        val out = ByteArrayOutputStream()
        val bpr = (w + 7) / 8
        out.write(byteArrayOf(0x1B, 0x40)) // ESC @  init
        out.write(byteArrayOf(0x1B, 0x61, 0x01)) // ESC a 1  mərkəz
        repeat(copies.coerceIn(1, 99)) {
            var y = 0
            while (y < h) {
                val band = minOf(128, h - y)
                // GS v 0 m xL xH yL yH d1...dk
                out.write(byteArrayOf(0x1D, 0x76, 0x30, 0x00,
                    (bpr and 0xFF).toByte(), ((bpr shr 8) and 0xFF).toByte(),
                    (band and 0xFF).toByte(), ((band shr 8) and 0xFF).toByte()))
                out.write(data, y * bpr, band * bpr)
                y += band
            }
            if (receipt) {
                out.write(byteArrayOf(0x1B, 0x64, 0x04)) // ESC d 4  kağızı irəli çək
                if (cut) out.write(byteArrayOf(0x1D, 0x56, 0x42, 0x00)) // GS V B 0  kəs
            } else {
                out.write(byteArrayOf(0x1B, 0x64, 0x01))
            }
        }
        return out.toByteArray()
    }
}

/** TSPL — etiket printerləri (Xprinter XP-360B/365B, TSC, Gprinter, HPRT və s.). */
object TsplProtocol : PrinterProtocol {
    override val id = ProtocolType.TSPL
    override val title = "TSPL (etiket printerləri)"

    override fun encode(bmp: Bitmap, spec: LabelSpec, copies: Int, s: AppSettings): ByteArray {
        val data = LabelRenderer.toMonochrome(bmp, blackIsOne = false)
        return encodeRaster(data, bmp.width, bmp.height, spec, copies, s.gapMm, s.darkness)
    }

    fun encodeRaster(data: ByteArray, w: Int, h: Int, spec: LabelSpec, copies: Int, gapMm: Float, darkness: Int): ByteArray {
        val bpr = (w + 7) / 8
        val out = ByteArrayOutputStream()
        fun cmd(s: String) = out.write(s.toByteArray(Charsets.US_ASCII))
        cmd(String.format(Locale.US, "SIZE %.1f mm,%.1f mm\r\n", spec.paperWidthMm, spec.heightMm))
        if (spec.isReceipt) cmd("GAP 0 mm,0 mm\r\n") else cmd(String.format(Locale.US, "GAP %.1f mm,0 mm\r\n", gapMm))
        cmd("DIRECTION 1,0\r\nREFERENCE 0,0\r\n")
        cmd("DENSITY ${darkness.coerceIn(0, 15)}\r\nSPEED 4\r\n")
        cmd("CLS\r\n")
        val offsetX = 0
        cmd("BITMAP $offsetX,0,$bpr,$h,0,")
        out.write(data)
        cmd("\r\nPRINT 1,${copies.coerceIn(1, 99)}\r\n")
        return out.toByteArray()
    }
}
