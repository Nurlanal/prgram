package az.qiymetcap.print

import android.annotation.SuppressLint
import android.app.Activity
import android.bluetooth.BluetoothManager
import android.content.Context
import android.graphics.Bitmap
import androidx.print.PrintHelper
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.Product
import az.qiymetcap.data.SettingsStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeout

sealed class PrintResult(val message: String) {
    class Ok(message: String) : PrintResult(message)
    class Fail(message: String) : PrintResult(message)
}

data class PrinterState(val lastOk: Boolean? = null, val lastMessage: String = "", val at: Long = 0)

data class BtDevice(val name: String, val address: String)

class PrinterManager(private val context: Context, private val settings: SettingsStore) {

    private val _state = MutableStateFlow(PrinterState())
    val state: StateFlow<PrinterState> = _state

    fun statusText(s: AppSettings): String = when (s.connectionType) {
        ConnType.BLUETOOTH -> if (s.btAddress.isBlank()) "Bluetooth seçilməyib" else "Bluetooth: ${s.btName.ifBlank { s.btAddress }}"
        ConnType.WIFI -> if (s.wifiHost.isBlank()) "Wi-Fi IP yoxdur" else "Wi-Fi: ${s.wifiHost}"
        ConnType.USB -> if (s.usbDevice.isBlank()) "USB (avtomatik)" else "USB: ${s.usbLabel.ifBlank { s.usbDevice }}"
        ConnType.SYSTEM -> "Android çap xidməti"
        else -> "Printer qoşulmayıb"
    }

    fun isConfigured(s: AppSettings): Boolean = when (s.connectionType) {
        ConnType.BLUETOOTH -> s.btAddress.isNotBlank()
        ConnType.WIFI -> s.wifiHost.isNotBlank()
        ConnType.USB, ConnType.SYSTEM -> true
        else -> false
    }

    fun createConnection(s: AppSettings): PrinterConnection? = when (s.connectionType) {
        ConnType.BLUETOOTH -> BluetoothPrinterConnection(context, s.btAddress, s.btName)
        ConnType.WIFI -> WifiPrinterConnection(s.wifiHost, s.wifiPort)
        ConnType.USB -> UsbPrinterConnection(context, s.usbDevice)
        else -> null
    }

    @SuppressLint("MissingPermission")
    fun pairedBluetoothDevices(): List<BtDevice> {
        val adapter = context.getSystemService(BluetoothManager::class.java)?.adapter ?: return emptyList()
        return try {
            adapter.bondedDevices.orEmpty().map { BtDevice(it.name ?: it.address, it.address) }
                .sortedByDescending { looksLikePrinter(it.name) }
        } catch (e: SecurityException) {
            emptyList()
        }
    }

    fun isBluetoothEnabled(): Boolean =
        context.getSystemService(BluetoothManager::class.java)?.adapter?.isEnabled == true

    private fun looksLikePrinter(name: String): Boolean {
        val n = name.lowercase()
        return listOf("print", "pos", "xp-", "mtp", "rpp", "gprinter", "pt-", "zj", "tsc", "label", "bt-", "hprt", "inner").any { n.contains(it) }
    }

    fun renderLabel(product: Product, s: AppSettings = settings.current): Bitmap = LabelRenderer.render(product, s)

    /** Məhsul etiketini seçilmiş printerə göndərir (SYSTEM növü üçün [printWithSystem] istifadə edin). */
    suspend fun print(product: Product, copies: Int = 1): PrintResult = withContext(Dispatchers.IO) {
        val s = settings.current
        val spec = LabelSpec.from(s)
        val bmp = LabelRenderer.render(product, s, spec)
        val r = send(bmp, spec, copies, s)
        bmp.recycle()
        r
    }

    suspend fun send(bmp: Bitmap, spec: LabelSpec, copies: Int, s: AppSettings): PrintResult {
        val conn = createConnection(s) ?: return PrintResult.Fail("Printer seçilməyib. Parametrlərdən printer seçin.").also { report(it) }
        val result = try {
            val data = Protocols.get(s.protocol).encode(bmp, spec, copies, s)
            withTimeout(45_000) {
                conn.open()
                conn.write(data)
                // Printer buferi boşalana qədər bağlantını bir az açıq saxla
                delay((300L + data.size / 40).coerceAtMost(4000L))
            }
            PrintResult.Ok("Çap edildi ✓  (${conn.description})")
        } catch (e: PrinterException) {
            PrintResult.Fail(e.message ?: "Çap xətası")
        } catch (e: kotlinx.coroutines.TimeoutCancellationException) {
            PrintResult.Fail("Printer cavab vermir (vaxt bitdi)")
        } catch (e: Exception) {
            PrintResult.Fail("Çap xətası: ${e.message ?: e.javaClass.simpleName}")
        } finally {
            conn.close()
        }
        report(result)
        return result
    }

    private fun report(r: PrintResult) {
        _state.value = PrinterState(r is PrintResult.Ok, r.message, System.currentTimeMillis())
    }

    /** Android-in daxili çap xidməti (Mopria, HP, Canon və s. plaginləri, PDF-ə saxlamaq). */
    fun printWithSystem(activity: Activity, product: Product) {
        val bmp = renderLabel(product)
        PrintHelper(activity).apply {
            scaleMode = PrintHelper.SCALE_MODE_FIT
            colorMode = PrintHelper.COLOR_MODE_MONOCHROME
        }.printBitmap("Qiymət etiketi - ${product.name}", bmp)
        report(PrintResult.Ok("Android çap pəncərəsi açıldı"))
    }
}
