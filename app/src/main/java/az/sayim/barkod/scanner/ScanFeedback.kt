package az.sayim.barkod.scanner

import android.content.Context
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager

/** Skan zamanı səs və vibrasiya ilə təsdiq. */
class ScanFeedback(context: Context) {
    @Volatile var soundEnabled = true
    @Volatile var vibrationEnabled = true

    private val tone: ToneGenerator? = runCatching { ToneGenerator(AudioManager.STREAM_MUSIC, 90) }.getOrNull()
    private val vibrator: Vibrator? = if (Build.VERSION.SDK_INT >= 31) {
        (context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
    } else {
        @Suppress("DEPRECATION") context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }

    fun success() {
        if (soundEnabled) tone?.startTone(ToneGenerator.TONE_PROP_BEEP, 90)
        if (vibrationEnabled) vibrate(40)
    }

    fun error() {
        if (soundEnabled) tone?.startTone(ToneGenerator.TONE_SUP_ERROR, 350)
        if (vibrationEnabled) vibrator?.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 120, 80, 120), -1))
    }

    fun light() { if (vibrationEnabled) vibrate(15) }

    private fun vibrate(ms: Long) {
        runCatching { vibrator?.vibrate(VibrationEffect.createOneShot(ms, VibrationEffect.DEFAULT_AMPLITUDE)) }
    }
}
