package az.qiymetcap.print

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothSocket
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbDeviceConnection
import android.hardware.usb.UsbEndpoint
import android.hardware.usb.UsbInterface
import android.hardware.usb.UsbManager
import android.os.Build
import androidx.core.content.ContextCompat
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.io.IOException
import java.io.OutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.util.UUID
import kotlin.coroutines.resume

class PrinterException(message: String) : Exception(message)

/** Printerə fiziki bağlantı. Yeni bağlantı növü əlavə etmək üçün bu interfeysi implementasiya edin. */
interface PrinterConnection {
    val description: String
    suspend fun open()
    suspend fun write(data: ByteArray)
    fun close()
}

/** Klassik Bluetooth (SPP / RFCOMM) termal printer. Printer əvvəlcə telefonda "cütləşdirilməlidir". */
class BluetoothPrinterConnection(
    private val context: Context,
    private val address: String,
    private val name: String,
) : PrinterConnection {
    override val description = "Bluetooth: ${name.ifBlank { address }}"
    private var socket: BluetoothSocket? = null
    private var out: OutputStream? = null

    @SuppressLint("MissingPermission")
    override suspend fun open() = withContext(Dispatchers.IO) {
        val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter
            ?: throw PrinterException("Bu cihazda Bluetooth yoxdur")
        if (!adapter.isEnabled) throw PrinterException("Bluetooth söndürülüb. Bluetooth-u yandırın.")
        val device = try { adapter.getRemoteDevice(address) } catch (e: IllegalArgumentException) {
            throw PrinterException("Bluetooth ünvanı düzgün deyil")
        }
        val s = try {
            device.createRfcommSocketToServiceRecord(SPP_UUID).also { it.connect() }
        } catch (e: IOException) {
            try {
                val m = device.javaClass.getMethod("createRfcommSocket", Int::class.javaPrimitiveType)
                (m.invoke(device, 1) as BluetoothSocket).also { it.connect() }
            } catch (e2: Exception) {
                throw PrinterException("Bluetooth printerə qoşulmaq olmadı (${name.ifBlank { address }}). Printerin yanılı olduğunu yoxlayın.")
            }
        } catch (e: SecurityException) {
            throw PrinterException("Bluetooth icazəsi verilməyib")
        }
        socket = s
        out = s.outputStream
    }

    override suspend fun write(data: ByteArray) = withContext(Dispatchers.IO) {
        val o = out ?: throw PrinterException("Bağlantı açılmayıb")
        var i = 0
        while (i < data.size) {
            val n = minOf(1024, data.size - i)
            o.write(data, i, n)
            o.flush()
            i += n
            Thread.sleep(8)
        }
    }

    override fun close() {
        try { out?.close() } catch (_: Exception) {}
        try { socket?.close() } catch (_: Exception) {}
    }

    companion object {
        val SPP_UUID: UUID = UUID.fromString("00001101-0000-1000-8000-00805F9B34FB")
    }
}

/** Wi-Fi / LAN printer (RAW TCP, adətən port 9100). Yalnız lokal şəbəkə. */
class WifiPrinterConnection(private val host: String, private val port: Int) : PrinterConnection {
    override val description = "Wi-Fi: $host:$port"
    private var socket: Socket? = null

    override suspend fun open() = withContext(Dispatchers.IO) {
        if (host.isBlank()) throw PrinterException("Printerin IP ünvanı daxil edilməyib")
        val s = Socket()
        try {
            s.connect(InetSocketAddress(host.trim(), port), 5000)
            s.soTimeout = 10000
        } catch (e: Exception) {
            try { s.close() } catch (_: Exception) {}
            throw PrinterException("Wi-Fi printerə qoşulmaq olmadı ($host:$port). Telefon və printer eyni şəbəkədə olmalıdır.")
        }
        socket = s
    }

    override suspend fun write(data: ByteArray) = withContext(Dispatchers.IO) {
        val o = socket?.getOutputStream() ?: throw PrinterException("Bağlantı açılmayıb")
        o.write(data)
        o.flush()
    }

    override fun close() {
        try { socket?.close() } catch (_: Exception) {}
    }
}

/** USB OTG printer (USB host rejimi). */
class UsbPrinterConnection(private val context: Context, private val deviceKey: String) : PrinterConnection {
    override val description = "USB: $deviceKey"
    private var conn: UsbDeviceConnection? = null
    private var intf: UsbInterface? = null
    private var endpoint: UsbEndpoint? = null

    override suspend fun open() {
        val mgr = context.getSystemService(Context.USB_SERVICE) as? UsbManager
            ?: throw PrinterException("Bu cihaz USB OTG dəstəkləmir")
        val device = UsbPrinters.find(mgr, deviceKey)
            ?: throw PrinterException("USB printer tapılmadı. OTG kabelini yoxlayın.")
        if (!mgr.hasPermission(device)) {
            val granted = UsbPrinters.requestPermission(context, mgr, device)
            if (!granted) throw PrinterException("USB icazəsi verilmədi")
        }
        val (i, ep) = UsbPrinters.findBulkOut(device) ?: throw PrinterException("USB cihazında çap kanalı tapılmadı")
        val c = mgr.openDevice(device) ?: throw PrinterException("USB cihazı açılmadı")
        if (!c.claimInterface(i, true)) { c.close(); throw PrinterException("USB interfeysi tutulmadı") }
        conn = c; intf = i; endpoint = ep
    }

    override suspend fun write(data: ByteArray) = withContext(Dispatchers.IO) {
        val c = conn ?: throw PrinterException("Bağlantı açılmayıb")
        val ep = endpoint!!
        var off = 0
        while (off < data.size) {
            val n = minOf(16 * 1024, data.size - off)
            val chunk = data.copyOfRange(off, off + n)
            val r = c.bulkTransfer(ep, chunk, n, 10000)
            if (r < 0) throw PrinterException("USB-yə yazmaq alınmadı")
            off += r.coerceAtLeast(1)
        }
    }

    override fun close() {
        try { intf?.let { conn?.releaseInterface(it) } } catch (_: Exception) {}
        try { conn?.close() } catch (_: Exception) {}
    }
}

object UsbPrinters {
    private const val ACTION_USB_PERMISSION = "az.qiymetcap.USB_PERMISSION"

    fun key(d: UsbDevice) = "${d.vendorId}:${d.productId}"

    fun label(d: UsbDevice): String {
        val name = if (Build.VERSION.SDK_INT >= 21) listOfNotNull(d.manufacturerName, d.productName).joinToString(" ") else ""
        return name.ifBlank { "USB cihaz ${key(d)}" }
    }

    fun list(context: Context): List<UsbDevice> {
        val mgr = context.getSystemService(Context.USB_SERVICE) as? UsbManager ?: return emptyList()
        return mgr.deviceList.values.filter { findBulkOut(it) != null }
    }

    fun find(mgr: UsbManager, key: String): UsbDevice? {
        val all = mgr.deviceList.values
        return all.firstOrNull { key(it) == key } ?: all.firstOrNull { isPrinterClass(it) }
    }

    private fun isPrinterClass(d: UsbDevice): Boolean =
        (0 until d.interfaceCount).any { d.getInterface(it).interfaceClass == UsbConstants.USB_CLASS_PRINTER }

    fun findBulkOut(d: UsbDevice): Pair<UsbInterface, UsbEndpoint>? {
        val ifaces = (0 until d.interfaceCount).map { d.getInterface(it) }
            .sortedByDescending { it.interfaceClass == UsbConstants.USB_CLASS_PRINTER }
        for (i in ifaces) {
            for (e in 0 until i.endpointCount) {
                val ep = i.getEndpoint(e)
                if (ep.type == UsbConstants.USB_ENDPOINT_XFER_BULK && ep.direction == UsbConstants.USB_DIR_OUT) return i to ep
            }
        }
        return null
    }

    suspend fun requestPermission(context: Context, mgr: UsbManager, device: UsbDevice): Boolean =
        withTimeoutOrNull(60_000) {
            suspendCancellableCoroutine { cont ->
                val receiver = object : BroadcastReceiver() {
                    override fun onReceive(ctx: Context, intent: Intent) {
                        if (intent.action != ACTION_USB_PERMISSION) return
                        try { context.unregisterReceiver(this) } catch (_: Exception) {}
                        val ok = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)
                        if (cont.isActive) cont.resume(ok)
                    }
                }
                ContextCompat.registerReceiver(context, receiver, IntentFilter(ACTION_USB_PERMISSION), ContextCompat.RECEIVER_NOT_EXPORTED)
                val flags = if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
                val pi = PendingIntent.getBroadcast(context, 0, Intent(ACTION_USB_PERMISSION).setPackage(context.packageName), flags)
                mgr.requestPermission(device, pi)
                cont.invokeOnCancellation { try { context.unregisterReceiver(receiver) } catch (_: Exception) {} }
            }
        } ?: false
}
