package az.menimbudcem.app.data.prefs

import android.content.Context
import android.content.SharedPreferences
import az.menimbudcem.app.security.PinHasher
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class ThemeMode { SYSTEM, LIGHT, DARK }

data class AppSettings(
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
    val pinEnabled: Boolean = false,
    val biometricEnabled: Boolean = false,
    val pinLength: Int = 0,
)

/** Tətbiq parametrləri cihazın daxili yaddaşında (SharedPreferences) saxlanılır. */
class SettingsStore(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("settings", Context.MODE_PRIVATE)
    private val _settings = MutableStateFlow(read())
    val settings: StateFlow<AppSettings> = _settings.asStateFlow()

    private fun read() = AppSettings(
        themeMode = runCatching { ThemeMode.valueOf(prefs.getString(K_THEME, null) ?: "SYSTEM") }.getOrDefault(ThemeMode.SYSTEM),
        pinEnabled = prefs.getString(K_PIN_HASH, null) != null,
        biometricEnabled = prefs.getBoolean(K_BIO, false),
        pinLength = prefs.getInt(K_PIN_LEN, 0),
    )

    private fun refresh() { _settings.value = read() }

    fun setTheme(mode: ThemeMode) { prefs.edit().putString(K_THEME, mode.name).apply(); refresh() }

    fun setPin(pin: String) {
        val salt = PinHasher.newSalt()
        prefs.edit().putString(K_PIN_SALT, salt).putString(K_PIN_HASH, PinHasher.hash(pin, salt))
            .putInt(K_PIN_LEN, pin.length).putInt(K_FAILS, 0).apply()
        refresh()
    }

    fun clearPin() {
        prefs.edit().remove(K_PIN_SALT).remove(K_PIN_HASH).remove(K_PIN_LEN).putBoolean(K_BIO, false).putInt(K_FAILS, 0).apply()
        refresh()
    }

    fun checkPin(pin: String): Boolean {
        val salt = prefs.getString(K_PIN_SALT, null) ?: return false
        val hash = prefs.getString(K_PIN_HASH, null) ?: return false
        return PinHasher.verify(pin, salt, hash)
    }

    fun setBiometric(enabled: Boolean) { prefs.edit().putBoolean(K_BIO, enabled).apply(); refresh() }

    /** Ardıcıl səhv PIN cəhdləri (kobud güc hücumuna qarşı gözləmə üçün). */
    var failedAttempts: Int
        get() = prefs.getInt(K_FAILS, 0)
        set(v) { prefs.edit().putInt(K_FAILS, v).apply() }

    var lockedUntil: Long
        get() = prefs.getLong(K_LOCKED_UNTIL, 0)
        set(v) { prefs.edit().putLong(K_LOCKED_UNTIL, v).apply() }

    companion object {
        private const val K_THEME = "theme"
        private const val K_PIN_HASH = "pin_hash"
        private const val K_PIN_SALT = "pin_salt"
        private const val K_PIN_LEN = "pin_len"
        private const val K_BIO = "biometric"
        private const val K_FAILS = "pin_fails"
        private const val K_LOCKED_UNTIL = "pin_locked_until"
    }
}
