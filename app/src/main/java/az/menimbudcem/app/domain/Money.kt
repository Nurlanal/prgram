package az.menimbudcem.app.domain

import java.math.BigDecimal
import kotlin.math.abs

/** AZN məbləğlərinin formatlanması və təhlükəsiz oxunması (qəpiklə). */
object Money {
    const val SYMBOL = "₼"

    /** 1 milyard manatdan böyük məbləğ qəbul edilmir. */
    const val MAX_MINOR: Long = 100_000_000_000L

    /**
     * 123456 -> "1 234,56 ₼". Azərbaycan formatı: minlik ayırıcı boşluq, onluq ayırıcı vergül.
     */
    fun format(minor: Long, withSymbol: Boolean = true, signed: Boolean = false): String {
        val negative = minor < 0
        val a = abs(minor)
        val whole = a / 100
        val frac = (a % 100).toInt()
        val wholeStr = groupThousands(whole)
        val sign = when {
            negative -> "−"
            signed && minor > 0 -> "+"
            else -> ""
        }
        val body = "$sign$wholeStr,${frac.toString().padStart(2, '0')}"
        return if (withSymbol) "$body $SYMBOL" else body
    }

    /** Kompakt format (qrafiklərin oxu üçün): 1200000 -> "12 min". */
    fun compact(minor: Long): String {
        val azn = minor / 100.0
        val a = abs(azn)
        val sign = if (azn < 0) "−" else ""
        return when {
            a >= 1_000_000 -> sign + trim(a / 1_000_000) + " mln"
            a >= 1_000 -> sign + trim(a / 1_000) + " min"
            else -> sign + trim(a)
        }
    }

    private fun trim(v: Double): String {
        val r = Math.round(v * 10) / 10.0
        return if (r % 1.0 == 0.0) r.toLong().toString() else r.toString().replace('.', ',')
    }

    private fun groupThousands(n: Long): String {
        val s = n.toString()
        val sb = StringBuilder()
        for ((i, c) in s.withIndex()) {
            if (i > 0 && (s.length - i) % 3 == 0) sb.append(' ')
            sb.append(c)
        }
        return sb.toString()
    }

    /**
     * İstifadəçinin yazdığı mətni qəpiyə çevirir.
     * "12", "12,5", "12.50", "1 250,75" qəbul olunur.
     * Düzgün olmayan, 2-dən çox onluq rəqəmli və ya həddən böyük dəyər üçün null qaytarır.
     * Mənfi işarəli dəyər qəbul edilmir.
     */
    fun parse(input: String): Long? {
        val cleaned = input.trim()
            .replace(" ", "")
            .replace(" ", "")
            .replace(SYMBOL, "")
            .replace(',', '.')
        if (cleaned.isEmpty()) return null
        if (!Regex("^\\d+(\\.\\d{0,2})?$").matches(cleaned)) return null
        return try {
            val bd = BigDecimal(cleaned.trimEnd('.')).movePointRight(2)
            if (bd > BigDecimal.valueOf(MAX_MINOR)) null else bd.longValueExact()
        } catch (e: ArithmeticException) {
            null
        } catch (e: NumberFormatException) {
            null
        }
    }

    /** Redaktə üçün qəpiyi sahəyə yazılacaq mətnə çevirir: 125050 -> "1250,50", 1200 -> "12". */
    fun toInput(minor: Long): String {
        val whole = minor / 100
        val frac = (minor % 100).toInt()
        return if (frac == 0) whole.toString() else "$whole,${frac.toString().padStart(2, '0')}"
    }
}
