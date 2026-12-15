package az.menimbudcem.app

import android.os.Bundle
import android.os.SystemClock
import android.graphics.Color
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK
import androidx.biometric.BiometricPrompt
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import az.menimbudcem.app.ui.AppViewModel
import az.menimbudcem.app.ui.nav.AppRoot
import az.menimbudcem.app.ui.nav.BiometricBridge
import az.menimbudcem.app.ui.theme.MenimBudcemTheme
import az.menimbudcem.app.ui.theme.isAppDark

class MainActivity : FragmentActivity(), BiometricBridge {
    private val vm: AppViewModel by viewModels()
    private var backgroundedAt = 0L
    private var suppressLock = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val settings by vm.settings.collectAsStateWithLifecycle()
            val dark = isAppDark(settings.themeMode)
            // Status bar ikonlarının rəngi tətbiqin temasına uyğunlaşdırılır.
            DisposableEffect(dark) {
                val style = if (dark) SystemBarStyle.dark(Color.TRANSPARENT) else SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
                onDispose { }
            }
            MenimBudcemTheme(dark = dark) {
                AppRoot(vm, this)
            }
        }
    }

    override fun onStop() {
        super.onStop()
        backgroundedAt = SystemClock.elapsedRealtime()
    }

    override fun onStart() {
        super.onStart()
        // Tətbiq 30 saniyədən çox arxa planda qalıbsa yenidən kilidlənir.
        if (backgroundedAt != 0L && !suppressLock && SystemClock.elapsedRealtime() - backgroundedAt > LOCK_AFTER_MS) vm.lock()
        suppressLock = false
    }

    override fun suppressNextLock() { suppressLock = true }

    override fun isAvailable(): Boolean =
        BiometricManager.from(this).canAuthenticate(BIOMETRIC_STRONG or BIOMETRIC_WEAK) == BiometricManager.BIOMETRIC_SUCCESS

    override fun authenticate(onSuccess: () -> Unit) {
        if (!isAvailable()) return
        val prompt = BiometricPrompt(this, ContextCompat.getMainExecutor(this), object : BiometricPrompt.AuthenticationCallback() {
            override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onSuccess()
        })
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Mənim Büdcəm")
            .setSubtitle("Barmaq izi ilə daxil olun")
            .setNegativeButtonText("PIN istifadə et")
            .setAllowedAuthenticators(BIOMETRIC_STRONG or BIOMETRIC_WEAK)
            .build()
        prompt.authenticate(info)
    }

    companion object { private const val LOCK_AFTER_MS = 30_000L }
}
