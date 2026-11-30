package az.sayim.barkod

import android.os.Bundle
import android.view.KeyEvent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import az.sayim.barkod.data.repo.AppSettings
import az.sayim.barkod.data.repo.ThemeMode
import az.sayim.barkod.ui.AppRoot
import az.sayim.barkod.ui.theme.BarkodTheme

class MainActivity : ComponentActivity() {
    private val container get() = (application as BarkodApp).container

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val settings by container.settings.settings.collectAsStateWithLifecycle(initialValue = AppSettings())
            val dark = when (settings.theme) {
                ThemeMode.SYSTEM -> isSystemInDarkTheme()
                ThemeMode.LIGHT -> false
                ThemeMode.DARK -> true
            }
            BarkodTheme(dark = dark) { AppRoot() }
        }
    }

    /** Bluetooth / USB scanner klaviatura hadisələri ekran elementlərindən əvvəl burada tutulur. */
    override fun dispatchKeyEvent(event: KeyEvent): Boolean {
        if (container.hardwareScanner.onKeyEvent(event)) return true
        return super.dispatchKeyEvent(event)
    }
}
