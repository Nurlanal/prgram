package az.maas.hesablayici.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import az.maas.hesablayici.data.JsonCodec
import az.maas.hesablayici.data.Repository
import az.maas.hesablayici.domain.AppData
import az.maas.hesablayici.domain.DayEntry
import az.maas.hesablayici.domain.MonthRecord
import az.maas.hesablayici.domain.SalaryInputs
import az.maas.hesablayici.domain.ThemeMode
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.DayOfWeek
import java.time.YearMonth

data class UiState(
    val data: AppData = AppData(),
    val selectedYear: Int,
    val selectedMonth: Int,
) {
    val selectedKey: String get() = MonthRecord.keyOf(selectedYear, selectedMonth)

    /** Seçilmiş ayın qeydi; hələ yoxdursa, son aydan parametrləri götürən qaralama. */
    val current: MonthRecord
        get() = data.records[selectedKey] ?: draftFor(selectedYear, selectedMonth)

    val isSaved: Boolean get() = data.records.containsKey(selectedKey)

    private fun draftFor(year: Int, month: Int): MonthRecord {
        val template = data.records.values.maxByOrNull { it.updatedAt }
        val inputs = template?.inputs ?: SalaryInputs()
        return MonthRecord(
            year = year,
            month = month,
            inputs = inputs.copy(overtimeHours = "", bonus = "", otherDeductions = ""),
            useCalendar = template?.useCalendar ?: false,
        )
    }
}

class AppViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = Repository(app)

    private val _state: MutableStateFlow<UiState>
    val state: StateFlow<UiState>

    private var saveJob: Job? = null

    init {
        val now = YearMonth.now()
        val data = repo.load()
        _state = MutableStateFlow(UiState(data = data, selectedYear = now.year, selectedMonth = now.monthValue))
        state = _state.asStateFlow()
    }

    // ---------- Ay seçimi ----------

    fun selectMonth(year: Int, month: Int) {
        _state.update { it.copy(selectedYear = year, selectedMonth = month) }
    }

    fun shiftMonth(delta: Int) {
        val s = _state.value
        val ym = YearMonth.of(s.selectedYear, s.selectedMonth).plusMonths(delta.toLong())
        selectMonth(ym.year, ym.monthValue)
    }

    // ---------- Redaktə ----------

    private fun editCurrent(transform: (MonthRecord) -> MonthRecord) {
        _state.update { s ->
            val updated = transform(s.current).copy(updatedAt = System.currentTimeMillis())
            s.copy(data = s.data.copy(records = s.data.records + (updated.key to updated)))
        }
        scheduleSave()
    }

    fun updateInputs(transform: (SalaryInputs) -> SalaryInputs) =
        editCurrent { it.copy(inputs = transform(it.inputs)) }

    fun setUseCalendar(enabled: Boolean) = editCurrent { it.copy(useCalendar = enabled) }

    fun setDay(day: Int, entry: DayEntry) = editCurrent { it.copy(days = it.days + (day to entry)) }

    fun markAllWorked() = editCurrent { r ->
        r.copy(days = (1..r.daysInMonth).associateWith { d -> DayEntry(true, r.days[d]?.lateMinutes ?: 0) })
    }

    fun markSundaysOff() = editCurrent { r ->
        val ym = r.yearMonth
        r.copy(days = r.fullDays().mapValues { (d, e) ->
            if (ym.atDay(d).dayOfWeek == DayOfWeek.SUNDAY) e.copy(worked = false) else e
        })
    }

    fun markWeekendsOff() = editCurrent { r ->
        val ym = r.yearMonth
        r.copy(days = r.fullDays().mapValues { (d, e) ->
            val dow = ym.atDay(d).dayOfWeek
            if (dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY) e.copy(worked = false) else e
        })
    }

    /** Sadə rejimdəki gündəlik gecikməni bütün işlənmiş günlərə yazır. */
    fun applyDailyLateToCalendar() = editCurrent { r ->
        val late = r.inputs.dailyLateMinutes.trim().toIntOrNull()?.coerceAtLeast(0) ?: 0
        r.copy(days = r.fullDays().mapValues { (_, e) -> if (e.worked) e.copy(lateMinutes = late) else e })
    }

    fun clearCalendarLates() = editCurrent { r ->
        r.copy(days = r.fullDays().mapValues { (_, e) -> e.copy(lateMinutes = 0) })
    }

    /** Plan iş günlərini təqvimdə işlənmiş günlərin sayına bərabər edir. */
    fun syncWorkDaysFromCalendar() = editCurrent { r ->
        val worked = r.fullDays().values.count { it.worked }
        r.copy(inputs = r.inputs.copy(workDays = worked.toString()))
    }

    fun openRecord(key: String) {
        val r = _state.value.data.records[key] ?: return
        selectMonth(r.year, r.month)
    }

    fun deleteRecord(key: String) {
        _state.update { s -> s.copy(data = s.data.copy(records = s.data.records - key)) }
        scheduleSave()
    }

    fun setTheme(mode: ThemeMode) {
        _state.update { s -> s.copy(data = s.data.copy(themeMode = mode)) }
        scheduleSave()
    }

    // ---------- Məlumatların idarəsi ----------

    fun exportJson(): String = JsonCodec.encode(_state.value.data)

    /** @return xəta mesajı və ya null (uğurlu). */
    fun importJson(json: String): String? = try {
        val imported = JsonCodec.decode(json)
        _state.update { it.copy(data = imported) }
        saveNow()
        null
    } catch (e: Exception) {
        e.message ?: "Fayl oxuna bilmədi"
    }

    fun deleteAll() {
        val theme = _state.value.data.themeMode
        _state.update { it.copy(data = AppData(themeMode = theme)) }
        saveJob?.cancel()
        viewModelScope.launch(Dispatchers.IO) {
            repo.deleteAll()
            repo.save(AppData(themeMode = theme))
        }
    }

    // ---------- Yadda saxlama ----------

    private fun scheduleSave() {
        saveJob?.cancel()
        saveJob = viewModelScope.launch {
            delay(300)
            val snapshot = _state.value.data
            withContext(Dispatchers.IO) { repo.save(snapshot) }
        }
    }

    /** Dərhal yadda saxlayır (məs. tətbiq arxa plana keçəndə). */
    fun saveNow() {
        saveJob?.cancel()
        val snapshot = _state.value.data
        runCatching { repo.save(snapshot) }
    }

    override fun onCleared() {
        saveNow()
        super.onCleared()
    }
}
