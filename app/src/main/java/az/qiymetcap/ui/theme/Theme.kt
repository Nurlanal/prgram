package az.qiymetcap.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

val Mint = Color(0xFF55CC9C)
val Green = Color(0xFF2DB77B)
val GreenDark = Color(0xFF1F8F5F)
val Orange = Color(0xFFF5A623)
val RedSoft = Color(0xFFEF4F6B)
val Blue = Color(0xFF3A86FF)
val Purple = Color(0xFF8E6CEF)

private val LightColors = lightColorScheme(
    primary = Green,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFDDF5EA),
    onPrimaryContainer = Color(0xFF0B3D27),
    secondary = Orange,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFFFEFD3),
    onSecondaryContainer = Color(0xFF4A3000),
    tertiary = Blue,
    background = Color(0xFFF3F7F5),
    onBackground = Color(0xFF17211C),
    surface = Color.White,
    onSurface = Color(0xFF17211C),
    surfaceVariant = Color(0xFFEAF1ED),
    onSurfaceVariant = Color(0xFF5B6B63),
    surfaceContainer = Color(0xFFF7FAF8),
    surfaceContainerLow = Color(0xFFF9FBFA),
    surfaceContainerHigh = Color(0xFFEFF4F1),
    surfaceContainerHighest = Color(0xFFE8EFEB),
    error = RedSoft,
    errorContainer = Color(0xFFFFE3E8),
    onErrorContainer = Color(0xFF6B0F21),
    outline = Color(0xFFC6D3CC),
    outlineVariant = Color(0xFFE1E9E4),
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF4FD69C),
    onPrimary = Color(0xFF00391F),
    primaryContainer = Color(0xFF1E5A40),
    onPrimaryContainer = Color(0xFFC8F5DF),
    secondary = Color(0xFFFFB74D),
    onSecondary = Color(0xFF3E2700),
    secondaryContainer = Color(0xFF5A3F0B),
    onSecondaryContainer = Color(0xFFFFDDB0),
    tertiary = Color(0xFF8AB4FF),
    background = Color(0xFF0F1513),
    onBackground = Color(0xFFE1E9E5),
    surface = Color(0xFF18201C),
    onSurface = Color(0xFFE1E9E5),
    surfaceVariant = Color(0xFF223029),
    onSurfaceVariant = Color(0xFFA9BBB2),
    surfaceContainer = Color(0xFF1B2420),
    surfaceContainerLow = Color(0xFF161E1A),
    surfaceContainerHigh = Color(0xFF212B26),
    surfaceContainerHighest = Color(0xFF28332D),
    error = Color(0xFFFF7A90),
    errorContainer = Color(0xFF5C1524),
    onErrorContainer = Color(0xFFFFD9DF),
    outline = Color(0xFF3D4B44),
    outlineVariant = Color(0xFF2C3832),
)

val LocalIsDark = staticCompositionLocalOf { false }

private val AppTypography = Typography().let { t ->
    t.copy(
        headlineLarge = t.headlineLarge.copy(fontWeight = FontWeight.Bold),
        headlineMedium = t.headlineMedium.copy(fontWeight = FontWeight.Bold),
        headlineSmall = t.headlineSmall.copy(fontWeight = FontWeight.Bold),
        titleLarge = t.titleLarge.copy(fontWeight = FontWeight.Bold),
        titleMedium = t.titleMedium.copy(fontWeight = FontWeight.SemiBold),
        labelLarge = t.labelLarge.copy(fontWeight = FontWeight.Bold, fontSize = 16.sp),
    )
}

val PriceStyle = TextStyle(fontWeight = FontWeight.ExtraBold, fontSize = 72.sp, lineHeight = 76.sp, letterSpacing = (-1).sp)

private val AppShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

@Composable
fun QiymetCapTheme(themeMode: String, content: @Composable () -> Unit) {
    val dark = when (themeMode) {
        "LIGHT" -> false
        "DARK" -> true
        else -> isSystemInDarkTheme()
    }
    androidx.compose.runtime.CompositionLocalProvider(LocalIsDark provides dark) {
        MaterialTheme(
            colorScheme = if (dark) DarkColors else LightColors,
            typography = AppTypography,
            shapes = AppShapes,
            content = content,
        )
    }
}

@Composable
fun headerBrush(): Brush =
    if (LocalIsDark.current) Brush.verticalGradient(listOf(Color(0xFF1E5A40), Color(0xFF143D2C)))
    else Brush.verticalGradient(listOf(Mint, Green))
