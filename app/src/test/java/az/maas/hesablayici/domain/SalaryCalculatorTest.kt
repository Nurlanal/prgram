package az.maas.hesablayici.domain

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.math.BigDecimal

class SalaryCalculatorTest {

    private fun bd(s: String) = BigDecimal(s)

    private fun calc(inputs: SalaryInputs): SalaryResult {
        val v = InputValidator.validate(inputs)
        assertTrue("Validation failed: $v", v is Validation.Ok)
        return SalaryCalculator.calculate((v as Validation.Ok).params)
    }

    @Test
    fun `spec example 350 AZN`() {
        val r = calc(SalaryInputs(monthlySalary = "350", dailyHours = "9", workDays = "30", dailyLateMinutes = "15"))
        assertEquals("270", Formatters.number(r.totalWorkHours))
        assertEquals(450, r.totalLateMinutes)
        assertEquals("7 saat 30 dəqiqə", Formatters.duration(r.totalLateMinutes))
        assertEquals("1.30", Formatters.amount(r.hourlyRate))
        assertEquals(bd("9.72"), r.lateDeduction)
        assertEquals(bd("340.28"), r.finalSalary)
        assertEquals("340.28 AZN", Formatters.azn(r.finalSalary))
        assertEquals("0.0216", Formatters.amount(r.minuteRate, 4))
    }

    @Test
    fun `full formula with overtime bonus and deductions`() {
        val r = calc(
            SalaryInputs(
                monthlySalary = "1200", dailyHours = "8", workDays = "22", dailyLateMinutes = "10",
                overtimeHours = "5", overtimeRate = "10", otherDeductions = "25.50", bonus = "100",
            )
        )
        // 1200 * 220 / (176*60) = 25.0
        assertEquals(bd("25.00"), r.lateDeduction)
        assertEquals(bd("50.00"), r.overtimePay)
        // 1200 - 25 + 50 + 100 - 25.50
        assertEquals(bd("1299.50"), r.finalSalary)
    }

    @Test
    fun `overtime rate defaults to hourly salary`() {
        val r = calc(SalaryInputs(monthlySalary = "350", dailyHours = "9", workDays = "30", overtimeHours = "3"))
        // 3 * 350 / 270 = 3.888.. -> 3.89
        assertEquals(bd("3.89"), r.overtimePay)
        assertEquals(bd("353.89"), r.finalSalary)
    }

    @Test
    fun `no rounding drift - single division per component`() {
        // 1000 / 7 / 3 (iterated) vs single division
        val r = calc(SalaryInputs(monthlySalary = "1000", dailyHours = "7", workDays = "21", dailyLateMinutes = "1"))
        // 1000 * 21 / (147 * 60) = 2.38095..
        assertEquals(bd("2.38"), r.lateDeduction)
        assertEquals(bd("997.62"), r.finalSalary)
        // Komponentlər həmişə dəqiq toplanır
        assertEquals(
            r.finalSalary,
            r.monthlySalary - r.lateDeduction - r.absenceDeduction + r.overtimePay + r.bonus - r.otherDeductions,
        )
    }

    @Test
    fun `comma decimal and spaces accepted`() {
        val r = calc(SalaryInputs(monthlySalary = "1 250,50", dailyHours = "8,5", workDays = "20"))
        assertEquals(bd("1250.50"), r.finalSalary)
        assertEquals("170", Formatters.number(r.totalWorkHours))
    }

    @Test
    fun `calendar mode counts only worked days`() {
        val days = (1..31).associateWith { DayEntry(worked = true, lateMinutes = 0) }.toMutableMap()
        days[1] = DayEntry(worked = true, lateMinutes = 30)
        days[2] = DayEntry(worked = true, lateMinutes = 60)
        days[3] = DayEntry(worked = false, lateMinutes = 500) // işlənməyib - gecikmə nəzərə alınmır
        val v = InputValidator.validate(
            SalaryInputs(monthlySalary = "620", dailyHours = "8", workDays = "31", dailyLateMinutes = "99"),
            useCalendar = true, days = days, daysInMonth = 31,
        )
        assertTrue(v is Validation.Ok)
        val r = SalaryCalculator.calculate((v as Validation.Ok).params)
        assertEquals(30, r.workedDays)
        assertEquals(1, r.missedDays)
        assertEquals(90, r.totalLateMinutes)
        // 620 * 90 / (248*60) = 3.75
        assertEquals(bd("3.75"), r.lateDeduction)
        // 620 / 31 = 20
        assertEquals(bd("20.00"), r.absenceDeduction)
        assertEquals(bd("596.25"), r.finalSalary)
    }

    @Test
    fun `days outside month are ignored`() {
        val days = (1..31).associateWith { DayEntry(true, 10) }
        val v = InputValidator.validate(
            SalaryInputs(monthlySalary = "280", dailyHours = "8", workDays = "28"),
            useCalendar = true, days = days, daysInMonth = 28,
        ) as Validation.Ok
        assertEquals(28, v.params.calendar!!.workedDays)
        assertEquals(280, v.params.calendar!!.totalLateMinutes)
    }

    @Test
    fun `validation errors`() {
        val v = InputValidator.validate(
            SalaryInputs(monthlySalary = "abc", dailyHours = "25", workDays = "32", dailyLateMinutes = "-5", bonus = "-1")
        )
        assertTrue(v is Validation.Invalid)
        val e = (v as Validation.Invalid).errors
        assertTrue(Field.MONTHLY_SALARY in e)
        assertTrue(Field.DAILY_HOURS in e)
        assertTrue(Field.WORK_DAYS in e)
        assertTrue(Field.DAILY_LATE in e)
        assertTrue(Field.BONUS in e)
    }

    @Test
    fun `empty required fields are invalid`() {
        val v = InputValidator.validate(SalaryInputs())
        assertTrue(v is Validation.Invalid)
        assertEquals(3, (v as Validation.Invalid).errors.size)
    }

    @Test
    fun `zero salary and fractional days rejected`() {
        val v = InputValidator.validate(SalaryInputs(monthlySalary = "0", dailyHours = "8", workDays = "21.5"))
        val e = (v as Validation.Invalid).errors
        assertTrue(Field.MONTHLY_SALARY in e)
        assertTrue(Field.WORK_DAYS in e)
    }

    @Test
    fun `late longer than working day rejected`() {
        val v = InputValidator.validate(SalaryInputs(monthlySalary = "500", dailyHours = "1", workDays = "20", dailyLateMinutes = "61"))
        assertTrue(Field.DAILY_LATE in (v as Validation.Invalid).errors)
    }

    @Test
    fun `parse decimal`() {
        assertEquals(bd("12.5"), InputValidator.parseDecimal("12,5"))
        assertEquals(bd("1000"), InputValidator.parseDecimal(" 1 000 "))
        assertEquals(null, InputValidator.parseDecimal("1.2.3"))
        assertEquals(null, InputValidator.parseDecimal(""))
        assertEquals(null, InputValidator.parseDecimal("1e5"))
    }

    @Test
    fun `formatters`() {
        assertEquals("1 234 567.89", Formatters.amount(bd("1234567.886")))
        assertEquals("-5.00", Formatters.amount(bd("-5")))
        assertEquals("45 dəqiqə", Formatters.duration(45))
        assertEquals("2 saat", Formatters.duration(120))
        assertEquals("Dekabr 2026", Formatters.monthYear(2026, 12))
    }

    @Test
    fun `report text`() {
        val rec = MonthRecord(2026, 12, SalaryInputs("350", "9", "30", "15"))
        val r = rec.result()!!
        val text = ReportBuilder.toText(ReportBuilder.build(rec, r))
        assertTrue(text.contains("Dekabr 2026"))
        assertTrue(text.contains("Alınacaq maaş: 340.28 AZN"))
        assertTrue(text.contains("Gecikmə tutulması: -9.72 AZN"))
    }
}
