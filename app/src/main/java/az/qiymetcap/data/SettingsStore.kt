package az.qiymetcap.data

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

object ConnType {
    const val NONE = "NONE"
    const val BLUETOOTH = "BLUETOOTH"
    const val WIFI = "WIFI"
    const val USB = "USB"
    const val SYSTEM = "SYSTEM"
}

object ProtocolType {
    const val ESCPOS = "ESCPOS"
    const val TSPL = "TSPL"
}

data class AppSettings(
    val storeName: String = "Mağazam",
    val currency: String = "AZN",
    // Etiket
    val labelSizeId: String = "40x30",
    val customWidthMm: Float = 40f,
    val customHeightMm: Float = 30f,
    val showStoreName: Boolean = true,
    val showBarcode: Boolean = true,
    val showBarcodeDigits: Boolean = true,
    val showCode: Boolean = false,
    val showDate: Boolean = false,
    /** AUTO, EAN13, CODE128 */
    val labelBarcodeFormat: String = "AUTO",
    // Printer
    val connectionType: String = ConnType.NONE,
    val btAddress: String = "",
    val btName: String = "",
    val wifiHost: String = "",
    val wifiPort: Int = 9100,
    /** "vendorId:productId" */
    val usbDevice: String = "",
    val usbLabel: String = "",
    val protocol: String = ProtocolType.ESCPOS,
    val dpi: Int = 203,
    val cutPaper: Boolean = true,
    val gapMm: Float = 2f,
    val darkness: Int = 8,
    // Görünüş / skaner
    /** SYSTEM, LIGHT, DARK */
    val themeMode: String = "SYSTEM",
    val beep: Boolean = true,
    val vibrate: Boolean = true,
    /** Skan edilən (tapılan) məhsul avtomatik çap siyahısına əlavə olunsun. */
    val autoAddToQueue: Boolean = true,
    // Excel import
    val importHasHeader: Boolean = true,
    val importAutoDetect: Boolean = true,
    val colName: Int = 1,
    val colBarcode: Int = 2,
    val colPrice: Int = 3,
    val colCode: Int = 4,
    val colCategory: Int = 5,
    val importFixLeadingZeros: Boolean = true,
    // Status
    val lastImportAt: Long = 0,
    val lastImportFile: String = "",
    val lastBackupAt: Long = 0,
    val warningShown: Boolean = false,
)

class SettingsStore(context: Context) {
    private val prefs: SharedPreferences =
        context.getSharedPreferences("qiymetcap_settings", Context.MODE_PRIVATE)
    private val _flow = MutableStateFlow(read())
    val flow: StateFlow<AppSettings> = _flow.asStateFlow()
    val current: AppSettings get() = _flow.value

    @Synchronized
    fun update(transform: (AppSettings) -> AppSettings) {
        val next = transform(_flow.value)
        write(next)
        _flow.value = next
    }

    private fun read(): AppSettings {
        val d = AppSettings()
        val p = prefs
        return AppSettings(
            storeName = p.getString("storeName", d.storeName) ?: d.storeName,
            currency = p.getString("currency", d.currency) ?: d.currency,
            labelSizeId = p.getString("labelSizeId", d.labelSizeId) ?: d.labelSizeId,
            customWidthMm = p.getFloat("customWidthMm", d.customWidthMm),
            customHeightMm = p.getFloat("customHeightMm", d.customHeightMm),
            showStoreName = p.getBoolean("showStoreName", d.showStoreName),
            showBarcode = p.getBoolean("showBarcode", d.showBarcode),
            showBarcodeDigits = p.getBoolean("showBarcodeDigits", d.showBarcodeDigits),
            showCode = p.getBoolean("showCode", d.showCode),
            showDate = p.getBoolean("showDate", d.showDate),
            labelBarcodeFormat = p.getString("labelBarcodeFormat", d.labelBarcodeFormat) ?: d.labelBarcodeFormat,
            connectionType = p.getString("connectionType", d.connectionType) ?: d.connectionType,
            btAddress = p.getString("btAddress", d.btAddress) ?: "",
            btName = p.getString("btName", d.btName) ?: "",
            wifiHost = p.getString("wifiHost", d.wifiHost) ?: "",
            wifiPort = p.getInt("wifiPort", d.wifiPort),
            usbDevice = p.getString("usbDevice", d.usbDevice) ?: "",
            usbLabel = p.getString("usbLabel", d.usbLabel) ?: "",
            protocol = p.getString("protocol", d.protocol) ?: d.protocol,
            dpi = p.getInt("dpi", d.dpi),
            cutPaper = p.getBoolean("cutPaper", d.cutPaper),
            gapMm = p.getFloat("gapMm", d.gapMm),
            darkness = p.getInt("darkness", d.darkness),
            themeMode = p.getString("themeMode", d.themeMode) ?: d.themeMode,
            beep = p.getBoolean("beep", d.beep),
            vibrate = p.getBoolean("vibrate", d.vibrate),
            autoAddToQueue = p.getBoolean("autoAddToQueue", d.autoAddToQueue),
            importHasHeader = p.getBoolean("importHasHeader", d.importHasHeader),
            importAutoDetect = p.getBoolean("importAutoDetect", d.importAutoDetect),
            colName = p.getInt("colName", d.colName),
            colBarcode = p.getInt("colBarcode", d.colBarcode),
            colPrice = p.getInt("colPrice", d.colPrice),
            colCode = p.getInt("colCode", d.colCode),
            colCategory = p.getInt("colCategory", d.colCategory),
            importFixLeadingZeros = p.getBoolean("importFixLeadingZeros", d.importFixLeadingZeros),
            lastImportAt = p.getLong("lastImportAt", 0),
            lastImportFile = p.getString("lastImportFile", "") ?: "",
            lastBackupAt = p.getLong("lastBackupAt", 0),
            warningShown = p.getBoolean("warningShown", false),
        )
    }

    private fun write(s: AppSettings) {
        prefs.edit()
            .putString("storeName", s.storeName)
            .putString("currency", s.currency)
            .putString("labelSizeId", s.labelSizeId)
            .putFloat("customWidthMm", s.customWidthMm)
            .putFloat("customHeightMm", s.customHeightMm)
            .putBoolean("showStoreName", s.showStoreName)
            .putBoolean("showBarcode", s.showBarcode)
            .putBoolean("showBarcodeDigits", s.showBarcodeDigits)
            .putBoolean("showCode", s.showCode)
            .putBoolean("showDate", s.showDate)
            .putString("labelBarcodeFormat", s.labelBarcodeFormat)
            .putString("connectionType", s.connectionType)
            .putString("btAddress", s.btAddress)
            .putString("btName", s.btName)
            .putString("wifiHost", s.wifiHost)
            .putInt("wifiPort", s.wifiPort)
            .putString("usbDevice", s.usbDevice)
            .putString("usbLabel", s.usbLabel)
            .putString("protocol", s.protocol)
            .putInt("dpi", s.dpi)
            .putBoolean("cutPaper", s.cutPaper)
            .putFloat("gapMm", s.gapMm)
            .putInt("darkness", s.darkness)
            .putString("themeMode", s.themeMode)
            .putBoolean("beep", s.beep)
            .putBoolean("vibrate", s.vibrate)
            .putBoolean("autoAddToQueue", s.autoAddToQueue)
            .putBoolean("importHasHeader", s.importHasHeader)
            .putBoolean("importAutoDetect", s.importAutoDetect)
            .putInt("colName", s.colName)
            .putInt("colBarcode", s.colBarcode)
            .putInt("colPrice", s.colPrice)
            .putInt("colCode", s.colCode)
            .putInt("colCategory", s.colCategory)
            .putBoolean("importFixLeadingZeros", s.importFixLeadingZeros)
            .putLong("lastImportAt", s.lastImportAt)
            .putString("lastImportFile", s.lastImportFile)
            .putLong("lastBackupAt", s.lastBackupAt)
            .putBoolean("warningShown", s.warningShown)
            .apply()
    }
}
