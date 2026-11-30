package az.qiymetcap.print

import az.qiymetcap.data.AppSettings
import kotlin.math.roundToInt

/**
 * Etiket/kağız ölçüsü.
 * [printWidthMm] — çap oluna bilən en (çek printerlərində kağız enindən kiçikdir).
 */
data class LabelSpec(
    val id: String,
    val title: String,
    val paperWidthMm: Float,
    val printWidthMm: Float,
    val heightMm: Float,
    val isReceipt: Boolean,
) {
    fun widthDots(dpi: Int): Int = ((printWidthMm * dpi / 25.4f).roundToInt() / 8) * 8
    fun heightDots(dpi: Int): Int = (heightMm * dpi / 25.4f).roundToInt()

    companion object {
        val presets = listOf(
            LabelSpec("40x30", "40 × 30 mm", 40f, 40f, 30f, false),
            LabelSpec("50x30", "50 × 30 mm", 50f, 50f, 30f, false),
            LabelSpec("58", "58 mm (çek kağızı)", 58f, 48f, 40f, true),
            LabelSpec("80", "80 mm (çek kağızı)", 80f, 72f, 50f, true),
        )

        fun from(s: AppSettings): LabelSpec {
            if (s.labelSizeId == "custom") {
                val w = s.customWidthMm.coerceIn(15f, 120f)
                val h = s.customHeightMm.coerceIn(10f, 200f)
                return LabelSpec("custom", "Xüsusi ${fmt(w)} × ${fmt(h)} mm", w, w, h, false)
            }
            return presets.firstOrNull { it.id == s.labelSizeId } ?: presets[0]
        }

        private fun fmt(f: Float) = if (f % 1f == 0f) f.toInt().toString() else f.toString()
    }
}
