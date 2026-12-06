package az.maas.hesablayici.domain

import java.math.BigDecimal
import java.math.MathContext
import java.math.RoundingMode

/**
 * Təsdiqlənmiş (validasiyadan keçmiş) hesablama girişləri.
 * Bütün pul dəyərləri AZN ilə, BigDecimal tipindədir.
 */
data class SalaryParams(
    val monthlySalary: BigDecimal,
    val dailyHours: BigDecimal,
    /** Aylıq plan iş günləri (norma). */
    val workDays: Int,
    /** Gündəlik gecikmə (dəqiqə). Təqvim rejimində istifadə olunmur. */
    val dailyLateMinutes: Int,
    val overtimeHours: BigDecimal = BigDecimal.ZERO,
    /** 1 saat əlavə işin ödənişi. null olarsa, adi saatlıq maaş tətbiq olunur. */
    val overtimeRate: BigDecimal? = null,
    val otherDeductions: BigDecimal = BigDecimal.ZERO,
    val bonus: BigDecimal = BigDecimal.ZERO,
    /** Təqvim məlumatı (null = sadə rejim). */
    val calendar: CalendarSummary? = null,
)

/** Təqvimdən toplanmış məlumat: yalnız işlənmiş günlər nəzərə alınır. */
data class CalendarSummary(
    val workedDays: Int,
    val totalLateMinutes: Int,
)

data class SalaryResult(
    /** Ümumi aylıq iş saatı (norma): iş saatı × iş günləri. */
    val totalWorkHours: BigDecimal,
    /** Faktiki işlənmiş günlər (sadə rejimdə = iş günləri). */
    val workedDays: Int,
    /** İşlənməyən (buraxılmış) günlər — yalnız təqvim rejimində. */
    val missedDays: Int,
    /** Bir saatın əməkhaqqı (dəqiq, 10 rəqəm). */
    val hourlyRate: BigDecimal,
    /** Bir dəqiqənin əməkhaqqı (dəqiq, 10 rəqəm). */
    val minuteRate: BigDecimal,
    /** Ümumi gecikmə (dəqiqə). */
    val totalLateMinutes: Int,
    val monthlySalary: BigDecimal,
    val lateDeduction: BigDecimal,
    /** Təqvim rejimində işlənməyən günlərə görə tutulma. */
    val absenceDeduction: BigDecimal,
    val overtimePay: BigDecimal,
    val bonus: BigDecimal,
    val otherDeductions: BigDecimal,
    val finalSalary: BigDecimal,
)

/**
 * Maaş hesablayıcısı.
 *
 * Yuvarlaqlaşdırma xətasının qarşısını almaq üçün hər pul komponenti
 * yalnız bir dəfə, sonda bölünür (aralıq yuvarlaqlaşdırılmış saatlıq maaş
 * istifadə olunmur). Hər komponent 2 rəqəmə HALF_UP yuvarlaqlaşdırılır və
 * yekun maaş bu yuvarlaqlaşdırılmış komponentlərin cəmidir — beləliklə
 * ekranda göstərilən sətirlər həmişə dəqiq toplanır.
 */
object SalaryCalculator {

    const val MONEY_SCALE = 2
    private const val RATE_SCALE = 10
    private val SIXTY = BigDecimal(60)

    fun money(value: BigDecimal): BigDecimal = value.setScale(MONEY_SCALE, RoundingMode.HALF_UP)

    fun calculate(p: SalaryParams): SalaryResult {
        require(p.monthlySalary.signum() > 0) { "Aylıq maaş müsbət olmalıdır" }
        require(p.dailyHours.signum() > 0) { "Gündəlik iş saatı müsbət olmalıdır" }
        require(p.workDays > 0) { "İş günləri müsbət olmalıdır" }

        val days = BigDecimal(p.workDays)
        // Ümumi aylıq iş saatı = İş saatı × İş günləri
        val totalHours = p.dailyHours.multiply(days)
        // Saatlıq maaş = Aylıq maaş / Ümumi iş saatı
        val hourly = p.monthlySalary.divide(totalHours, RATE_SCALE, RoundingMode.HALF_UP)
        val minute = p.monthlySalary.divide(totalHours.multiply(SIXTY), RATE_SCALE, RoundingMode.HALF_UP)

        val totalLateMinutes = p.calendar?.totalLateMinutes ?: (p.dailyLateMinutes * p.workDays)
        val workedDays = p.calendar?.workedDays ?: p.workDays

        // Gecikmə tutulması = Saatlıq maaş × Gecikmə saatı
        //                   = Aylıq maaş × Gecikmə dəqiqəsi / (Ümumi iş saatı × 60)  (tək bölmə)
        val lateDeduction = money(
            p.monthlySalary.multiply(BigDecimal(totalLateMinutes))
                .divide(totalHours.multiply(SIXTY), MathContext.DECIMAL128)
        )

        // İşlənməyən günlər (yalnız təqvim rejimində): Aylıq maaş × buraxılmış gün / iş günləri
        val missed = if (p.calendar != null) (p.workDays - workedDays).coerceAtLeast(0) else 0
        val absenceDeduction = money(
            p.monthlySalary.multiply(BigDecimal(missed)).divide(days, MathContext.DECIMAL128)
        )

        // Əlavə iş ödənişi = Əlavə saat × saat ödənişi (boşdursa, adi saatlıq maaş)
        val overtimePay = money(
            if (p.overtimeRate != null) {
                p.overtimeHours.multiply(p.overtimeRate)
            } else {
                p.overtimeHours.multiply(p.monthlySalary).divide(totalHours, MathContext.DECIMAL128)
            }
        )

        val salary = money(p.monthlySalary)
        val bonus = money(p.bonus)
        val other = money(p.otherDeductions)

        // Yekun maaş = Aylıq maaş − Gecikmə tutulması + Əlavə iş ödənişi + Bonus − Digər tutulmalar
        val final = salary
            .subtract(lateDeduction)
            .subtract(absenceDeduction)
            .add(overtimePay)
            .add(bonus)
            .subtract(other)

        return SalaryResult(
            totalWorkHours = totalHours.stripTrailingZerosSafe(),
            workedDays = workedDays,
            missedDays = missed,
            hourlyRate = hourly,
            minuteRate = minute,
            totalLateMinutes = totalLateMinutes,
            monthlySalary = salary,
            lateDeduction = lateDeduction,
            absenceDeduction = absenceDeduction,
            overtimePay = overtimePay,
            bonus = bonus,
            otherDeductions = other,
            finalSalary = final,
        )
    }

    private fun BigDecimal.stripTrailingZerosSafe(): BigDecimal {
        val s = stripTrailingZeros()
        return if (s.scale() < 0) s.setScale(0) else s
    }
}
