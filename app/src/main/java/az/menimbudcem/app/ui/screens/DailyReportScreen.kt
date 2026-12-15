package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.EventBusy
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Reports
import az.menimbudcem.app.ui.components.*
import az.menimbudcem.app.ui.theme.Fin
import java.time.LocalDate

/** Günlük hesabat: seçilmiş gün üçün balans, gəlir, xərc və xərclərin bölgüsü. */
@Composable
fun DailyReportScreen(ledger: Ledger, initialDate: LocalDate, onOpenTx: (Long) -> Unit, onBack: () -> Unit) {
    var date by rememberSaveable { mutableStateOf(initialDate) }
    var pick by remember { mutableStateOf(false) }
    val today = LocalDate.now(Dates.zone)
    val report = remember(ledger, date) { Reports.daily(ledger, date) }
    val isToday = date == today

    Scaffold(topBar = { AppTopBar("Günlük hesabat", onBack) }, containerColor = MaterialTheme.colorScheme.background) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconButton(onClick = { date = date.minusDays(1) }) { Icon(Icons.AutoMirrored.Rounded.KeyboardArrowLeft, "Əvvəlki gün") }
                    OutlinedButton(onClick = { pick = true }, modifier = Modifier.weight(1f), shape = MaterialTheme.shapes.medium) {
                        Icon(Icons.Rounded.CalendarMonth, null, Modifier.size(18.dp))
                        Spacer(Modifier.width(8.dp))
                        Text(if (isToday) "Bu gün, ${Dates.formatDayMonth(date)}" else "${Dates.formatDate(date)}, ${Dates.weekday(date).lowercase()}", maxLines = 1)
                    }
                    IconButton(onClick = { date = date.plusDays(1) }, enabled = date.isBefore(today)) {
                        Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, "Növbəti gün")
                    }
                }
            }
            item {
                AppCard {
                    Text(if (isToday) "Bu gün nə qədər pulum var?" else "Günün yekunu", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(8.dp))
                    KeyValue("Günün əvvəlində", Money.format(report.openingBalance))
                    KeyValue("Gün ərzində gəlir", "+" + Money.format(report.income), Fin.colors.income)
                    KeyValue("Gün ərzində xərc", "−" + Money.format(report.expense), Fin.colors.expense)
                    if (report.debtFlow != 0L) KeyValue("Borc hərəkətləri", Money.format(report.debtFlow, signed = true), Fin.colors.transfer)
                    HorizontalDivider(Modifier.padding(vertical = 8.dp), color = MaterialTheme.colorScheme.outlineVariant)
                    KeyValue(if (isToday) "Hazırda qalan" else "Günün sonunda qalan", Money.format(report.closingBalance), bold = true)
                }
            }
            if (report.expensesByCategory.isNotEmpty()) item {
                AppCard {
                    Text("Nəyə xərcləmişəm?", style = MaterialTheme.typography.titleMedium)
                    Spacer(Modifier.height(12.dp))
                    val slices = report.expensesByCategory.map { (id, v) ->
                        val c = id?.let { ledger.categoryById[it] }
                        (v.toFloat() / report.expense) to (c?.let { androidx.compose.ui.graphics.Color(it.color) } ?: MaterialTheme.colorScheme.outline)
                    }
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                        DonutChart(slices, Money.format(report.expense), "Cəmi xərc", size = 180)
                    }
                    Spacer(Modifier.height(12.dp))
                    report.expensesByCategory.forEach { (id, v) ->
                        val c = id?.let { ledger.categoryById[it] }
                        Row(Modifier.padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                            CategoryBadge(c, size = 30.dp)
                            Spacer(Modifier.width(10.dp))
                            Text(c?.name ?: "—", Modifier.weight(1f))
                            Text("${(v * 100 / report.expense)}%", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.width(10.dp))
                            Text(Money.format(v), color = Fin.colors.expense)
                        }
                    }
                }
            }
            item { SectionTitle("Günün əməliyyatları (${report.transactions.size})") }
            if (report.transactions.isEmpty()) item {
                EmptyState(Icons.Rounded.EventBusy, "Bu gün üçün əməliyyat yoxdur", "Başqa tarix seçmək üçün yuxarıdakı oxlardan istifadə edin.")
            } else items(report.transactions, key = { it.id }) { t -> TransactionRow(t, ledger) { onOpenTx(t.id) } }
        }
    }
    if (pick) DatePickerDialogAz(date, { pick = false }, allowFuture = false) { date = it }
}
