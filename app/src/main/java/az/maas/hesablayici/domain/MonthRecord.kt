package az.maas.hesablayici.domain

import java.time.YearMonth

enum class ThemeMode { SYSTEM, LIGHT, DARK }

/** Bir ayın bütün hesablama məlumatı. */
data class MonthRecord(
    val year: Int,
    val month: Int,
    val inputs: SalaryInputs = SalaryInputs(),
    val useCalendar: Boolean = false,
    /** Ayın günü (1..31) -> qeyd. Qeyd olmayan gün "işlənib, gecikməsiz" sayılır. */
    val days: Map<Int, DayEntry> = emptyMap(),
    val updatedAt: Long = 0L,
) {
    val key: String get() = keyOf(year, month)
    val yearMonth: YearMonth get() = YearMonth.of(year, month)
    val daysInMonth: Int get() = yearMonth.lengthOfMonth()

    /** Ayın bütün günləri üçün tam xəritə (qeyd olunmamış günlər işlənmiş sayılır). */
    fun fullDays(): Map<Int, DayEntry> =
        (1..daysInMonth).associateWith { days[it] ?: DayEntry(worked = true, lateMinutes = 0) }

    fun validate(): Validation = InputValidator.validate(
        inputs = inputs,
        useCalendar = useCalendar,
        days = fullDays(),
        daysInMonth = daysInMonth,
    )

    fun result(): SalaryResult? = (validate() as? Validation.Ok)?.let { SalaryCalculator.calculate(it.params) }

    companion object {
        fun keyOf(year: Int, month: Int): String = "%04d-%02d".format(year, month)
    }
}

data class AppData(
    val records: Map<String, MonthRecord> = emptyMap(),
    val themeMode: ThemeMode = ThemeMode.SYSTEM,
)
