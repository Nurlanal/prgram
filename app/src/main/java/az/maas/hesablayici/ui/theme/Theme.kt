package az.maas.hesablayici.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
import az.maas.hesablayici.domain.ThemeMode

private val Emerald900 = Color(0xFF063B30)
private val Emerald700 = Color(0xFF0B5D4B)
private val Emerald500 = Color(0xFF13896F)
private val Emerald300 = Color(0xFF5FD3B3)
private val Emerald100 = Color(0xFFCDEFE5)
private val Gold = Color(0xFFE0B15A)
private val GoldDark = Color(0xFF8A6420)

private val LightColors = lightColorScheme(
    primary = Emerald700,
    onPrimary = Color.White,
    primaryContainer = Emerald100,
    onPrimaryContainer = Emerald900,
    secondary = GoldDark,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFF7E6C4),
    onSecondaryContainer = Color(0xFF3A2A06),
    tertiary = Color(0xFF3D5A80),
    background = Color(0xFFF6F8F7),
    onBackground = Color(0xFF111816),
    surface = Color(0xFFF6F8F7),
    onSurface = Color(0xFF111816),
    surfaceVariant = Color(0xFFE2EAE7),
    onSurfaceVariant = Color(0xFF46524E),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFFFFFFF),
    surfaceContainer = Color(0xFFEFF3F1),
    surfaceContainerHigh = Color(0xFFE8EEEB),
    surfaceContainerHighest = Color(0xFFE1E8E5),
    outline = Color(0xFF76847F),
    outlineVariant = Color(0xFFC9D3CF),
    error = Color(0xFFBA1A1A),
    errorContainer = Color(0xFFFFDAD6),
)

private val DarkColors = darkColorScheme(
    primary = Emerald300,
    onPrimary = Color(0xFF00382C),
    primaryContainer = Color(0xFF0F4D3F),
    onPrimaryContainer = Emerald100,
    secondary = Gold,
    onSecondary = Color(0xFF3A2A06),
    secondaryContainer = Color(0xFF4A3A16),
    onSecondaryContainer = Color(0xFFF7E6C4),
    tertiary = Color(0xFFA9C7FF),
    background = Color(0xFF0E1412),
    onBackground = Color(0xFFE0E6E3),
    surface = Color(0xFF0E1412),
    onSurface = Color(0xFFE0E6E3),
    surfaceVariant = Color(0xFF26302D),
    onSurfaceVariant = Color(0xFFBAC6C1),
    surfaceContainerLowest = Color(0xFF090E0C),
    surfaceContainerLow = Color(0xFF151C1A),
    surfaceContainer = Color(0xFF19211E),
    surfaceContainerHigh = Color(0xFF212A27),
    surfaceContainerHighest = Color(0xFF2B3532),
    outline = Color(0xFF85928D),
    outlineVariant = Color(0xFF3A4541),
    error = Color(0xFFFFB4AB),
    errorContainer = Color(0xFF93000A),
)

/** Əlavə rənglər (müsbət/mənfi məbləğlər, hero kart qradiyenti). */
@Immutable
data class ExtraColors(
    val positive: Color,
    val negative: Color,
    val heroStart: Color,
    val heroEnd: Color,
    val onHero: Color,
    val accent: Color,
    val workedDay: Color,
    val offDay: Color,
)

private val LightExtra = ExtraColors(
    positive = Color(0xFF0F8A5F),
    negative = Color(0xFFC0392B),
    heroStart = Emerald700,
    heroEnd = Emerald900,
    onHero = Color.White,
    accent = Gold,
    workedDay = Color(0xFFD6F2E8),
    offDay = Color(0xFFECEFEE),
)

private val DarkExtra = ExtraColors(
    positive = Color(0xFF5FD3B3),
    negative = Color(0xFFFF8A80),
    heroStart = Color(0xFF13695A),
    heroEnd = Color(0xFF0A2D26),
    onHero = Color.White,
    accent = Gold,
    workedDay = Color(0xFF173F35),
    offDay = Color(0xFF1E2624),
)

val LocalExtraColors = staticCompositionLocalOf { LightExtra }

private val AppTypography = Typography().let { t ->
    t.copy(
        displayLarge = TextStyle(fontFamily = FontFamily.Default, fontWeight = FontWeight.Bold, fontSize = 52.sp, lineHeight = 58.sp, letterSpacing = (-1).sp),
        headlineMedium = t.headlineMedium.copy(fontWeight = FontWeight.Bold),
        titleLarge = t.titleLarge.copy(fontWeight = FontWeight.SemiBold),
        titleMedium = t.titleMedium.copy(fontWeight = FontWeight.SemiBold),
    )
}

@Composable
fun MaasTheme(mode: ThemeMode, content: @Composable () -> Unit) {
    val dark = when (mode) {
        ThemeMode.SYSTEM -> isSystemInDarkTheme()
        ThemeMode.LIGHT -> false
        ThemeMode.DARK -> true
    }
    CompositionLocalProvider(LocalExtraColors provides if (dark) DarkExtra else LightExtra) {
        MaterialTheme(
            colorScheme = if (dark) DarkColors else LightColors,
            typography = AppTypography,
            content = content,
        )
    }
}

@Composable
fun isDarkTheme(mode: ThemeMode): Boolean = when (mode) {
    ThemeMode.SYSTEM -> isSystemInDarkTheme()
    ThemeMode.LIGHT -> false
    ThemeMode.DARK -> true
}
