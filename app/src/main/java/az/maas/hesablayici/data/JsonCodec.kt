package az.maas.hesablayici.data

import az.maas.hesablayici.domain.AppData
import az.maas.hesablayici.domain.DayEntry
import az.maas.hesablayici.domain.MonthRecord
import az.maas.hesablayici.domain.SalaryInputs
import az.maas.hesablayici.domain.ThemeMode
import org.json.JSONArray
import org.json.JSONObject

/** AppData <-> JSON. Ehtiyat nüsxəsi də eyni formatdan istifadə edir. */
object JsonCodec {

    const val FORMAT = "maas-hesablayici"
    const val VERSION = 1

    fun encode(data: AppData): String {
        val root = JSONObject()
        root.put("format", FORMAT)
        root.put("version", VERSION)
        root.put("themeMode", data.themeMode.name)
        val records = JSONArray()
        data.records.values.sortedBy { it.key }.forEach { records.put(encodeRecord(it)) }
        root.put("records", records)
        return root.toString(2)
    }

    private fun encodeRecord(r: MonthRecord): JSONObject {
        val o = JSONObject()
        o.put("year", r.year)
        o.put("month", r.month)
        o.put("useCalendar", r.useCalendar)
        o.put("updatedAt", r.updatedAt)
        val i = JSONObject()
        i.put("monthlySalary", r.inputs.monthlySalary)
        i.put("dailyHours", r.inputs.dailyHours)
        i.put("workDays", r.inputs.workDays)
        i.put("dailyLateMinutes", r.inputs.dailyLateMinutes)
        i.put("overtimeHours", r.inputs.overtimeHours)
        i.put("overtimeRate", r.inputs.overtimeRate)
        i.put("otherDeductions", r.inputs.otherDeductions)
        i.put("bonus", r.inputs.bonus)
        o.put("inputs", i)
        val days = JSONArray()
        r.days.toSortedMap().forEach { (day, e) ->
            days.put(JSONObject().put("day", day).put("worked", e.worked).put("late", e.lateMinutes))
        }
        o.put("days", days)
        return o
    }

    /** @throws IllegalArgumentException fayl bu tətbiqə aid deyilsə və ya pozulubsa. */
    fun decode(json: String): AppData {
        val root = try {
            JSONObject(json)
        } catch (e: Exception) {
            throw IllegalArgumentException("Fayl oxuna bilmədi", e)
        }
        if (root.optString("format") != FORMAT) {
            throw IllegalArgumentException("Bu fayl Maaş Hesablayıcı ehtiyat nüsxəsi deyil")
        }
        val theme = runCatching { ThemeMode.valueOf(root.optString("themeMode", "SYSTEM")) }
            .getOrDefault(ThemeMode.SYSTEM)
        val arr = root.optJSONArray("records") ?: JSONArray()
        val records = LinkedHashMap<String, MonthRecord>()
        for (idx in 0 until arr.length()) {
            val o = arr.getJSONObject(idx)
            val year = o.getInt("year")
            val month = o.getInt("month")
            require(year in 1900..9999 && month in 1..12) { "Səhv tarix: $year-$month" }
            val i = o.optJSONObject("inputs") ?: JSONObject()
            val inputs = SalaryInputs(
                monthlySalary = i.optString("monthlySalary"),
                dailyHours = i.optString("dailyHours"),
                workDays = i.optString("workDays"),
                dailyLateMinutes = i.optString("dailyLateMinutes"),
                overtimeHours = i.optString("overtimeHours"),
                overtimeRate = i.optString("overtimeRate"),
                otherDeductions = i.optString("otherDeductions"),
                bonus = i.optString("bonus"),
            )
            val daysArr = o.optJSONArray("days") ?: JSONArray()
            val days = HashMap<Int, DayEntry>()
            for (d in 0 until daysArr.length()) {
                val dj = daysArr.getJSONObject(d)
                val day = dj.getInt("day")
                if (day in 1..31) {
                    days[day] = DayEntry(
                        worked = dj.optBoolean("worked", true),
                        lateMinutes = dj.optInt("late", 0).coerceAtLeast(0),
                    )
                }
            }
            val rec = MonthRecord(
                year = year,
                month = month,
                inputs = inputs,
                useCalendar = o.optBoolean("useCalendar", false),
                days = days,
                updatedAt = o.optLong("updatedAt", 0L),
            )
            records[rec.key] = rec
        }
        return AppData(records = records, themeMode = theme)
    }
}
