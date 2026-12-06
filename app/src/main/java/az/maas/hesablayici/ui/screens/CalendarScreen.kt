package az.maas.hesablayici.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SuggestionChip
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.maas.hesablayici.domain.DayEntry
import az.maas.hesablayici.domain.Formatters
import az.maas.hesablayici.ui.AppViewModel
import az.maas.hesablayici.ui.UiState
import az.maas.hesablayici.ui.components.MonthSelector
import az.maas.hesablayici.ui.components.NumberField
import az.maas.hesablayici.ui.components.SectionCard
import az.maas.hesablayici.ui.theme.LocalExtraColors
import java.time.LocalDate

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun CalendarScreen(state: UiState, vm: AppViewModel) {
    val record = state.current
    val days = record.fullDays()
    val worked = days.values.count { it.worked }
    val off = days.size - worked
    val totalLate = days.values.filter { it.worked }.sumOf { it.lateMinutes }
    val ym = record.yearMonth
    val firstOffset = ym.atDay(1).dayOfWeek.value - 1 // Bazar ertəsi = 0
    val today = LocalDate.now()
    val extra = LocalExtraColors.current

    var editingDay by remember { mutableStateOf<Int?>(null) }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        MonthSelector(
            year = state.selectedYear,
            month = state.selectedMonth,
            onPrev = { vm.shiftMonth(-1) },
            onNext = { vm.shiftMonth(1) },
            onPick = { y, m -> vm.selectMonth(y, m) },
        )

        SectionCard(title = "Təqvim rejimi") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Hesablamada təqvimdən istifadə et", style = MaterialTheme.typography.bodyLarge)
                    Text(
                        "Aktiv olduqda yalnız işlənmiş günlər və onların gecikmələri hesablanır.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Spacer(Modifier.width(12.dp))
                Switch(checked = record.useCalendar, onCheckedChange = { vm.setUseCalendar(it) })
            }
        }

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            StatTile("İşlənib", "$worked gün", Modifier.weight(1f))
            StatTile("İstirahət", "$off gün", Modifier.weight(1f))
            StatTile("Gecikmə", Formatters.duration(totalLate), Modifier.weight(1f))
        }

        SectionCard(title = Formatters.monthYear(record.year, record.month)) {
            Row(Modifier.fillMaxWidth()) {
                Formatters.WEEKDAYS_SHORT.forEach { wd ->
                    Text(
                        wd,
                        modifier = Modifier.weight(1f),
                        textAlign = TextAlign.Center,
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Spacer(Modifier.height(8.dp))
            val cells = firstOffset + record.daysInMonth
            val rows = (cells + 6) / 7
            for (r in 0 until rows) {
                Row(Modifier.fillMaxWidth()) {
                    for (c in 0 until 7) {
                        val day = r * 7 + c - firstOffset + 1
                        Box(
                            Modifier
                                .weight(1f)
                                .aspectRatio(0.82f)
                                .padding(3.dp),
                        ) {
                            if (day in 1..record.daysInMonth) {
                                val e = days.getValue(day)
                                val isToday = today.year == record.year &&
                                    today.monthValue == record.month && today.dayOfMonth == day
                                DayCell(
                                    day = day,
                                    entry = e,
                                    isToday = isToday,
                                    onClick = { editingDay = day },
                                    workedColor = extra.workedDay,
                                    offColor = extra.offDay,
                                    lateColor = extra.negative,
                                )
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(8.dp))
            Text(
                "Günə toxunaraq işlənib/işlənməyib və gecikmə dəqiqəsini qeyd edin.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        SectionCard(title = "Sürətli əməliyyatlar") {
            FlowRow(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                SuggestionChip(onClick = { vm.markAllWorked() }, label = { Text("Hamısı iş günü") })
                SuggestionChip(onClick = { vm.markSundaysOff() }, label = { Text("Bazar günləri istirahət") })
                SuggestionChip(onClick = { vm.markWeekendsOff() }, label = { Text("Şənbə-bazar istirahət") })
                SuggestionChip(
                    onClick = { vm.applyDailyLateToCalendar() },
                    label = { Text("Gündəlik gecikməni tətbiq et") },
                )
                SuggestionChip(onClick = { vm.clearCalendarLates() }, label = { Text("Gecikmələri sıfırla") })
                FilterChip(
                    selected = record.inputs.workDays.trim() == worked.toString(),
                    onClick = { vm.syncWorkDaysFromCalendar() },
                    label = { Text("İş günləri = $worked") },
                )
            }
            Spacer(Modifier.height(4.dp))
            Text(
                "Plan iş günləri: ${record.inputs.workDays.ifBlank { "—" }}. Plan sayından az işlənmiş günlər " +
                    "maaşdan proporsional çıxılır.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }

    val d = editingDay
    if (d != null) {
        DayEditDialog(
            title = "$d ${Formatters.monthName(record.month)} ${record.year}",
            entry = days.getValue(d),
            onDismiss = { editingDay = null },
            onSave = { entry ->
                vm.setDay(d, entry)
                editingDay = null
            },
        )
    }
}

@Composable
private fun DayCell(
    day: Int,
    entry: DayEntry,
    isToday: Boolean,
    onClick: () -> Unit,
    workedColor: androidx.compose.ui.graphics.Color,
    offColor: androidx.compose.ui.graphics.Color,
    lateColor: androidx.compose.ui.graphics.Color,
) {
    val shape = RoundedCornerShape(12.dp)
    Column(
        Modifier
            .fillMaxSize()
            .clip(shape)
            .background(if (entry.worked) workedColor else offColor)
            .then(
                if (isToday) Modifier.border(2.dp, MaterialTheme.colorScheme.primary, shape) else Modifier
            )
            .clickable(onClick = onClick)
            .padding(2.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            day.toString(),
            style = MaterialTheme.typography.titleMedium,
            fontWeight = FontWeight.Bold,
            color = if (entry.worked) MaterialTheme.colorScheme.onSurface
            else MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f),
        )
        when {
            !entry.worked -> Text("—", fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            entry.lateMinutes > 0 -> Text(
                "${entry.lateMinutes}′",
                fontSize = 11.sp,
                fontWeight = FontWeight.SemiBold,
                color = lateColor,
                maxLines = 1,
            )
            else -> Spacer(Modifier.height(14.dp))
        }
    }
}

@Composable
private fun StatTile(label: String, value: String, modifier: Modifier = Modifier) {
    Column(
        modifier
            .clip(RoundedCornerShape(18.dp))
            .background(MaterialTheme.colorScheme.surfaceContainerHigh)
            .padding(horizontal = 12.dp, vertical = 12.dp),
    ) {
        Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(2.dp))
        Text(value, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold, maxLines = 2)
    }
}

@Composable
private fun DayEditDialog(
    title: String,
    entry: DayEntry,
    onDismiss: () -> Unit,
    onSave: (DayEntry) -> Unit,
) {
    var worked by remember { mutableStateOf(entry.worked) }
    var late by remember { mutableStateOf(if (entry.lateMinutes > 0) entry.lateMinutes.toString() else "") }
    val lateValue = late.trim().toIntOrNull()
    val lateError = if (late.isNotBlank() && (lateValue == null || lateValue < 0 || lateValue > 1440)) {
        "0 ilə 1440 arasında tam ədəd"
    } else null

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("İşlənib", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                    Switch(checked = worked, onCheckedChange = { worked = it })
                }
                if (worked) {
                    NumberField(
                        label = "Gecikmə",
                        value = late,
                        onValueChange = { late = it },
                        suffix = "dəq",
                        placeholder = "0",
                        integer = true,
                        error = lateError,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        listOf(0, 5, 10, 15, 30).forEach { m ->
                            Box(
                                Modifier
                                    .size(width = 44.dp, height = 32.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(MaterialTheme.colorScheme.surfaceContainerHighest)
                                    .clickable { late = if (m == 0) "" else m.toString() },
                                contentAlignment = Alignment.Center,
                            ) { Text("$m", style = MaterialTheme.typography.labelLarge) }
                        }
                    }
                } else {
                    Text(
                        "Bu gün hesablamaya daxil edilməyəcək.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        },
        confirmButton = {
            TextButton(
                enabled = !worked || lateError == null,
                onClick = { onSave(DayEntry(worked = worked, lateMinutes = if (worked) (lateValue ?: 0) else 0)) },
            ) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}
