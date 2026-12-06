package az.maas.hesablayici.domain

/** Paylaşma (mətn və PDF) üçün hesabat sətirləri. */
object ReportBuilder {

    data class Line(val label: String, val value: String, val emphasis: Boolean = false)

    data class Report(
        val title: String,
        val subtitle: String,
        val parameters: List<Line>,
        val results: List<Line>,
        val finalLabel: String,
        val finalValue: String,
    )

    fun build(record: MonthRecord, result: SalaryResult): Report {
        val i = record.inputs
        val params = buildList {
            add(Line("Aylıq maaş", Formatters.azn(result.monthlySalary)))
            add(Line("Gündəlik iş saatı", "${i.dailyHours.trim().replace(',', '.')} saat"))
            add(Line("Aylıq iş günləri", "${i.workDays.trim()} gün"))
            if (record.useCalendar) {
                add(Line("İşlənmiş günlər (təqvim)", "${result.workedDays} gün"))
            } else {
                add(Line("Gündəlik gecikmə", "${i.dailyLateMinutes.ifBlank { "0" }.trim()} dəqiqə"))
            }
            if (i.overtimeHours.isNotBlank()) add(Line("Əlavə iş saatları", "${i.overtimeHours.trim().replace(',', '.')} saat"))
        }
        val results = buildList {
            add(Line("Ümumi iş saatı", "${Formatters.number(result.totalWorkHours)} saat"))
            add(Line("Saatlıq maaş", Formatters.azn(result.hourlyRate)))
            add(Line("Dəqiqəlik maaş", Formatters.azn(result.minuteRate, 4)))
            add(Line("Ümumi gecikmə", Formatters.duration(result.totalLateMinutes)))
            add(Line("Gecikmə tutulması", "-" + Formatters.azn(result.lateDeduction)))
            if (record.useCalendar && result.missedDays > 0) {
                add(Line("İşlənməyən günlər (${result.missedDays})", "-" + Formatters.azn(result.absenceDeduction)))
            }
            add(Line("Əlavə iş ödənişi", "+" + Formatters.azn(result.overtimePay)))
            add(Line("Bonus", "+" + Formatters.azn(result.bonus)))
            add(Line("Digər tutulmalar", "-" + Formatters.azn(result.otherDeductions)))
        }
        return Report(
            title = "Maaş Hesablayıcı",
            subtitle = Formatters.monthYear(record.year, record.month),
            parameters = params,
            results = results,
            finalLabel = "Alınacaq maaş",
            finalValue = Formatters.azn(result.finalSalary),
        )
    }

    fun toText(report: Report): String = buildString {
        appendLine("${report.title} — ${report.subtitle}")
        appendLine()
        report.parameters.forEach { appendLine("${it.label}: ${it.value}") }
        appendLine()
        appendLine("Nəticə:")
        report.results.forEach { appendLine("${it.label}: ${it.value}") }
        appendLine()
        append("${report.finalLabel}: ${report.finalValue}")
    }
}
