package az.sayim.barkod.data.repo

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore("settings")

enum class ThemeMode { SYSTEM, LIGHT, DARK }

data class AppSettings(
    val theme: ThemeMode = ThemeMode.SYSTEM,
    val sound: Boolean = true,
    val vibration: Boolean = true,
    /** Kamera: eyni barkodun yenidən sayılması üçün minimum fasilə (ms). */
    val cameraRepeatMs: Int = 1500,
    /** Kamera: səhv oxunmanın qarşısını almaq üçün ardıcıl eyni nəticə tələb olunsun. */
    val cameraDoubleCheck: Boolean = true,
    /** Enter/Tab göndərməyən scanner-lər üçün avtomatik tamamlanma. */
    val scannerAutoSubmit: Boolean = true,
    /** Zebra/Honeywell/Urovo kimi terminalların "Intent output" rejimi. */
    val broadcastAction: String = "",
    val broadcastExtra: String = "",
    val keepScreenOn: Boolean = true,
    val cameraOnStart: Boolean = true,
    val labelSize: String = "T58x40",
    val labelShowCode: Boolean = true,
    val printerAddress: String = "",
    val printerName: String = "",
    val printerProtocol: String = "TSPL",
    val printerGapMm: Float = 2f,
    val printerEscWidth: Int = 384,
    val printerDensity: Int = 8,
    val printerInvert: Boolean = false,
) {
    fun printerConfig() = az.sayim.barkod.printer.PrinterConfig(
        protocol = runCatching { az.sayim.barkod.printer.PrinterProtocol.valueOf(printerProtocol) }.getOrDefault(az.sayim.barkod.printer.PrinterProtocol.TSPL),
        gapMm = printerGapMm, escPosWidthDots = printerEscWidth, density = printerDensity, invert = printerInvert,
    )
}

class SettingsRepository(private val context: Context) {
    private object K {
        val theme = stringPreferencesKey("theme")
        val sound = booleanPreferencesKey("sound")
        val vibration = booleanPreferencesKey("vibration")
        val camRepeat = intPreferencesKey("cam_repeat")
        val camDouble = booleanPreferencesKey("cam_double")
        val autoSubmit = booleanPreferencesKey("auto_submit")
        val bAction = stringPreferencesKey("b_action")
        val bExtra = stringPreferencesKey("b_extra")
        val keepOn = booleanPreferencesKey("keep_on")
        val camStart = booleanPreferencesKey("cam_start")
        val labelSize = stringPreferencesKey("label_size")
        val labelCode = booleanPreferencesKey("label_code")
        val pAddr = stringPreferencesKey("p_addr")
        val pName = stringPreferencesKey("p_name")
        val pProto = stringPreferencesKey("p_proto")
        val pGap = androidx.datastore.preferences.core.floatPreferencesKey("p_gap")
        val pEsc = intPreferencesKey("p_esc")
        val pDens = intPreferencesKey("p_dens")
        val pInv = booleanPreferencesKey("p_inv")
    }

    val settings: Flow<AppSettings> = context.dataStore.data.map { p ->
        val d = AppSettings()
        AppSettings(
            theme = p[K.theme]?.let { runCatching { ThemeMode.valueOf(it) }.getOrNull() } ?: d.theme,
            sound = p[K.sound] ?: d.sound,
            vibration = p[K.vibration] ?: d.vibration,
            cameraRepeatMs = p[K.camRepeat] ?: d.cameraRepeatMs,
            cameraDoubleCheck = p[K.camDouble] ?: d.cameraDoubleCheck,
            scannerAutoSubmit = p[K.autoSubmit] ?: d.scannerAutoSubmit,
            broadcastAction = p[K.bAction] ?: d.broadcastAction,
            broadcastExtra = p[K.bExtra] ?: d.broadcastExtra,
            keepScreenOn = p[K.keepOn] ?: d.keepScreenOn,
            cameraOnStart = p[K.camStart] ?: d.cameraOnStart,
            labelSize = p[K.labelSize] ?: d.labelSize,
            labelShowCode = p[K.labelCode] ?: d.labelShowCode,
            printerAddress = p[K.pAddr] ?: d.printerAddress,
            printerName = p[K.pName] ?: d.printerName,
            printerProtocol = p[K.pProto] ?: d.printerProtocol,
            printerGapMm = p[K.pGap] ?: d.printerGapMm,
            printerEscWidth = p[K.pEsc] ?: d.printerEscWidth,
            printerDensity = p[K.pDens] ?: d.printerDensity,
            printerInvert = p[K.pInv] ?: d.printerInvert,
        )
    }

    private suspend fun <T> set(key: Preferences.Key<T>, v: T) { context.dataStore.edit { it[key] = v } }

    suspend fun setTheme(v: ThemeMode) = set(K.theme, v.name)
    suspend fun setSound(v: Boolean) = set(K.sound, v)
    suspend fun setVibration(v: Boolean) = set(K.vibration, v)
    suspend fun setCameraRepeat(v: Int) = set(K.camRepeat, v)
    suspend fun setCameraDoubleCheck(v: Boolean) = set(K.camDouble, v)
    suspend fun setAutoSubmit(v: Boolean) = set(K.autoSubmit, v)
    suspend fun setBroadcast(action: String, extra: String) {
        context.dataStore.edit { it[K.bAction] = action.trim(); it[K.bExtra] = extra.trim() }
    }
    suspend fun setKeepScreenOn(v: Boolean) = set(K.keepOn, v)
    suspend fun setCameraOnStart(v: Boolean) = set(K.camStart, v)
    suspend fun setLabelSize(v: String) = set(K.labelSize, v)
    suspend fun setLabelShowCode(v: Boolean) = set(K.labelCode, v)
    suspend fun setPrinter(address: String, name: String) {
        context.dataStore.edit { it[K.pAddr] = address; it[K.pName] = name }
    }
    suspend fun setPrinterConfig(c: az.sayim.barkod.printer.PrinterConfig) {
        context.dataStore.edit {
            it[K.pProto] = c.protocol.name; it[K.pGap] = c.gapMm; it[K.pEsc] = c.escPosWidthDots
            it[K.pDens] = c.density; it[K.pInv] = c.invert
        }
    }
}
