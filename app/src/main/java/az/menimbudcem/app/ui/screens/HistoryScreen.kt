package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.SearchOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.ui.components.*
import az.menimbudcem.app.ui.theme.Fin

private enum class HistoryFilter(val label: String) { ALL("Hamısı"), EXPENSE("Xərclər"), INCOME("Gəlirlər"), TRANSFER("Köçürmələr") }

/** Bütün əməliyyatlar tarixə görə (ən yenisi yuxarıda), günlərə qruplaşdırılmış. */
@Composable
fun HistoryScreen(ledger: Ledger, onOpenTx: (Long) -> Unit) {
    var filter by rememberSaveable { mutableStateOf(HistoryFilter.ALL) }
    var query by rememberSaveable { mutableStateOf("") }
    var walletFilter by rememberSaveable { mutableStateOf<Long?>(null) }

    val filtered = remember(ledger, filter, query, walletFilter) {
        val q = query.trim().lowercase()
        ledger.transactions.filter { t ->
            val typeOk = when (filter) {
                HistoryFilter.ALL -> true
                HistoryFilter.EXPENSE -> t.type == TxType.EXPENSE
                HistoryFilter.INCOME -> t.type == TxType.INCOME
                HistoryFilter.TRANSFER -> t.type == TxType.TRANSFER
            }
            val walletOk = walletFilter == null || t.walletId == walletFilter || t.toWalletId == walletFilter
            val queryOk = q.isEmpty() || t.title.lowercase().contains(q) || t.note.lowercase().contains(q) ||
                (t.categoryId?.let { ledger.categoryById[it]?.name?.lowercase()?.contains(q) } == true) ||
                Money.format(t.amount).contains(q)
            typeOk && walletOk && queryOk
        }
    }
    val grouped = remember(filtered) { filtered.groupBy { Dates.toLocalDate(it.dateTime) } }

    Column(Modifier.fillMaxSize()) {
        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Axtarış: ad, qeyd, kateqoriya") },
            leadingIcon = { Icon(Icons.Rounded.Search, null) },
            trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { query = "" }) { Icon(Icons.Rounded.Close, "Təmizlə") } },
            singleLine = true,
            shape = MaterialTheme.shapes.extraLarge,
            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 4.dp),
        )
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(HistoryFilter.entries) { f ->
                FilterChip(selected = filter == f, onClick = { filter = f }, label = { Text(f.label) })
            }
            if (ledger.wallets.size > 1) items(ledger.wallets, key = { "w${it.id}" }) { w ->
                FilterChip(
                    selected = walletFilter == w.id,
                    onClick = { walletFilter = if (walletFilter == w.id) null else w.id },
                    label = { Text(w.name) },
                    leadingIcon = { Icon(walletIcon(w.type), null, Modifier.size(16.dp)) },
                )
            }
        }
        if (filtered.isEmpty()) {
            EmptyState(Icons.Rounded.SearchOff, "Əməliyyat tapılmadı",
                if (ledger.transactions.isEmpty()) "Hələ heç bir əməliyyat əlavə edilməyib." else "Filtri və ya axtarışı dəyişin.")
        } else {
            LazyColumn(
                Modifier.fillMaxSize().testTag("history_list"),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 120.dp),
            ) {
                grouped.forEach { (date, list) ->
                    item(key = "h$date") {
                        val inc = list.filter { it.type == TxType.INCOME }.sumOf { it.amount }
                        val exp = list.filter { it.type == TxType.EXPENSE }.sumOf { it.amount }
                        Row(Modifier.fillMaxWidth().padding(top = 14.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                            Text(Dates.relativeDayLabel(date), style = MaterialTheme.typography.labelLarge, modifier = Modifier.weight(1f),
                                color = MaterialTheme.colorScheme.onSurfaceVariant)
                            if (inc > 0) Text("+" + Money.format(inc), style = MaterialTheme.typography.labelMedium, color = Fin.colors.income)
                            if (inc > 0 && exp > 0) Spacer(Modifier.width(8.dp))
                            if (exp > 0) Text("−" + Money.format(exp), style = MaterialTheme.typography.labelMedium, color = Fin.colors.expense)
                        }
                        HorizontalDivider(color = MaterialTheme.colorScheme.outlineVariant)
                    }
                    items(list, key = { it.id }) { t -> TransactionRow(t, ledger) { onOpenTx(t.id) } }
                }
            }
        }
    }
}
