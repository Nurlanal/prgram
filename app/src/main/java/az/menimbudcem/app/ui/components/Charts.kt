package az.menimbudcem.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.ChartPoint
import az.menimbudcem.app.domain.DualPoint
import az.menimbudcem.app.domain.Money

@Composable
private fun rememberProgress(key: Any): Float {
    val anim = remember(key) { Animatable(0f) }
    LaunchedEffect(key) { anim.animateTo(1f, tween(600)) }
    return anim.value
}

/** Sütunlu qrafik (dəyər etiketləri ilə). */
@Composable
fun BarChart(points: List<ChartPoint>, color: Color, modifier: Modifier = Modifier, height: Int = 180) {
    val max = (points.maxOfOrNull { it.value } ?: 0L).coerceAtLeast(1L)
    val progress = rememberProgress(points)
    val grid = MaterialTheme.colorScheme.outlineVariant
    val track = MaterialTheme.colorScheme.surfaceContainerHighest
    Column(modifier) {
        Text(
            "Maks: " + Money.format(points.maxOfOrNull { it.value } ?: 0L),
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))
        Canvas(Modifier.fillMaxWidth().height(height.dp)) {
            val n = points.size.coerceAtLeast(1)
            val slot = size.width / n
            val barW = (slot * 0.56f).coerceAtMost(36.dp.toPx())
            for (i in 0..3) {
                val y = size.height * i / 3f
                drawLine(grid, Offset(0f, y), Offset(size.width, y), 1f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 8f)))
            }
            points.forEachIndexed { i, p ->
                val x = slot * i + (slot - barW) / 2
                drawRoundRect(track, Offset(x, 0f), Size(barW, size.height), CornerRadius(barW / 3))
                val h = size.height * (p.value.toFloat() / max) * progress
                if (h > 0f) drawRoundRect(color, Offset(x, size.height - h), Size(barW, h), CornerRadius(barW / 3))
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(Modifier.fillMaxWidth()) {
            points.forEach {
                Text(it.label, Modifier.weight(1f), style = MaterialTheme.typography.labelSmall, textAlign = TextAlign.Center,
                    color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            }
        }
        Row(Modifier.fillMaxWidth()) {
            points.forEach {
                Text(if (it.value == 0L) "" else Money.compact(it.value), Modifier.weight(1f), style = MaterialTheme.typography.labelSmall,
                    textAlign = TextAlign.Center, color = color, maxLines = 1)
            }
        }
    }
}

/** Gəlir/xərc müqayisəsi üçün cüt sütunlu qrafik. */
@Composable
fun DualBarChart(points: List<DualPoint>, incomeColor: Color, expenseColor: Color, modifier: Modifier = Modifier, height: Int = 200) {
    val max = points.maxOfOrNull { maxOf(it.income, it.expense) }?.coerceAtLeast(1L) ?: 1L
    val progress = rememberProgress(points)
    val grid = MaterialTheme.colorScheme.outlineVariant
    Column(modifier) {
        Canvas(Modifier.fillMaxWidth().height(height.dp)) {
            val n = points.size.coerceAtLeast(1)
            val slot = size.width / n
            val barW = (slot * 0.3f).coerceAtMost(22.dp.toPx())
            val gap = 4.dp.toPx()
            for (i in 0..3) {
                val y = size.height * i / 3f
                drawLine(grid, Offset(0f, y), Offset(size.width, y), 1f, pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 8f)))
            }
            points.forEachIndexed { i, p ->
                val center = slot * i + slot / 2
                val hi = size.height * (p.income.toFloat() / max) * progress
                val he = size.height * (p.expense.toFloat() / max) * progress
                if (hi > 0) drawRoundRect(incomeColor, Offset(center - gap / 2 - barW, size.height - hi), Size(barW, hi), CornerRadius(barW / 3))
                if (he > 0) drawRoundRect(expenseColor, Offset(center + gap / 2, size.height - he), Size(barW, he), CornerRadius(barW / 3))
            }
        }
        Spacer(Modifier.height(6.dp))
        Row(Modifier.fillMaxWidth()) {
            points.forEach {
                Text(it.label, Modifier.weight(1f), style = MaterialTheme.typography.labelSmall, textAlign = TextAlign.Center,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
            LegendDot(incomeColor, "Gəlir")
            LegendDot(expenseColor, "Xərc")
        }
    }
}

@Composable
fun LegendDot(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).clip(CircleShape).background(color))
        Spacer(Modifier.width(6.dp))
        Text(label, style = MaterialTheme.typography.labelMedium)
    }
}

/** Halqa (donut) diaqramı. */
@Composable
fun DonutChart(slices: List<Pair<Float, Color>>, centerTop: String, centerBottom: String, modifier: Modifier = Modifier, size: Int = 200) {
    val progress = rememberProgress(slices)
    val track = MaterialTheme.colorScheme.surfaceContainerHighest
    Box(modifier.size(size.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val stroke = 26.dp.toPx()
            val inset = stroke / 2
            val arcSize = Size(this.size.width - stroke, this.size.height - stroke)
            drawArc(track, 0f, 360f, false, Offset(inset, inset), arcSize, style = Stroke(stroke))
            var start = -90f
            val gapDeg = if (slices.size > 1) 1.5f else 0f
            for ((share, color) in slices) {
                val sweep = 360f * share * progress
                if (sweep > gapDeg) drawArc(color, start + gapDeg / 2, sweep - gapDeg, false, Offset(inset, inset), arcSize, style = Stroke(stroke, cap = StrokeCap.Butt))
                start += sweep
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(centerBottom, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(centerTop, style = MaterialTheme.typography.titleLarge)
        }
    }
}
