package az.neontetris.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.neontetris.GameViewModel
import az.neontetris.game.GameStatus
import az.neontetris.game.TetrisEngine
import kotlinx.coroutines.isActive
import kotlin.math.abs

@Composable
fun GameScreen(vm: GameViewModel) {
    val settings by vm.settings.collectAsState()

    // Oyun dövrü — ekranın yenilənmə tezliyi ilə sinxron
    LaunchedEffect(Unit) {
        var last = androidx.compose.runtime.withFrameNanos { it }
        while (isActive) {
            val now = androidx.compose.runtime.withFrameNanos { it }
            val dt = ((now - last) / 1_000_000f).coerceIn(0f, 50f)
            last = now
            vm.tick(dt)
        }
    }

    BackHandler {
        when (vm.status) {
            GameStatus.GAME_OVER -> vm.quitToMenu()
            else -> vm.togglePause()
        }
    }

    Box(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Neon.bg2, Neon.bg)))
    ) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = 12.dp, vertical = 8.dp)
        ) {
            // ---- Yuxarı panel: Pause + SCORE / LEVEL / LINES
            Row(
                Modifier
                    .fillMaxWidth()
                    .height(52.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                IconSquareButton(size = 52.dp, icon = { iconPause(it) }, onClick = { vm.pauseGame() })
                StatBox("SCORE", vm.score.toString(), Modifier.weight(1.5f).fillMaxHeight(), Neon.cyan)
                StatBox("LEVEL", vm.level.toString(), Modifier.weight(1f).fillMaxHeight(), Neon.purple)
                StatBox("LINES", vm.lines.toString(), Modifier.weight(1f).fillMaxHeight(), Neon.green)
            }

            Spacer(Modifier.height(10.dp))

            // ---- Orta hissə: HOLD | oyun sahəsi | NEXT
            BoxWithConstraints(
                Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center,
            ) {
                val gap = 8.dp
                val side = (maxWidth * 0.19f).coerceIn(54.dp, 92.dp)
                val boardW = minOf(maxWidth - side * 2 - gap * 2, maxHeight / 2)
                val boardH = boardW * 2

                Row(verticalAlignment = Alignment.Top) {
                    Column(Modifier.width(side)) {
                        NeonPanel("HOLD", accent = Neon.pink) {
                            PiecePreview(
                                vm.hold,
                                Modifier
                                    .fillMaxWidth()
                                    .height(side * 0.62f),
                                dim = vm.holdUsed,
                            )
                        }
                    }
                    Spacer(Modifier.width(gap))
                    Box(Modifier.size(boardW, boardH), contentAlignment = Alignment.Center) {
                        Board(vm, settings.ghost, Modifier.fillMaxSize())
                        PopupLabel(vm)
                    }
                    Spacer(Modifier.width(gap))
                    Column(Modifier.width(side)) {
                        NeonPanel("NEXT", accent = Neon.cyan) {
                            val next = vm.next
                            PiecePreview(
                                next.getOrNull(0),
                                Modifier
                                    .fillMaxWidth()
                                    .height(side * 0.62f)
                            )
                            Spacer(Modifier.height(4.dp))
                            PiecePreview(
                                next.getOrNull(1),
                                Modifier
                                    .fillMaxWidth()
                                    .height(side * 0.45f),
                                dim = false,
                            )
                            PiecePreview(
                                next.getOrNull(2),
                                Modifier
                                    .fillMaxWidth()
                                    .height(side * 0.45f),
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // ---- İdarəetmə düymələri
            Controls(vm)
        }

        // ---- Pause ekranı
        AnimatedVisibility(
            visible = vm.status == GameStatus.PAUSED,
            enter = fadeIn(tween(180)),
            exit = fadeOut(tween(150)),
        ) {
            Overlay {
                OverlayTitle("PAUSE", Neon.cyan)
                Spacer(Modifier.height(28.dp))
                NeonButton("RESUME", Modifier.fillMaxWidth(), primary = true) { vm.resumeGame() }
                Spacer(Modifier.height(12.dp))
                NeonButton("RESTART", Modifier.fillMaxWidth()) { vm.startGame() }
                Spacer(Modifier.height(12.dp))
                NeonButton("MENU", Modifier.fillMaxWidth(), accent = Neon.purple) { vm.quitToMenu() }
            }
        }

        // ---- Game Over ekranı
        AnimatedVisibility(
            visible = vm.status == GameStatus.GAME_OVER,
            enter = fadeIn(tween(350)) + scaleIn(tween(350), initialScale = 0.92f),
            exit = fadeOut(tween(150)),
        ) {
            val highScores by vm.highScores.collectAsState()
            val best = maxOf(highScores.firstOrNull()?.score ?: 0, vm.score)
            Overlay {
                OverlayTitle("GAME OVER", Neon.red)
                Spacer(Modifier.height(18.dp))
                if (vm.isNewHighScore) {
                    Text(
                        "★ YENİ REKORD! ★",
                        color = Neon.yellow,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Black,
                        letterSpacing = 2.sp,
                        style = TextStyle(shadow = Shadow(Neon.yellow, Offset.Zero, 18f)),
                    )
                    Spacer(Modifier.height(10.dp))
                }
                Text("SCORE", color = Neon.dim, fontSize = 12.sp, letterSpacing = 3.sp)
                Text(
                    vm.score.toString(),
                    color = Neon.text,
                    fontSize = 44.sp,
                    fontWeight = FontWeight.Black,
                    style = TextStyle(shadow = Shadow(Neon.cyan, Offset.Zero, 22f)),
                )
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
                    MiniStat("LEVEL", vm.level.toString())
                    MiniStat("LINES", vm.lines.toString())
                    MiniStat("BEST", best.toString())
                }
                Spacer(Modifier.height(28.dp))
                NeonButton("RESTART", Modifier.fillMaxWidth(), primary = true) { vm.startGame() }
                Spacer(Modifier.height(12.dp))
                NeonButton("MENU", Modifier.fillMaxWidth(), accent = Neon.purple) { vm.quitToMenu() }
            }
        }
    }
}

@Composable
private fun Controls(vm: GameViewModel) {
    Column(
        Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        Row(
            Modifier
                .fillMaxWidth()
                .height(68.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            ControlButton("HOLD", Neon.pink, Modifier.weight(1f).fillMaxHeight(), icon = { iconHold(it) }) {
                vm.holdPiece()
            }
            ControlButton("DÖNDƏR", Neon.purple, Modifier.weight(1.3f).fillMaxHeight(), icon = { iconRotate(it) }) {
                vm.rotate()
            }
            ControlButton("HARD DROP", Neon.orange, Modifier.weight(1f).fillMaxHeight(), icon = { iconHardDrop(it) }) {
                vm.hardDrop()
            }
        }
        Row(
            Modifier
                .fillMaxWidth()
                .height(74.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            ControlButton(
                "SOL", Neon.cyan, Modifier.weight(1f).fillMaxHeight(),
                repeat = true, icon = { iconLeft(it) },
            ) { vm.moveLeft() }
            ControlButton(
                "AŞAĞI", Neon.green, Modifier.weight(1f).fillMaxHeight(),
                icon = { iconDown(it) },
                onRelease = { vm.softDrop(false) },
            ) { vm.softDrop(true) }
            ControlButton(
                "SAĞ", Neon.cyan, Modifier.weight(1f).fillMaxHeight(),
                repeat = true, icon = { iconRight(it) },
            ) { vm.moveRight() }
        }
    }
}

/** Oyun sahəsi — Canvas ilə çəkilir. */
@Composable
private fun Board(vm: GameViewModel, showGhost: Boolean, modifier: Modifier) {
    val shape = RoundedCornerShape(10.dp)
    Canvas(
        modifier
            .clip(shape)
            .background(Neon.boardBg, shape)
            .border(
                1.5.dp,
                Brush.verticalGradient(listOf(Neon.cyan.copy(alpha = 0.7f), Neon.purple.copy(alpha = 0.7f))),
                shape,
            )
    ) {
        @Suppress("UNUSED_VARIABLE")
        val tickFrame = vm.frame // hər kadrda yenidən çəkmək üçün oxunur
        val e = vm.engine
        val w = TetrisEngine.WIDTH
        val hidden = TetrisEngine.HIDDEN_ROWS
        val cs = size.width / w

        // Tor xətləri
        for (i in 1 until w) {
            drawLine(Neon.grid, Offset(i * cs, 0f), Offset(i * cs, size.height), 1f)
        }
        for (j in 1 until TetrisEngine.VISIBLE_HEIGHT) {
            drawLine(Neon.grid, Offset(0f, j * cs), Offset(size.width, j * cs), 1f)
        }

        // Hard drop izi
        val trail = e.trail
        if (trail.isNotEmpty()) {
            val a = e.trailAlpha
            for (t in trail) {
                val top = (t.fromRow - hidden).coerceAtLeast(0) * cs
                val bottom = (t.toRow - hidden).coerceAtLeast(0) * cs
                if (bottom > top) {
                    val c = Neon.color(t.type)
                    drawRect(
                        brush = Brush.verticalGradient(
                            listOf(Color.Transparent, c.copy(alpha = 0.40f * a)),
                            startY = top,
                            endY = bottom,
                        ),
                        topLeft = Offset(t.col * cs + cs * 0.12f, top),
                        size = Size(cs * 0.76f, bottom - top),
                    )
                }
            }
        }

        // Yerləşmiş bloklar
        val clearing = e.clearingRows
        val prog = e.clearProgress
        for (r in hidden until TetrisEngine.HEIGHT) {
            val inClear = clearing.isNotEmpty() && r in clearing
            for (c in 0 until w) {
                val v = e.board[r * w + c]
                if (v == 0) continue
                val color = Neon.color(v - 1)
                val left = c * cs
                val top = (r - hidden) * cs
                if (inClear) {
                    // Mərkəzdən kənarlara doğru yox olur
                    val dist = abs(c - 4.5f) / 5f
                    if (dist < prog) continue
                    drawNeonCell(left, top, cs, lerp(color, Color.White, 0.25f + 0.75f * prog))
                } else {
                    drawNeonCell(left, top, cs, color, glow = false)
                }
            }
        }
        if (clearing.isNotEmpty()) {
            for (r in clearing) {
                if (r < hidden) continue
                drawRect(
                    color = Color.White.copy(alpha = (1f - prog) * 0.45f),
                    topLeft = Offset(0f, (r - hidden) * cs),
                    size = Size(size.width, cs),
                )
            }
        }

        val p = e.active
        if (p != null) {
            val color = Neon.color(p.type)
            // Kölgə fiqur
            if (showGhost) {
                val gy = e.ghostY()
                if (gy != p.y) {
                    for (cell in p.cells) {
                        val row = gy + cell.y
                        if (row < hidden) continue
                        drawGhostCell((p.x + cell.x) * cs, (row - hidden) * cs, cs, color)
                    }
                }
            }
            // Aktiv fiqur
            for (cell in p.cells) {
                val row = p.y + cell.y
                if (row < hidden) continue
                drawNeonCell((p.x + cell.x) * cs, (row - hidden) * cs, cs, color, glow = true)
            }
        }
    }
}

/** "TETRIS!", "DOUBLE", "LEVEL 5" kimi qısa animasiyalı yazılar. */
@Composable
private fun PopupLabel(vm: GameViewModel) {
    val keyValue = vm.popupKey
    if (keyValue == 0) return
    key(keyValue) {
        val anim = remember { Animatable(0f) }
        LaunchedEffect(Unit) { anim.animateTo(1f, tween(1100, easing = LinearEasing)) }
        val t = anim.value
        if (t < 1f) {
            val fade = if (t < 0.15f) t / 0.15f else 1f - ((t - 0.15f) / 0.85f)
            val scale = if (t < 0.15f) 0.6f + 0.6f * (t / 0.15f) else 1.2f - 0.2f * ((t - 0.15f) / 0.85f)
            val text = vm.popupText
            val color = when {
                text.startsWith("TETRIS") -> Neon.cyan
                text.startsWith("LEVEL") -> Neon.yellow
                else -> Neon.text
            }
            Text(
                text = text,
                color = color,
                fontSize = 28.sp,
                fontWeight = FontWeight.Black,
                letterSpacing = 2.sp,
                style = TextStyle(shadow = Shadow(color, Offset.Zero, 24f)),
                modifier = Modifier.graphicsLayer {
                    alpha = fade.coerceIn(0f, 1f)
                    scaleX = scale
                    scaleY = scale
                    translationY = -t * 60f
                },
            )
        }
    }
}

@Composable
private fun Overlay(content: @Composable () -> Unit) {
    Box(
        Modifier
            .fillMaxSize()
            .background(Color(0xE605060C))
            .pointerInput(Unit) { detectTapGestures { } },
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier
                .widthIn(max = 340.dp)
                .fillMaxWidth()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            content()
        }
    }
}

@Composable
private fun OverlayTitle(text: String, color: Color) {
    Text(
        text = text,
        color = color,
        fontSize = 40.sp,
        fontWeight = FontWeight.Black,
        letterSpacing = 4.sp,
        style = TextStyle(shadow = Shadow(color, Offset.Zero, 30f)),
    )
}

@Composable
private fun MiniStat(label: String, value: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(label, color = Neon.dim, fontSize = 11.sp, letterSpacing = 2.sp)
        Text(value, color = Neon.text, fontSize = 20.sp, fontWeight = FontWeight.Bold)
    }
}
