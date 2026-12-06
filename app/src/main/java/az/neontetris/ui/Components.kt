package az.neontetris.ui

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.neontetris.game.PieceType
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

private const val DAS_MS = 160L   // uzun basmada təkrarlamadan əvvəlki gecikmə
private const val ARR_MS = 45L    // təkrarlama intervalı

/** Menyu və dialoqlar üçün neon düymə. */
@Composable
fun NeonButton(
    text: String,
    modifier: Modifier = Modifier,
    primary: Boolean = false,
    accent: Color = Neon.cyan,
    onClick: () -> Unit,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.96f else 1f, spring(stiffness = Spring.StiffnessMediumLow), label = "btn")
    val shape = RoundedCornerShape(16.dp)
    val bg: Brush = if (primary) {
        Brush.horizontalGradient(listOf(accent, Neon.purple))
    } else {
        SolidColor(if (pressed) Neon.panel2 else Neon.panel)
    }
    Box(
        modifier = modifier
            .height(56.dp)
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .clip(shape)
            .background(bg, shape)
            .border(
                1.5.dp,
                Brush.horizontalGradient(listOf(accent.copy(alpha = 0.8f), Neon.purple.copy(alpha = 0.6f))),
                shape,
            )
            .clickable(interactionSource = interaction, indication = null, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            text = text,
            color = if (primary) Neon.bg else Neon.text,
            fontSize = 17.sp,
            fontWeight = FontWeight.Black,
            letterSpacing = 4.sp,
        )
    }
}

/** Kiçik kvadrat ikon düyməsi (Pause, Geri). */
@Composable
fun IconSquareButton(
    modifier: Modifier = Modifier,
    size: Dp = 48.dp,
    icon: DrawScope.(Color) -> Unit,
    onClick: () -> Unit,
) {
    val interaction = remember { MutableInteractionSource() }
    val pressed by interaction.collectIsPressedAsState()
    val shape = RoundedCornerShape(14.dp)
    Box(
        modifier = modifier
            .size(size)
            .clip(shape)
            .background(if (pressed) Neon.panel2 else Neon.panel, shape)
            .border(1.dp, Neon.border, shape)
            .clickable(interactionSource = interaction, indication = null, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(Modifier.size(size * 0.5f)) { icon(Neon.text) }
    }
}

/** Alt ekran başlığı: geri düyməsi + başlıq. */
@Composable
fun ScreenHeader(title: String, onBack: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        IconSquareButton(icon = { iconBack(it) }, onClick = onBack)
        Spacer(Modifier.width(16.dp))
        Text(
            text = title,
            color = Neon.text,
            fontSize = 24.sp,
            fontWeight = FontWeight.Black,
            letterSpacing = 3.sp,
        )
    }
}

/** Fiqurun kiçik önizləməsi (NEXT, HOLD). */
@Composable
fun PiecePreview(type: PieceType?, modifier: Modifier = Modifier, dim: Boolean = false) {
    Canvas(modifier) {
        if (type == null) return@Canvas
        val cells = type.rotations[0]
        val minX = cells.minOf { it.x }
        val maxX = cells.maxOf { it.x }
        val minY = cells.minOf { it.y }
        val maxY = cells.maxOf { it.y }
        val cols = maxX - minX + 1
        val rows = maxY - minY + 1
        val cell = minOf(size.width / 4.6f, size.height / 2.8f)
        val ox = (size.width - cols * cell) / 2f
        val oy = (size.height - rows * cell) / 2f
        val color = Neon.color(type)
        for (c in cells) {
            drawNeonCell(
                left = ox + (c.x - minX) * cell,
                top = oy + (c.y - minY) * cell,
                size = cell,
                color = color,
                alpha = if (dim) 0.3f else 1f,
                glow = !dim,
            )
        }
    }
}

/** Başlıqlı panel. */
@Composable
fun NeonPanel(
    label: String,
    modifier: Modifier = Modifier,
    accent: Color = Neon.cyan,
    content: @Composable () -> Unit,
) {
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier = modifier
            .clip(shape)
            .background(Neon.panel, shape)
            .border(1.dp, Neon.border, shape)
            .padding(6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = label,
            color = accent,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            letterSpacing = 2.sp,
            textAlign = TextAlign.Center,
        )
        content()
    }
}

/** SCORE / LEVEL / LINES göstəricisi. */
@Composable
fun StatBox(label: String, value: String, modifier: Modifier = Modifier, accent: Color = Neon.cyan) {
    val shape = RoundedCornerShape(12.dp)
    Column(
        modifier = modifier
            .clip(shape)
            .background(Neon.panel, shape)
            .border(1.dp, Neon.border, shape)
            .padding(horizontal = 10.dp, vertical = 5.dp),
        verticalArrangement = Arrangement.Center,
    ) {
        Text(label, color = accent, fontSize = 10.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
        Text(
            value,
            color = Neon.text,
            fontSize = 19.sp,
            fontWeight = FontWeight.Black,
            maxLines = 1,
        )
    }
}

/**
 * Oyun idarəetmə düyməsi. Basılan anda işləyir (gecikmə yoxdur);
 * repeat = true olduqda uzun basmada avtomatik təkrarlanır (DAS/ARR).
 * Hər düymənin öz toxunma emalı var — bir neçə düymə eyni anda basıla bilər.
 */
@Composable
fun ControlButton(
    label: String,
    accent: Color,
    modifier: Modifier = Modifier,
    repeat: Boolean = false,
    icon: DrawScope.(Color) -> Unit,
    onRelease: () -> Unit = {},
    onPress: () -> Unit,
) {
    val press by rememberUpdatedState(onPress)
    val release by rememberUpdatedState(onRelease)
    var pressed by remember { mutableStateOf(false) }
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessHigh),
        label = "ctrl",
    )
    val shape = RoundedCornerShape(18.dp)
    Box(
        modifier = modifier
            .graphicsLayer { scaleX = scale; scaleY = scale }
            .clip(shape)
            .background(
                Brush.verticalGradient(
                    if (pressed) listOf(accent.copy(alpha = 0.35f), accent.copy(alpha = 0.12f))
                    else listOf(Neon.panel2, Neon.panel)
                ),
                shape,
            )
            .border(1.5.dp, accent.copy(alpha = if (pressed) 0.95f else 0.35f), shape)
            .pointerInput(repeat) {
                coroutineScope {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = false)
                        down.consume()
                        pressed = true
                        val job = launch {
                            press()
                            if (repeat) {
                                delay(DAS_MS)
                                while (isActive) {
                                    press()
                                    delay(ARR_MS)
                                }
                            }
                        }
                        waitForUpOrCancellation()
                        job.cancel()
                        pressed = false
                        release()
                    }
                }
            },
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Canvas(Modifier.size(26.dp)) { icon(if (pressed) Color.White else accent) }
            Spacer(Modifier.height(3.dp))
            Text(
                text = label,
                color = if (pressed) Color.White else Neon.dim,
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 1.5.sp,
                maxLines = 1,
            )
        }
    }
}
