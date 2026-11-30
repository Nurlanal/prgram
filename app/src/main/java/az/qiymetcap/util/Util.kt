package az.qiymetcap.util

import java.math.BigDecimal
import java.math.RoundingMode
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object TextNorm {
    /** Kiçik hərf + Azərbaycan hərflərinin latın qarşılığı (axtarış və sütun tanıma üçün). */
    fun fold(s: String): String {
        val lower = s.lowercase(Locale.ROOT)
        val sb = StringBuilder(lower.length)
        for (ch in lower) {
            when (ch) {
                'ə' -> sb.append('e')
                'ı' -> sb.append('i')
                'ş' -> sb.append('s')
                'ç' -> sb.append('c')
                'ğ' -> sb.append('g')
                'ö' -> sb.append('o')
                'ü' -> sb.append('u')
                '̇' -> {}
                else -> sb.append(ch)
            }
        }
        return sb.toString()
    }
}

object Fmt {
    private val AZ = Locale("az")

    fun price(value: Double): String =
        BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP).toPlainString()

    fun priceWithCurrency(value: Double, currency: String): String = "${price(value)} $currency"

    fun dateTime(ms: Long): String = SimpleDateFormat("dd.MM.yyyy HH:mm", AZ).format(Date(ms))
    fun date(ms: Long): String = SimpleDateFormat("dd.MM.yyyy", AZ).format(Date(ms))
    fun time(ms: Long): String = SimpleDateFormat("HH:mm", AZ).format(Date(ms))
    fun fileStamp(ms: Long): String = SimpleDateFormat("yyyyMMdd_HHmm", Locale.US).format(Date(ms))

    /** "2,50", "2.50 AZN", "1 234,50", "₼3" → Double (2 rəqəm dəqiqliklə). */
    fun parsePrice(input: String): Double? {
        var s = input.trim()
        if (s.isEmpty()) return null
        s = s.filter { it.isDigit() || it == '.' || it == ',' || it == '-' }
        if (s.isEmpty() || s == "-") return null
        val lastDot = s.lastIndexOf('.')
        val lastComma = s.lastIndexOf(',')
        s = when {
            lastDot >= 0 && lastComma >= 0 -> {
                if (lastComma > lastDot) s.replace(".", "").replace(',', '.') else s.replace(",", "")
            }
            lastComma >= 0 -> {
                // "1,234" (minlik) və ya "2,50" (onluq)
                if (s.count { it == ',' } > 1) s.replace(",", "") else s.replace(',', '.')
            }
            else -> if (s.count { it == '.' } > 1) s.replace(".", "") else s
        }
        return try {
            BigDecimal(s).setScale(2, RoundingMode.HALF_UP).toDouble()
        } catch (e: NumberFormatException) {
            null
        }
    }
}
