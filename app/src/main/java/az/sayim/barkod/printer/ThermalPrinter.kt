package az.sayim.barkod.printer

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.Context
import android.graphics.Bitmap
import java.io.ByteArrayOutputStream
import java.io.IOException
import java.util.UUID

/** Termal printerin komanda dili. */
enum class PrinterProtocol(val title: String, val hint: String) {
    TSPL("TSPL", "Etiket printerləri: Xprinter XP-365B/420B, HPRT, Gprinter, iDPRT…"),
    ESC_POS("ESC/POS", "Çek (qəbz) printerləri: 58/80 mm mobil printerlər"),
    ZPL("ZPL", "Zebra etiket printerləri"),
}

data class PrinterConfig(
    val protocol: PrinterProtocol = PrinterProtocol.TSPL,
    val gapMm: Float = 2f,
    /** ESC/POS üçün çap eni (nöqtə): 58 mm → 384, 80 mm → 576. */
    val escPosWidthDots: Int = 384,
    val density: Int = 8,
    val invert: Boolean = false,
)

/** Monoxrom (1 bit) şəkil: hər sətir [bytesPerRow] bayt, bit=1 → qara nöqtə. */
class MonoImage(val width: Int, val height: Int, val bytesPerRow: Int, val data: ByteArray) {
    companion object {
        fun from(bmp: Bitmap, threshold: Int = 150): MonoImage {
            val w = bmp.width; val h = bmp.height
            val bpr = (w + 7) / 8
            val out = ByteArray(bpr * h)
            val row = IntArray(w)
            for (y in 0 until h) {
                bmp.getPixels(row, 0, w, 0, y, w, 1)
                for (x in 0 until w) {
                    val c = row[x]
                    val a = (c ushr 24) and 0xFF
                    val lum = (((c shr 16) and 0xFF) * 299 + ((c shr 8) and 0xFF) * 587 + (c and 0xFF) * 114) / 1000
                    if (a > 128 && lum < threshold) out[y * bpr + x / 8] = (out[y * bpr + x / 8].toInt() or (0x80 ushr (x % 8))).toByte()
                }
            }
            return MonoImage(w, h, bpr, out)
        }
    }
}

/** Printer dillərinə görə komanda generatorları (internet tələb etmir, birbaşa baytlar). */
object PrinterCommands {
    private fun ascii(s: String) = s.toByteArray(Charsets.US_ASCII)

    /** TSPL: BITMAP-də 0 = qara, 1 = ağ (ona görə bitlər tərsinə çevrilir). */
    fun tspl(img: MonoImage, wMm: Float, hMm: Float, gapMm: Float, copies: Int, density: Int, invert: Boolean): ByteArray {
        val o = ByteArrayOutputStream()
        o.write(ascii("SIZE ${fmt(wMm)} mm,${fmt(hMm)} mm\r\nGAP ${fmt(gapMm)} mm,0 mm\r\nDIRECTION 1\r\nREFERENCE 0,0\r\nDENSITY $density\r\nCLS\r\n"))
        o.write(ascii("BITMAP 0,0,${img.bytesPerRow},${img.height},0,"))
        val flip = !invert
        for (b in img.data) o.write(if (flip) b.toInt().inv() and 0xFF else b.toInt() and 0xFF)
        o.write(ascii("\r\nPRINT 1,${copies.coerceAtLeast(1)}\r\n"))
        return o.toByteArray()
    }

    /** ESC/POS: GS v 0 raster şəkil, hər nüsxədən sonra kağız ötürülür. */
    fun escPos(img: MonoImage, copies: Int, invert: Boolean): ByteArray {
        val o = ByteArrayOutputStream()
        o.write(byteArrayOf(0x1B, 0x40)) // ESC @
        repeat(copies.coerceAtLeast(1)) {
            o.write(byteArrayOf(0x1D, 0x76, 0x30, 0x00,
                (img.bytesPerRow and 0xFF).toByte(), (img.bytesPerRow shr 8 and 0xFF).toByte(),
                (img.height and 0xFF).toByte(), (img.height shr 8 and 0xFF).toByte()))
            for (b in img.data) o.write(if (invert) b.toInt().inv() and 0xFF else b.toInt() and 0xFF)
            o.write(byteArrayOf(0x1B, 0x64, 0x03)) // ESC d 3 — 3 sətir ötür
        }
        return o.toByteArray()
    }

    /** ZPL: ^GFA hex qrafika. */
    fun zpl(img: MonoImage, copies: Int, invert: Boolean): ByteArray {
        val sb = StringBuilder()
        sb.append("^XA^PW${img.width}^LL${img.height}^FO0,0^GFA,${img.data.size},${img.data.size},${img.bytesPerRow},")
        val hex = "0123456789ABCDEF"
        for (b in img.data) {
            val v = if (invert) b.toInt().inv() and 0xFF else b.toInt() and 0xFF
            sb.append(hex[v shr 4]).append(hex[v and 0xF])
        }
        sb.append("^FS^PQ${copies.coerceAtLeast(1)}^XZ\r\n")
        return ascii(sb.toString())
    }

    private fun fmt(v: Float) = if (v == Math.rint(v.toDouble()).toFloat()) v.toInt().toString() else v.toString()
}

/** Cütləşdirilmiş (paired) Bluetooth printerə SPP (RFCOMM) ilə birbaşa göndərmə. */
class BluetoothPrinter(private val context: Context) {
    data class Device(val name: String, val address: String)

    private val adapter: BluetoothAdapter?
        get() = (context.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager)?.adapter

    val isAvailable get() = adapter != null
    val isEnabled get() = adapter?.isEnabled == true

    /** Telefonun Bluetooth ayarlarında əvvəlcədən cütləşdirilmiş cihazlar (axtarış və məkan icazəsi lazım deyil). */
    @SuppressLint("MissingPermission")
    fun pairedDevices(): List<Device> = adapter?.bondedDevices.orEmpty()
        .map { Device(it.name ?: it.address, it.address) }
        .sortedByDescending { d -> PRINTER_HINTS.any { d.name.contains(it, true) } }

    /** Bağlanır, məlumatı hissə-hissə göndərir və bağlantını bağlayır. IO thread-də çağırılmalıdır. */
    @SuppressLint("MissingPermission")
    fun send(address: String, jobs: List<ByteArray>, onProgress: (Int, Int) -> Unit = { _, _ -> }) {
        val a = adapter ?: throw IOException("Bu cihazda Bluetooth yoxdur")
        if (!a.isEnabled) throw IOException("Bluetooth söndürülüb. Bluetooth-u yandırın")
        val device = a.getRemoteDevice(address)
        val socket = connect(device)
        try {
            val out = socket.outputStream
            jobs.forEachIndexed { i, job ->
                var off = 0
                while (off < job.size) {
                    val n = minOf(CHUNK, job.size - off)
                    out.write(job, off, n); out.flush()
                    off += n
                    Thread.sleep(8) // ucuz printerlərin buferi daşmasın
                }
                onProgress(i + 1, jobs.size)
            }
            Thread.sleep(700) // printer məlumatı qəbul edənə qədər bağlantı açıq qalsın
        } finally {
            runCatching { socket.close() }
        }
    }

    @SuppressLint("MissingPermission")
    private fun connect(device: BluetoothDevice): BluetoothSocket {
        val errors = ArrayList<String>()
        val attempts: List<() -> BluetoothSocket> = listOf(
            { device.createRfcommSocketToServiceRecord(SPP) },
            { device.createInsecureRfcommSocketToServiceRecord(SPP) },
            { device.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType).invoke(device, 1) as BluetoothSocket },
        )
        for (make in attempts) {
            try {
                val s = make()
                s.connect()
                return s
            } catch (e: Exception) {
                errors += e.message ?: e.javaClass.simpleName
            }
        }
        throw IOException("Printerə qoşulmaq alınmadı. Printerin yandığını və yaxında olduğunu yoxlayın. (${errors.lastOrNull()})")
    }

    companion object {
        val SPP: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
        private const val CHUNK = 512
        private val PRINTER_HINTS = listOf("print", "xp-", "xprinter", "pos", "mpt", "hprt", "gprinter", "zebra", "label", "rpp", "pt-", "mtp", "tsc", "iDPRT", "sunmi")
    }
}
