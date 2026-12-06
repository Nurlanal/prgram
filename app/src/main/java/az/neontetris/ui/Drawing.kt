package az.neontetris.ui

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.lerp
import kotlin.math.cos
import kotlin.math.sin

/** Neon blok: xarici parıltı + qradiyent gövdə + yuxarıda işıq zolağı. */
fun DrawScope.drawNeonCell(
    left: Float,
    top: Float,
    size: Float,
    color: Color,
    alpha: Float = 1f,
    glow: Boolean = true,
) {
    if (alpha <= 0.01f) return
    val pad = size * 0.06f
    val r = size * 0.2f
    if (glow) {
        val g = size * 0.10f
        drawRoundRect(
            color = color.copy(alpha = 0.22f * alpha),
            topLeft = Offset(left - g, top - g),
            size = Size(size + 2 * g, size + 2 * g),
            cornerRadius = CornerRadius(r * 1.5f),
        )
    }
    drawRoundRect(
        brush = Brush.verticalGradient(
            colors = listOf(lerp(color, Color.White, 0.30f), color, lerp(color, Color.Black, 0.35f)),
            startY = top,
            endY = top + size,
        ),
        topLeft = Offset(left + pad, top + pad),
        size = Size(size - 2 * pad, size - 2 * pad),
        cornerRadius = CornerRadius(r),
        alpha = alpha,
    )
    drawRoundRect(
        color = Color.White.copy(alpha = 0.30f * alpha),
        topLeft = Offset(left + pad * 2.2f, top + pad * 2f),
        size = Size(size - pad * 4.4f, size * 0.14f),
        cornerRadius = CornerRadius(size * 0.07f),
    )
}

/** Kölgə (ghost) fiqur xanası — yalnız kontur. */
fun DrawScope.drawGhostCell(left: Float, top: Float, size: Float, color: Color) {
    val pad = size * 0.1f
    val r = size * 0.2f
    drawRoundRect(
        color = color.copy(alpha = 0.08f),
        topLeft = Offset(left + pad, top + pad),
        size = Size(size - 2 * pad, size - 2 * pad),
        cornerRadius = CornerRadius(r),
    )
    drawRoundRect(
        color = color.copy(alpha = 0.55f),
        topLeft = Offset(left + pad, top + pad),
        size = Size(size - 2 * pad, size - 2 * pad),
        cornerRadius = CornerRadius(r),
        style = Stroke(width = size * 0.07f),
    )
}

// ---------------------------------------------------------------- ikonlar (Canvas)

private fun DrawScope.stroke(path: Path, c: Color, w: Float = size.minDimension * 0.12f) {
    drawPath(path, c, style = Stroke(width = w, cap = StrokeCap.Round, join = StrokeJoin.Round))
}

fun DrawScope.iconLeft(c: Color) {
    val w = size.width
    val h = size.height
    stroke(Path().apply {
        moveTo(w * 0.62f, h * 0.18f); lineTo(w * 0.30f, h * 0.5f); lineTo(w * 0.62f, h * 0.82f)
    }, c)
}

fun DrawScope.iconRight(c: Color) {
    val w = size.width
    val h = size.height
    stroke(Path().apply {
        moveTo(w * 0.38f, h * 0.18f); lineTo(w * 0.70f, h * 0.5f); lineTo(w * 0.38f, h * 0.82f)
    }, c)
}

fun DrawScope.iconDown(c: Color) {
    val w = size.width
    val h = size.height
    stroke(Path().apply {
        moveTo(w * 0.18f, h * 0.38f); lineTo(w * 0.5f, h * 0.70f); lineTo(w * 0.82f, h * 0.38f)
    }, c)
}

fun DrawScope.iconHardDrop(c: Color) {
    val w = size.width
    val h = size.height
    stroke(Path().apply {
        moveTo(w * 0.22f, h * 0.12f); lineTo(w * 0.5f, h * 0.38f); lineTo(w * 0.78f, h * 0.12f)
        moveTo(w * 0.22f, h * 0.40f); lineTo(w * 0.5f, h * 0.66f); lineTo(w * 0.78f, h * 0.40f)
        moveTo(w * 0.16f, h * 0.88f); lineTo(w * 0.84f, h * 0.88f)
    }, c)
}

fun DrawScope.iconRotate(c: Color) {
    val w = size.width
    val sw = size.minDimension * 0.12f
    val r = w * 0.32f
    val cx = w / 2f
    val cy = size.height / 2f
    val start = -40f
    val sweep = 280f
    drawArc(
        color = c,
        startAngle = start,
        sweepAngle = sweep,
        useCenter = false,
        topLeft = Offset(cx - r, cy - r),
        size = Size(2 * r, 2 * r),
        style = Stroke(width = sw, cap = StrokeCap.Round),
    )
    // Ox ucu — qövsün sonunda, saat əqrəbi istiqamətində
    val end = Math.toRadians((start + sweep).toDouble())
    val px = cx + r * cos(end).toFloat()
    val py = cy + r * sin(end).toFloat()
    val tx = -sin(end).toFloat()   // toxunan (saat əqrəbi istiqaməti)
    val ty = cos(end).toFloat()
    val nx = cos(end).toFloat()    // normal
    val ny = sin(end).toFloat()
    val a = w * 0.17f
    val path = Path().apply {
        moveTo(px + tx * a, py + ty * a)
        lineTo(px + nx * a * 0.8f, py + ny * a * 0.8f)
        lineTo(px - nx * a * 0.8f, py - ny * a * 0.8f)
        close()
    }
    drawPath(path, c)
}

fun DrawScope.iconHold(c: Color) {
    val w = size.width
    val h = size.height
    val sw = size.minDimension * 0.10f
    drawRoundRect(
        color = c.copy(alpha = 0.55f),
        topLeft = Offset(w * 0.14f, h * 0.14f),
        size = Size(w * 0.46f, h * 0.46f),
        cornerRadius = CornerRadius(w * 0.08f),
        style = Stroke(width = sw),
    )
    drawRoundRect(
        color = c,
        topLeft = Offset(w * 0.40f, h * 0.40f),
        size = Size(w * 0.46f, h * 0.46f),
        cornerRadius = CornerRadius(w * 0.08f),
        style = Stroke(width = sw),
    )
}

fun DrawScope.iconPause(c: Color) {
    val w = size.width
    val h = size.height
    val bw = w * 0.16f
    drawRoundRect(c, Offset(w * 0.28f, h * 0.22f), Size(bw, h * 0.56f), CornerRadius(bw / 2))
    drawRoundRect(c, Offset(w * 0.56f, h * 0.22f), Size(bw, h * 0.56f), CornerRadius(bw / 2))
}

fun DrawScope.iconBack(c: Color) = iconLeft(c)
