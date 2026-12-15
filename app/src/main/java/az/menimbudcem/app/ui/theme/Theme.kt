package az.menimbudcem.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.menimbudcem.app.data.prefs.ThemeMode

/** Maliyyə rəngləri: gəlir yaşıl, xərc qırmızı. */
@Immutable
data class FinanceColors(
    val income: Color,
    val incomeContainer: Color,
    val expense: Color,
    val expenseContainer: Color,
    val transfer: Color,
    val transferContainer: Color,
    val heroStart: Color,
    val heroEnd: Color,
    val onHero: Color,
)

private val LightFinance = FinanceColors(
    income = Color(0xFF16A34A), incomeContainer = Color(0xFFDCFCE7),
    expense = Color(0xFFDC2626), expenseContainer = Color(0xFFFEE2E2),
    transfer = Color(0xFF4F46E5), transferContainer = Color(0xFFE0E7FF),
    heroStart = Color(0xFF4F46E5), heroEnd = Color(0xFF7C3AED), onHero = Color.White,
)

private val DarkFinance = FinanceColors(
    income = Color(0xFF4ADE80), incomeContainer = Color(0xFF12301F),
    expense = Color(0xFFF87171), expenseContainer = Color(0xFF3A1618),
    transfer = Color(0xFFA5B4FC), transferContainer = Color(0xFF222A52),
    heroStart = Color(0xFF3730A3), heroEnd = Color(0xFF6D28D9), onHero = Color.White,
)

val LocalFinanceColors = staticCompositionLocalOf { LightFinance }

private val LightScheme = lightColorScheme(
    primary = Color(0xFF4F46E5),
    onPrimary = Color.White,
    primaryContainer = Color(0xFFE0E7FF),
    onPrimaryContainer = Color(0xFF1E1B4B),
    secondary = Color(0xFF0F766E),
    secondaryContainer = Color(0xFFCCFBF1),
    background = Color(0xFFF5F6FB),
    onBackground = Color(0xFF0F172A),
    surface = Color(0xFFF5F6FB),
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFE8EAF3),
    onSurfaceVariant = Color(0xFF5B6478),
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFFFFFFF),
    surfaceContainer = Color(0xFFFFFFFF),
    surfaceContainerHigh = Color(0xFFF0F1F8),
    surfaceContainerHighest = Color(0xFFE8EAF3),
    outline = Color(0xFFCBD0DD),
    outlineVariant = Color(0xFFE3E6EF),
    error = Color(0xFFDC2626),
)

private val DarkScheme = darkColorScheme(
    primary = Color(0xFF8B8CF8),
    onPrimary = Color(0xFF14123A),
    primaryContainer = Color(0xFF2E2A72),
    onPrimaryContainer = Color(0xFFE0E7FF),
    secondary = Color(0xFF5EEAD4),
    secondaryContainer = Color(0xFF134E4A),
    background = Color(0xFF0B0F1A),
    onBackground = Color(0xFFE6E9F2),
    surface = Color(0xFF0B0F1A),
    onSurface = Color(0xFFE6E9F2),
    surfaceVariant = Color(0xFF1F2537),
    onSurfaceVariant = Color(0xFF98A1B8),
    surfaceContainerLowest = Color(0xFF0E1320),
    surfaceContainerLow = Color(0xFF131929),
    surfaceContainer = Color(0xFF151B2B),
    surfaceContainerHigh = Color(0xFF1B2235),
    surfaceContainerHighest = Color(0xFF232B40),
    outline = Color(0xFF3A4359),
    outlineVariant = Color(0xFF262E42),
    error = Color(0xFFF87171),
)

private val AppTypography = Typography().let { t ->
    t.copy(
        displaySmall = t.displaySmall.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp),
        headlineMedium = t.headlineMedium.copy(fontWeight = FontWeight.Bold),
        headlineSmall = t.headlineSmall.copy(fontWeight = FontWeight.SemiBold),
        titleLarge = t.titleLarge.copy(fontWeight = FontWeight.SemiBold),
        titleMedium = t.titleMedium.copy(fontWeight = FontWeight.SemiBold),
        labelLarge = t.labelLarge.copy(fontWeight = FontWeight.SemiBold),
    )
}

private val AppShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

@Composable
fun isAppDark(mode: ThemeMode): Boolean = when (mode) {
    ThemeMode.SYSTEM -> isSystemInDarkTheme()
    ThemeMode.LIGHT -> false
    ThemeMode.DARK -> true
}

@Composable
fun MenimBudcemTheme(dark: Boolean, content: @Composable () -> Unit) {
    androidx.compose.runtime.CompositionLocalProvider(LocalFinanceColors provides if (dark) DarkFinance else LightFinance) {
        MaterialTheme(
            colorScheme = if (dark) DarkScheme else LightScheme,
            typography = AppTypography,
            shapes = AppShapes,
            content = content,
        )
    }
}

object Fin {
    val colors: FinanceColors
        @Composable get() = LocalFinanceColors.current
}

val AmountStyle = TextStyle(fontWeight = FontWeight.Bold, letterSpacing = (-0.3).sp)
