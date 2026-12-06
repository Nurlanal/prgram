package az.maas.hesablayici.domain

import java.math.BigDecimal
import java.math.RoundingMode

object Formatters {

    val MONTHS = listOf(
        "Yanvar", "Fevral", "Mart", "Aprel", "May", "İyun",
        "İyul", "Avqust", "Sentyabr", "Oktyabr", "Noyabr", "Dekabr",
    )

    /** Həftə günləri, bazar ertəsindən başlayaraq. */
    val WEEKDAYS_SHORT = listOf("B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B")

    fun monthName(month: Int): String = MONTHS[(month - 1).coerceIn(0, 11)]

    fun monthYear(year: Int, month: Int): String = "${monthName(month)} $year"

    /** 1250.5 -> "1 250.50" (nöqtə ondalıq, boşluq min ayırıcısı). */
    fun amount(value: BigDecimal, scale: Int = 2): String {
        val v = value.setScale(scale, RoundingMode.HALF_UP)
        val negative = v.signum() < 0
        val plain = v.abs().toPlainString()
        val intPart = plain.substringBefore('.')
        val frac = if (scale > 0) plain.substringAfter('.', "") else ""
        val grouped = intPart.reversed().chunked(3).joinToString(" ").reversed()
        val body = if (frac.isEmpty()) grouped else "$grouped.$frac"
        return if (negative) "-$body" else body
    }

    fun azn(value: BigDecimal, scale: Int = 2): String = "${amount(value, scale)} AZN"

    /** 450 -> "7 saat 30 dəqiqə", 45 -> "45 dəqiqə", 120 -> "2 saat". */
    fun duration(totalMinutes: Int): String {
        val h = totalMinutes / 60
        val m = totalMinutes % 60
        return when {
            h > 0 && m > 0 -> "$h saat $m dəqiqə"
            h > 0 -> "$h saat"
            else -> "$m dəqiqə"
        }
    }

    /** Ədədi artıq sıfırlar olmadan göstərir: 270.00 -> "270", 7.50 -> "7.5". */
    fun number(value: BigDecimal): String {
        val s = value.stripTrailingZeros()
        return (if (s.scale() < 0) s.setScale(0) else s).toPlainString()
    }
}
