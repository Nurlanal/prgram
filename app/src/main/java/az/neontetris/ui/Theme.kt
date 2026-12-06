package az.neontetris.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import az.neontetris.game.PieceType

object Neon {
    val bg = Color(0xFF07080F)
    val bg2 = Color(0xFF0D0F1D)
    val boardBg = Color(0xFF0A0C17)
    val panel = Color(0xFF111426)
    val panel2 = Color(0xFF171B33)
    val border = Color(0xFF242945)
    val grid = Color(0xFF161A2E)
    val text = Color(0xFFEDEFFF)
    val dim = Color(0xFF8187A8)

    val cyan = Color(0xFF00F0FF)
    val yellow = Color(0xFFFFE14D)
    val purple = Color(0xFFB84DFF)
    val green = Color(0xFF39FF88)
    val red = Color(0xFFFF3B6B)
    val blue = Color(0xFF3D7BFF)
    val orange = Color(0xFFFF9F1C)
    val pink = Color(0xFFFF4DD8)

    private val pieceColors = listOf(cyan, yellow, purple, green, red, blue, orange)

    fun color(type: PieceType): Color = pieceColors[type.ordinal]
    fun color(index: Int): Color = pieceColors[index.coerceIn(0, pieceColors.lastIndex)]
}

@Composable
fun NeonTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Neon.cyan,
            secondary = Neon.purple,
            background = Neon.bg,
            surface = Neon.panel,
            onPrimary = Neon.bg,
            onBackground = Neon.text,
            onSurface = Neon.text,
        ),
        content = content,
    )
}
