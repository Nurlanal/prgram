package az.menimbudcem.app.domain

import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.TemporalAdjusters

/** Tarix köməkçiləri. Bütün hesablamalar cihazın saat qurşağında aparılır. */
object Dates {
    val zone: ZoneId get() = ZoneId.systemDefault()

    private val months = listOf(
        "yanvar", "fevral", "mart", "aprel", "may", "iyun",
        "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"
    )
    private val monthsShort = listOf("Yan", "Fev", "Mar", "Apr", "May", "İyn", "İyl", "Avq", "Sen", "Okt", "Noy", "Dek")
    private val weekdays = listOf("Bazar ertəsi", "Çərşənbə axşamı", "Çərşənbə", "Cümə axşamı", "Cümə", "Şənbə", "Bazar")
    private val weekdaysShort = listOf("B.e", "Ç.a", "Ç", "C.a", "C", "Ş", "B")
    private val timeFmt = DateTimeFormatter.ofPattern("HH:mm")
    private val csvDate = DateTimeFormatter.ofPattern("dd.MM.yyyy")

    fun startOfDay(date: LocalDate, zone: ZoneId = this.zone): Long =
        date.atStartOfDay(zone).toInstant().toEpochMilli()

    fun endOfDayExclusive(date: LocalDate, zone: ZoneId = this.zone): Long =
        startOfDay(date.plusDays(1), zone)

    fun toLocalDate(millis: Long, zone: ZoneId = this.zone): LocalDate =
        Instant.ofEpochMilli(millis).atZone(zone).toLocalDate()

    fun toLocalDateTime(millis: Long, zone: ZoneId = this.zone): LocalDateTime =
        Instant.ofEpochMilli(millis).atZone(zone).toLocalDateTime()

    fun toMillis(dt: LocalDateTime, zone: ZoneId = this.zone): Long =
        dt.atZone(zone).toInstant().toEpochMilli()

    fun weekStart(date: LocalDate): LocalDate = date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))

    fun monthRange(ym: YearMonth, zone: ZoneId = this.zone): LongRange =
        startOfDay(ym.atDay(1), zone) until startOfDay(ym.plusMonths(1).atDay(1), zone)

    /** "15 dekabr 2026" */
    fun formatDate(date: LocalDate): String = "${date.dayOfMonth} ${months[date.monthValue - 1]} ${date.year}"

    /** "15 dekabr" */
    fun formatDayMonth(date: LocalDate): String = "${date.dayOfMonth} ${months[date.monthValue - 1]}"

    fun formatDateTime(millis: Long): String {
        val dt = toLocalDateTime(millis)
        return "${formatDate(dt.toLocalDate())}, ${dt.format(timeFmt)}"
    }

    fun formatTime(millis: Long): String = toLocalDateTime(millis).format(timeFmt)

    fun formatCsvDate(millis: Long): String = toLocalDateTime(millis).format(csvDate)

    fun weekday(date: LocalDate): String = weekdays[date.dayOfWeek.value - 1]
    fun weekdayShort(date: LocalDate): String = weekdaysShort[date.dayOfWeek.value - 1]

    fun monthName(ym: YearMonth): String = months[ym.monthValue - 1].replaceFirstChar { it.uppercase() } + " " + ym.year
    fun monthShort(ym: YearMonth): String = monthsShort[ym.monthValue - 1]

    /** Tarixçədə qrup başlığı: "Bu gün", "Dünən" və ya tam tarix. */
    fun relativeDayLabel(date: LocalDate, today: LocalDate = LocalDate.now(zone)): String = when (date) {
        today -> "Bu gün"
        today.minusDays(1) -> "Dünən"
        else -> "${formatDate(date)}, ${weekday(date).lowercase()}"
    }
}
