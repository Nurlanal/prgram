package az.sayim.barkod.scanner

import android.os.SystemClock
import android.view.KeyEvent
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.launch

/**
 * Bluetooth (HID) və USB OTG barkod scanner-ləri klaviatura kimi işləyir: simvolları göndərir və
 * sonda Enter/Tab basır. Bu sinif Activity səviyyəsində bütün klaviatura hadisələrini tutur,
 * simvolları yığır və tam barkodu [scans] axınına göndərir.
 * Həmçinin terminalların "broadcast intent" nəticələri də buraya ötürülür.
 */
class HardwareScanner(private val scope: CoroutineScope) {
    private val _scans = MutableSharedFlow<String>(extraBufferCapacity = 64)
    val scans: SharedFlow<String> = _scans

    /** Yalnız sayım ekranı açıq olduqda və mətn sahəsi fokusda olmadıqda true. */
    @Volatile var enabled = false
    /** Enter göndərməyən scanner-lər üçün: sürətli daxiletmədən sonra avtomatik tamamlanma. */
    @Volatile var autoSubmit = true

    private val buffer = StringBuilder()
    private var firstKeyAt = 0L
    private var lastKeyAt = 0L
    private var timeoutJob: Job? = null

    private val passThrough = setOf(
        KeyEvent.KEYCODE_BACK, KeyEvent.KEYCODE_VOLUME_UP, KeyEvent.KEYCODE_VOLUME_DOWN, KeyEvent.KEYCODE_VOLUME_MUTE,
        KeyEvent.KEYCODE_HOME, KeyEvent.KEYCODE_POWER, KeyEvent.KEYCODE_MENU, KeyEvent.KEYCODE_APP_SWITCH,
        KeyEvent.KEYCODE_SHIFT_LEFT, KeyEvent.KEYCODE_SHIFT_RIGHT, KeyEvent.KEYCODE_CAPS_LOCK,
        KeyEvent.KEYCODE_ALT_LEFT, KeyEvent.KEYCODE_ALT_RIGHT, KeyEvent.KEYCODE_CTRL_LEFT, KeyEvent.KEYCODE_CTRL_RIGHT,
        KeyEvent.KEYCODE_DPAD_UP, KeyEvent.KEYCODE_DPAD_DOWN, KeyEvent.KEYCODE_DPAD_LEFT, KeyEvent.KEYCODE_DPAD_RIGHT,
        KeyEvent.KEYCODE_ESCAPE,
    )

    /** @return true — hadisə istehlak edildi. */
    fun onKeyEvent(e: KeyEvent): Boolean {
        if (!enabled) return false
        val code = e.keyCode
        if (code in passThrough) return false

        if (e.action == KeyEvent.ACTION_MULTIPLE && code == KeyEvent.KEYCODE_UNKNOWN) {
            e.characters?.let { append(it) }
            return true
        }
        if (code == KeyEvent.KEYCODE_ENTER || code == KeyEvent.KEYCODE_NUMPAD_ENTER || code == KeyEvent.KEYCODE_TAB) {
            if (e.action == KeyEvent.ACTION_DOWN) flush()
            return true
        }
        val ch = e.getUnicodeChar(e.metaState)
        if (ch == 0 || Character.isISOControl(ch)) return false
        if (e.action == KeyEvent.ACTION_DOWN) {
            val repeat = e.repeatCount
            if (repeat == 0) append(String(Character.toChars(ch)))
        }
        return true
    }

    private fun append(s: String) {
        val now = SystemClock.uptimeMillis()
        // 1.5 saniyə fasilə — əvvəlki natamam daxiletmə atılır
        if (buffer.isNotEmpty() && now - lastKeyAt > 1500) buffer.setLength(0)
        if (buffer.isEmpty()) firstKeyAt = now
        buffer.append(s)
        lastKeyAt = now
        timeoutJob?.cancel()
        if (autoSubmit) {
            timeoutJob = scope.launch {
                delay(AUTO_SUBMIT_MS)
                synchronized(buffer) {
                    val len = buffer.length
                    val avg = if (len > 1) (lastKeyAt - firstKeyAt) / (len - 1) else Long.MAX_VALUE
                    // yalnız scanner sürətində (simvollar arası < 40ms) gələn daxiletmə avtomatik tamamlanır
                    if (len >= 4 && avg < 40) flush()
                }
            }
        }
    }

    private fun flush() {
        timeoutJob?.cancel()
        val code = buffer.toString().trim()
        buffer.setLength(0)
        if (code.isNotEmpty()) _scans.tryEmit(code)
    }

    /** Terminalın broadcast intent nəticəsi və s. üçün. */
    fun emitExternal(code: String) {
        if (code.isNotBlank()) _scans.tryEmit(code)
    }

    private companion object { const val AUTO_SUBMIT_MS = 120L }
}
