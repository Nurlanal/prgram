package az.maas.hesablayici.data

import az.maas.hesablayici.domain.AppData
import az.maas.hesablayici.domain.DayEntry
import az.maas.hesablayici.domain.MonthRecord
import az.maas.hesablayici.domain.SalaryInputs
import az.maas.hesablayici.domain.ThemeMode
import org.junit.Assert.assertEquals
import org.junit.Test

class JsonCodecTest {

    @Test
    fun `round trip`() {
        val rec = MonthRecord(
            year = 2026, month = 2,
            inputs = SalaryInputs("350", "9", "28", "15", "2", "", "10", "50"),
            useCalendar = true,
            days = mapOf(1 to DayEntry(false, 0), 5 to DayEntry(true, 12)),
            updatedAt = 123L,
        )
        val data = AppData(records = mapOf(rec.key to rec), themeMode = ThemeMode.DARK)
        val decoded = JsonCodec.decode(JsonCodec.encode(data))
        assertEquals(data, decoded)
    }

    @Test(expected = IllegalArgumentException::class)
    fun `foreign file rejected`() {
        JsonCodec.decode("{\"hello\": 1}")
    }

    @Test(expected = IllegalArgumentException::class)
    fun `garbage rejected`() {
        JsonCodec.decode("not json")
    }
}
