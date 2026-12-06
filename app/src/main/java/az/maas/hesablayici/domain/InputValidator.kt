package az.maas.hesablayici.domain

import java.math.BigDecimal

/** İstifadəçinin daxil etdiyi xam mətn dəyərləri (yazıldığı kimi saxlanılır). */
data class SalaryInputs(
    val monthlySalary: String = "",
    val dailyHours: String = "",
    val workDays: String = "",
    val dailyLateMinutes: String = "",
    val overtimeHours: String = "",
    val overtimeRate: String = "",
    val otherDeductions: String = "",
    val bonus: String = "",
)

enum class Field {
    MONTHLY_SALARY, DAILY_HOURS, WORK_DAYS, DAILY_LATE, OVERTIME_HOURS, OVERTIME_RATE, OTHER_DEDUCTIONS, BONUS
}

/** Təqvimdəki bir günün qeydi. */
data class DayEntry(
    val worked: Boolean = true,
    val lateMinutes: Int = 0,
)

sealed interface Validation {
    data class Ok(val params: SalaryParams) : Validation
    data class Invalid(val errors: Map<Field, String>, val general: String? = null) : Validation
}

object InputValidator {

    private val MAX_MONEY = BigDecimal("1000000000")

    /**
     * Mətni ədədə çevirir. Vergül və nöqtə ondalıq ayırıcı kimi qəbul olunur,
     * boşluqlar (min ayırıcıları) silinir. Səhv mətn üçün null qaytarır.
     */
    fun parseDecimal(raw: String): BigDecimal? {
        val cleaned = raw.trim()
            .replace(" ", "")
            .replace(" ", "")
            .replace(',', '.')
        if (cleaned.isEmpty()) return null
        if (!Regex("^[+-]?(\\d+(\\.\\d*)?|\\.\\d+)$").matches(cleaned)) return null
        return try {
            BigDecimal(cleaned)
        } catch (e: NumberFormatException) {
            null
        }
    }

    /**
     * Girişləri yoxlayır. [days] və [useCalendar] verilərsə, təqvim rejimi tətbiq olunur:
     * yalnız ayın daxilindəki işlənmiş günlər və onların gecikmələri nəzərə alınır.
     */
    fun validate(
        inputs: SalaryInputs,
        useCalendar: Boolean = false,
        days: Map<Int, DayEntry> = emptyMap(),
        daysInMonth: Int = 31,
    ): Validation {
        val errors = linkedMapOf<Field, String>()

        fun required(field: Field, raw: String, label: String): BigDecimal? {
            if (raw.isBlank()) {
                errors[field] = "$label daxil edin"
                return null
            }
            val v = parseDecimal(raw)
            if (v == null) errors[field] = "Düzgün ədəd yazın"
            return v
        }

        fun optional(field: Field, raw: String): BigDecimal? {
            if (raw.isBlank()) return null
            val v = parseDecimal(raw)
            if (v == null) {
                errors[field] = "Düzgün ədəd yazın"
            } else if (v.signum() < 0) {
                errors[field] = "Mənfi ola bilməz"
            } else if (v > MAX_MONEY) {
                errors[field] = "Dəyər çox böyükdür"
            }
            return v
        }

        val salary = required(Field.MONTHLY_SALARY, inputs.monthlySalary, "Aylıq maaşı")
        if (salary != null && Field.MONTHLY_SALARY !in errors) {
            when {
                salary.signum() <= 0 -> errors[Field.MONTHLY_SALARY] = "0-dan böyük olmalıdır"
                salary > MAX_MONEY -> errors[Field.MONTHLY_SALARY] = "Dəyər çox böyükdür"
            }
        }

        val hours = required(Field.DAILY_HOURS, inputs.dailyHours, "İş saatını")
        if (hours != null && Field.DAILY_HOURS !in errors) {
            if (hours.signum() <= 0 || hours > BigDecimal(24)) {
                errors[Field.DAILY_HOURS] = "0 ilə 24 arasında olmalıdır"
            }
        }

        val workDaysDec = required(Field.WORK_DAYS, inputs.workDays, "İş günlərini")
        var workDays = 0
        if (workDaysDec != null && Field.WORK_DAYS !in errors) {
            val intVal = workDaysDec.toIntExactOrNull()
            if (intVal == null) {
                errors[Field.WORK_DAYS] = "Tam ədəd olmalıdır"
            } else if (intVal < 1 || intVal > 31) {
                errors[Field.WORK_DAYS] = "1 ilə 31 arasında olmalıdır"
            } else {
                workDays = intVal
            }
        }

        var dailyLate = 0
        if (!useCalendar && inputs.dailyLateMinutes.isNotBlank()) {
            val v = parseDecimal(inputs.dailyLateMinutes)
            val intVal = v?.toIntExactOrNull()
            when {
                v == null -> errors[Field.DAILY_LATE] = "Düzgün ədəd yazın"
                intVal == null -> errors[Field.DAILY_LATE] = "Tam dəqiqə yazın"
                intVal < 0 -> errors[Field.DAILY_LATE] = "Mənfi ola bilməz"
                hours != null && Field.DAILY_HOURS !in errors &&
                    BigDecimal(intVal) > hours.multiply(BigDecimal(60)) ->
                    errors[Field.DAILY_LATE] = "Gündəlik iş vaxtından çox ola bilməz"
                else -> dailyLate = intVal
            }
        }

        val overtimeHours = optional(Field.OVERTIME_HOURS, inputs.overtimeHours)
        if (overtimeHours != null && Field.OVERTIME_HOURS !in errors && overtimeHours > BigDecimal(744)) {
            errors[Field.OVERTIME_HOURS] = "Ayda 744 saatdan çox ola bilməz"
        }
        val overtimeRate = optional(Field.OVERTIME_RATE, inputs.overtimeRate)
        val other = optional(Field.OTHER_DEDUCTIONS, inputs.otherDeductions)
        val bonus = optional(Field.BONUS, inputs.bonus)

        var calendar: CalendarSummary? = null
        var general: String? = null
        if (useCalendar) {
            val valid = days.filterKeys { it in 1..daysInMonth }.values
            val worked = valid.count { it.worked }
            val late = valid.filter { it.worked }.sumOf { it.lateMinutes.coerceAtLeast(0) }
            calendar = CalendarSummary(workedDays = worked, totalLateMinutes = late)
            if (hours != null && Field.DAILY_HOURS !in errors) {
                val maxPerDay = hours.multiply(BigDecimal(60))
                if (valid.any { it.worked && BigDecimal(it.lateMinutes) > maxPerDay }) {
                    general = "Təqvimdə gecikməsi iş vaxtından çox olan gün var"
                }
            }
        }

        if (errors.isNotEmpty() || general != null) return Validation.Invalid(errors, general)

        return Validation.Ok(
            SalaryParams(
                monthlySalary = salary!!,
                dailyHours = hours!!,
                workDays = workDays,
                dailyLateMinutes = dailyLate,
                overtimeHours = overtimeHours ?: BigDecimal.ZERO,
                overtimeRate = overtimeRate,
                otherDeductions = other ?: BigDecimal.ZERO,
                bonus = bonus ?: BigDecimal.ZERO,
                calendar = calendar,
            )
        )
    }

    private fun BigDecimal.toIntExactOrNull(): Int? = try {
        stripTrailingZeros().intValueExact()
    } catch (e: ArithmeticException) {
        null
    }
}
