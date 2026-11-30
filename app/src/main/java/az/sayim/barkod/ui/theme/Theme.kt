package az.sayim.barkod.ui.theme

import android.app.Activity
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat

val Success = Color(0xFF2E7D32)
val SuccessDark = Color(0xFF66BB6A)
val Warning = Color(0xFFEF6C00)

private val Light = lightColorScheme(
    primary = Color(0xFF0D47A1), onPrimary = Color.White,
    primaryContainer = Color(0xFFD6E3FF), onPrimaryContainer = Color(0xFF001A41),
    secondary = Color(0xFF00897B), onSecondary = Color.White,
    secondaryContainer = Color(0xFFC8F1EA), onSecondaryContainer = Color(0xFF00201C),
    tertiary = Color(0xFFEF6C00), onTertiary = Color.White,
    tertiaryContainer = Color(0xFFFFDCC2), onTertiaryContainer = Color(0xFF2E1500),
    error = Color(0xFFC62828), onError = Color.White,
    errorContainer = Color(0xFFFFDAD6), onErrorContainer = Color(0xFF410002),
    background = Color(0xFFF4F6FA), onBackground = Color(0xFF1A1C1E),
    surface = Color(0xFFFFFFFF), onSurface = Color(0xFF1A1C1E),
    surfaceVariant = Color(0xFFE3E7EE), onSurfaceVariant = Color(0xFF43474E),
    surfaceContainer = Color(0xFFEEF1F6), surfaceContainerHigh = Color(0xFFE8EBF1),
    surfaceContainerLow = Color(0xFFF7F9FC), surfaceContainerHighest = Color(0xFFE2E5EB),
    outline = Color(0xFF74777F), outlineVariant = Color(0xFFC4C6CF),
)

private val Dark = darkColorScheme(
    primary = Color(0xFFA9C7FF), onPrimary = Color(0xFF002F66),
    primaryContainer = Color(0xFF15448F), onPrimaryContainer = Color(0xFFD6E3FF),
    secondary = Color(0xFF6FD8C8), onSecondary = Color(0xFF003731),
    secondaryContainer = Color(0xFF005048), onSecondaryContainer = Color(0xFFC8F1EA),
    tertiary = Color(0xFFFFB77C), onTertiary = Color(0xFF4C2700),
    tertiaryContainer = Color(0xFF6C3A00), onTertiaryContainer = Color(0xFFFFDCC2),
    error = Color(0xFFFFB4AB), onError = Color(0xFF690005),
    errorContainer = Color(0xFF93000A), onErrorContainer = Color(0xFFFFDAD6),
    background = Color(0xFF101418), onBackground = Color(0xFFE2E2E6),
    surface = Color(0xFF161A1F), onSurface = Color(0xFFE2E2E6),
    surfaceVariant = Color(0xFF2B3038), onSurfaceVariant = Color(0xFFC4C6CF),
    surfaceContainer = Color(0xFF1C2026), surfaceContainerHigh = Color(0xFF242930),
    surfaceContainerLow = Color(0xFF181C21), surfaceContainerHighest = Color(0xFF2E333B),
    outline = Color(0xFF8E9099), outlineVariant = Color(0xFF43474E),
)

private val AppTypography = Typography().let { t ->
    t.copy(
        titleLarge = t.titleLarge.copy(fontWeight = FontWeight.SemiBold),
        titleMedium = t.titleMedium.copy(fontWeight = FontWeight.SemiBold),
        labelLarge = t.labelLarge.copy(fontWeight = FontWeight.SemiBold, fontSize = 15.sp),
    )
}

@Composable
fun BarkodTheme(dark: Boolean, content: @Composable () -> Unit) {
    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = (view.context as Activity).window
            WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !dark
            WindowCompat.getInsetsController(window, view).isAppearanceLightNavigationBars = !dark
        }
    }
    MaterialTheme(colorScheme = if (dark) Dark else Light, typography = AppTypography, content = content)
}

@Composable
fun successColor(): Color = if (MaterialTheme.colorScheme.background.red < 0.5f) SuccessDark else Success
