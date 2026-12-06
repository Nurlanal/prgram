package az.neontetris.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.neontetris.GameViewModel
import az.neontetris.Screen
import az.neontetris.game.PieceType
import kotlin.random.Random

private class FallingPiece(val type: PieceType, val xFrac: Float, val speed: Float, val offset: Float, val rot: Int, val scale: Float)

@Composable
fun MenuScreen(vm: GameViewModel) {
    val highScores by vm.highScores.collectAsState()
    val best = highScores.firstOrNull()?.score ?: 0

    val transition = rememberInfiniteTransition(label = "menu")
    val time by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(24000, easing = LinearEasing), RepeatMode.Restart),
        label = "time",
    )
    val pulse by transition.animateFloat(
        initialValue = 0.75f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(1600), RepeatMode.Reverse),
        label = "pulse",
    )
    val pieces = remember {
        val rnd = Random(7)
        List(16) {
            FallingPiece(
                type = PieceType.entries[rnd.nextInt(7)],
                xFrac = rnd.nextFloat(),
                speed = 1f + rnd.nextInt(3),
                offset = rnd.nextFloat(),
                rot = rnd.nextInt(4),
                scale = 0.7f + rnd.nextFloat() * 0.6f,
            )
        }
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Neon.bg2, Neon.bg)))
    ) {
        // Arxa fonda yavaş düşən fiqurlar
        Canvas(Modifier.fillMaxSize()) {
            val cell = size.width / 16f
            for (p in pieces) {
                val c = cell * p.scale
                val travel = size.height + c * 8
                val y = ((time * p.speed + p.offset) % 1f) * travel - c * 4
                val x = p.xFrac * (size.width - c * 3)
                for (cl in p.type.rotations[p.rot]) {
                    drawNeonCell(x + cl.x * c, y + cl.y * c, c, Neon.color(p.type), alpha = 0.14f, glow = false)
                }
            }
        }

        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = 32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.weight(0.8f))

            Text(
                "NEON",
                color = Neon.pink,
                fontSize = 20.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = 12.sp,
                style = TextStyle(shadow = Shadow(Neon.pink, Offset.Zero, 20f)),
            )
            Row(Modifier.graphicsLayer { scaleX = 0.96f + 0.04f * pulse; scaleY = 0.96f + 0.04f * pulse }) {
                val letters = "TETRIS"
                val colors = listOf(Neon.red, Neon.orange, Neon.yellow, Neon.green, Neon.cyan, Neon.purple)
                letters.forEachIndexed { i, ch ->
                    Text(
                        ch.toString(),
                        color = colors[i],
                        fontSize = 56.sp,
                        fontWeight = FontWeight.Black,
                        style = TextStyle(shadow = Shadow(colors[i].copy(alpha = pulse), Offset.Zero, 34f)),
                    )
                }
            }
            Spacer(Modifier.height(10.dp))
            Text(
                if (best > 0) "BEST  $best" else "OFFLINE • NO ADS",
                color = Neon.dim,
                fontSize = 13.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 3.sp,
            )

            Spacer(Modifier.weight(0.6f))

            Column(
                Modifier
                    .widthIn(max = 360.dp)
                    .fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                NeonButton("PLAY", Modifier.fillMaxWidth(), primary = true) { vm.startGame() }
                Spacer(Modifier.height(14.dp))
                NeonButton("HIGH SCORES", Modifier.fillMaxWidth(), accent = Neon.yellow) { vm.navigate(Screen.SCORES) }
                Spacer(Modifier.height(14.dp))
                NeonButton("SETTINGS", Modifier.fillMaxWidth(), accent = Neon.purple) { vm.navigate(Screen.SETTINGS) }
                Spacer(Modifier.height(14.dp))
                NeonButton("ABOUT", Modifier.fillMaxWidth(), accent = Neon.green) { vm.navigate(Screen.ABOUT) }
            }

            Spacer(Modifier.weight(1f))
            Text("v1.0", color = Neon.dim.copy(alpha = 0.5f), fontSize = 11.sp)
            Spacer(Modifier.height(10.dp))
        }
    }
}
