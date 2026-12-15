package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.PieChart
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Stats
import az.menimbudcem.app.ui.components.*
import az.menimbudcem.app.ui.theme.Fin
import java.time.LocalDate
import java.time.YearMonth

private enum class Period(val label: String) { DAY("Günlük"), WEEK("Həftəlik"), MONTH("Aylıq") }

@Composable
fun StatsScreen(ledger: Ledger) {
    val today = LocalDate.now(Dates.zone)
    var period by rememberSaveable { mutableStateOf(Period.DAY) }
    var month by rememberSaveable { mutableStateOf(YearMonth.from(today)) }

    val bars = remember(ledger, period) {
        when (period) {
            Period.DAY -> Stats.dailyExpenses(ledger, today, 7)
            Period.WEEK -> Stats.weeklyExpenses(ledger, today, 8)
            Period.MONTH -> Stats.monthlyExpenses(ledger, today, 6)
        }
    }
    val range = remember(month) { Dates.monthRange(month) }
    val slices = remember(ledger, month) { Stats.categoryBreakdown(ledger, range.first, range.last + 1) }
    val compare = remember(ledger) { Stats.incomeVsExpense(ledger, today, 6) }
    val days30 = remember(ledger) { Stats.dailyExpenses(ledger, today, 30) }
    val avgDaily = days30.sumOf { it.value } / 30

    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            AppCard {
                Text("Xərclər", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(10.dp))
                SegmentedChoice(Period.entries.map { it to it.label }, period, { period = it })
                Spacer(Modifier.height(14.dp))
                val subtitle = when (period) {
                    Period.DAY -> "Son 7 gün"
                    Period.WEEK -> "Son 8 həftə"
                    Period.MONTH -> "Son 6 ay"
                }
                Row {
                    Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.weight(1f))
                    Text("Cəmi: " + Money.format(bars.sumOf { it.value }), style = MaterialTheme.typography.labelLarge, color = Fin.colors.expense)
                }
                Spacer(Modifier.height(10.dp))
                BarChart(bars, Fin.colors.expense)
                Spacer(Modifier.height(10.dp))
                Text("Son 30 gündə orta günlük xərc: ${Money.format(avgDaily)}", style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        item {
            AppCard {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Kateqoriyalar üzrə", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    IconButton(onClick = { month = month.minusMonths(1) }) { Icon(Icons.AutoMirrored.Rounded.KeyboardArrowLeft, "Əvvəlki ay") }
                    Text(Dates.monthName(month), style = MaterialTheme.typography.labelLarge)
                    IconButton(onClick = { month = month.plusMonths(1) }, enabled = month < YearMonth.from(today)) {
                        Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, "Növbəti ay")
                    }
                }
                if (slices.isEmpty()) {
                    EmptyState(Icons.Rounded.PieChart, "Bu ay xərc yoxdur", "Xərc əlavə etdikcə bölgü burada görünəcək.")
                } else {
                    val total = slices.sumOf { it.amount }
                    val colorFor: @Composable (Long?) -> Color = { id ->
                        id?.let { ledger.categoryById[it] }?.let { Color(it.color) } ?: MaterialTheme.colorScheme.outline
                    }
                    val pairs = slices.map { it.share to colorFor(it.categoryId) }
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) {
                        DonutChart(pairs, Money.format(total), "Cəmi xərc")
                    }
                    Spacer(Modifier.height(16.dp))
                    slices.forEach { s ->
                        val c = s.categoryId?.let { ledger.categoryById[it] }
                        Column(Modifier.padding(vertical = 5.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                CategoryBadge(c, size = 30.dp)
                                Spacer(Modifier.width(10.dp))
                                Text(c?.name ?: "—", Modifier.weight(1f))
                                Text("${"%.1f".format(s.share * 100).replace('.', ',')}%", style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Spacer(Modifier.width(10.dp))
                                Text(Money.format(s.amount))
                            }
                            Spacer(Modifier.height(4.dp))
                            LinearProgressIndicator(
                                progress = { s.share },
                                modifier = Modifier.fillMaxWidth().padding(start = 40.dp).height(6.dp),
                                color = colorFor(s.categoryId),
                                trackColor = MaterialTheme.colorScheme.surfaceContainerHighest,
                                drawStopIndicator = {},
                            )
                        }
                    }
                }
            }
        }
        item {
            AppCard {
                Text("Gəlir və xərc müqayisəsi", style = MaterialTheme.typography.titleMedium)
                Text("Son 6 ay", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(14.dp))
                DualBarChart(compare, Fin.colors.income, Fin.colors.expense)
                Spacer(Modifier.height(12.dp))
                val cur = compare.last()
                val diff = cur.income - cur.expense
                KeyValue("Bu ay gəlir", Money.format(cur.income), Fin.colors.income)
                KeyValue("Bu ay xərc", Money.format(cur.expense), Fin.colors.expense)
                KeyValue("Fərq (qənaət)", Money.format(diff, signed = true), if (diff >= 0) Fin.colors.income else Fin.colors.expense, bold = true)
                if (cur.income > 0) {
                    val rate = (diff * 100 / cur.income)
                    Text("Qənaət dərəcəsi: $rate%", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}
