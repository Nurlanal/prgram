package az.menimbudcem.app.domain

import az.menimbudcem.app.data.model.TxType
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneId

data class ChartPoint(val label: String, val value: Long)
data class DualPoint(val label: String, val income: Long, val expense: Long)
data class CategorySlice(val categoryId: Long?, val amount: Long, val share: Float)

/** Qrafiklər üçün statistik hesablamalar (köçürmə və borclar daxil deyil). */
object Stats {

    /** Son [days] günün (bu gün daxil) gündəlik xərcləri. */
    fun dailyExpenses(ledger: Ledger, today: LocalDate, days: Int = 7, zone: ZoneId = Dates.zone): List<ChartPoint> =
        (days - 1 downTo 0).map { back ->
            val d = today.minusDays(back.toLong())
            val v = BalanceCalculator.expense(ledger, Dates.startOfDay(d, zone), Dates.endOfDayExclusive(d, zone))
            ChartPoint(if (days <= 7) Dates.weekdayShort(d) else d.dayOfMonth.toString(), v)
        }

    /** Son [weeks] həftənin (bazar ertəsindən başlayan) xərcləri. */
    fun weeklyExpenses(ledger: Ledger, today: LocalDate, weeks: Int = 8, zone: ZoneId = Dates.zone): List<ChartPoint> {
        val current = Dates.weekStart(today)
        return (weeks - 1 downTo 0).map { back ->
            val start = current.minusWeeks(back.toLong())
            val v = BalanceCalculator.expense(ledger, Dates.startOfDay(start, zone), Dates.startOfDay(start.plusWeeks(1), zone))
            ChartPoint("${start.dayOfMonth}.${start.monthValue.toString().padStart(2, '0')}", v)
        }
    }

    /** Son [months] ayın xərcləri. */
    fun monthlyExpenses(ledger: Ledger, today: LocalDate, months: Int = 6, zone: ZoneId = Dates.zone): List<ChartPoint> {
        val current = YearMonth.from(today)
        return (months - 1 downTo 0).map { back ->
            val ym = current.minusMonths(back.toLong())
            val r = Dates.monthRange(ym, zone)
            ChartPoint(Dates.monthShort(ym), BalanceCalculator.expense(ledger, r.first, r.last + 1))
        }
    }

    /** [from, to) aralığında xərclərin kateqoriyalara görə bölgüsü (azalan sıra ilə). */
    fun categoryBreakdown(ledger: Ledger, from: Long, to: Long): List<CategorySlice> {
        val grouped = ledger.transactions
            .filter { it.type == TxType.EXPENSE && it.dateTime >= from && it.dateTime < to }
            .groupBy { it.categoryId }
            .mapValues { (_, v) -> v.sumOf { it.amount } }
        val total = grouped.values.sum()
        if (total == 0L) return emptyList()
        return grouped.map { (k, v) -> CategorySlice(k, v, v.toFloat() / total) }.sortedByDescending { it.amount }
    }

    /** Son [months] ay üzrə gəlir və xərc müqayisəsi. */
    fun incomeVsExpense(ledger: Ledger, today: LocalDate, months: Int = 6, zone: ZoneId = Dates.zone): List<DualPoint> {
        val current = YearMonth.from(today)
        return (months - 1 downTo 0).map { back ->
            val ym = current.minusMonths(back.toLong())
            val r = Dates.monthRange(ym, zone)
            DualPoint(
                Dates.monthShort(ym),
                BalanceCalculator.income(ledger, r.first, r.last + 1),
                BalanceCalculator.expense(ledger, r.first, r.last + 1),
            )
        }
    }
}
