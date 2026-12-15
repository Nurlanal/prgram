package az.menimbudcem.app.ui.components

import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.Dates
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneOffset

/** DatePicker UTC gün başlanğıcı ilə işləyir; LocalDate ilə çevirmə. */
private fun LocalDate.toPickerMillis() = atStartOfDay(ZoneOffset.UTC).toInstant().toEpochMilli()
private fun Long.fromPickerMillis(): LocalDate = Instant.ofEpochMilli(this).atZone(ZoneOffset.UTC).toLocalDate()

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DatePickerDialogAz(initial: LocalDate, onDismiss: () -> Unit, allowFuture: Boolean = true, onPick: (LocalDate) -> Unit) {
    val today = LocalDate.now(Dates.zone)
    val state = rememberDatePickerState(
        initialSelectedDateMillis = initial.toPickerMillis(),
        selectableDates = object : SelectableDates {
            override fun isSelectableDate(utcTimeMillis: Long) = allowFuture || !utcTimeMillis.fromPickerMillis().isAfter(today)
        },
    )
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = { state.selectedDateMillis?.let { onPick(it.fromPickerMillis()) }; onDismiss() }) { Text("Seç") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    ) {
        DatePicker(state = state, title = { Text("Tarixi seçin", Modifier.padding(start = 24.dp, top = 16.dp)) }, showModeToggle = false)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TimePickerDialogAz(initial: LocalTime, onDismiss: () -> Unit, onPick: (LocalTime) -> Unit) {
    val state = rememberTimePickerState(initialHour = initial.hour, initialMinute = initial.minute, is24Hour = true)
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Saatı seçin") },
        text = { TimePicker(state = state) },
        confirmButton = { TextButton(onClick = { onPick(LocalTime.of(state.hour, state.minute)); onDismiss() }) { Text("Seç") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

/** Tarix və saat seçimi sətri. */
@Composable
fun DateTimeRow(value: LocalDateTime, onChange: (LocalDateTime) -> Unit, showTime: Boolean = true) {
    var showDate by remember { mutableStateOf(false) }
    var showTimeDlg by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        OutlinedButton(onClick = { showDate = true }, modifier = Modifier.weight(1f).height(52.dp), shape = MaterialTheme.shapes.medium) {
            Icon(Icons.Rounded.CalendarMonth, null, Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text(Dates.formatDate(value.toLocalDate()), maxLines = 1)
        }
        if (showTime) {
            OutlinedButton(onClick = { showTimeDlg = true }, modifier = Modifier.height(52.dp), shape = MaterialTheme.shapes.medium) {
                Icon(Icons.Rounded.Schedule, null, Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("%02d:%02d".format(value.hour, value.minute))
            }
        }
    }
    if (showDate) DatePickerDialogAz(value.toLocalDate(), { showDate = false }) { onChange(LocalDateTime.of(it, value.toLocalTime())) }
    if (showTimeDlg) TimePickerDialogAz(value.toLocalTime(), { showTimeDlg = false }) { onChange(LocalDateTime.of(value.toLocalDate(), it)) }
}
