package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.automirrored.rounded.TrendingDown
import androidx.compose.material.icons.automirrored.rounded.TrendingUp
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Handshake
import androidx.compose.material.icons.rounded.Receipt
import androidx.compose.material.icons.rounded.Remove
import androidx.compose.material.icons.rounded.Today
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.BalanceCalculator
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Reports
import az.menimbudcem.app.ui.components.*
import az.menimbudcem.app.ui.theme.Fin
import java.time.LocalDate
import java.time.LocalTime

@Composable
fun HomeScreen(
    ledger: Ledger,
    onAddExpense: () -> Unit,
    onAddIncome: () -> Unit,
    onOpenTx: (Long) -> Unit,
    onOpenDaily: () -> Unit,
    onOpenHistory: () -> Unit,
    onOpenDebts: () -> Unit,
    onOpenWallets: () -> Unit,
) {
    val today = LocalDate.now(Dates.zone)
    val summary = remember(ledger, today) { Reports.dashboard(ledger, today) }
    val daily = remember(ledger, today) { Reports.daily(ledger, today) }
    val balances = remember(ledger) { BalanceCalculator.walletBalances(ledger) }
    val recent = remember(ledger) { ledger.transactions.take(5) }

    LazyColumn(
        Modifier.fillMaxSize().testTag("home_list"),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            val hour = LocalTime.now().hour
            val greet = when (hour) { in 5..11 -> "Sabahınız xeyir"; in 12..17 -> "Günortanız xeyir"; else -> "Axşamınız xeyir" }
            Column(Modifier.padding(top = 8.dp, bottom = 4.dp)) {
                Text(greet, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("${Dates.formatDate(today)}, ${Dates.weekday(today).lowercase()}", style = MaterialTheme.typography.titleLarge)
            }
        }
        item { HeroBalance(summary.totalBalance, summary.netWorth, summary.receivables, summary.payables) }
        if (ledger.wallets.size > 1) item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                items(ledger.wallets, key = { it.id }) { w ->
                    AssistChip(
                        onClick = onOpenWallets,
                        label = { Text("${w.name}: ${Money.format(balances[w.id] ?: 0)}") },
                        leadingIcon = { Icon(walletIcon(w.type), null, Modifier.size(18.dp)) },
                        shape = MaterialTheme.shapes.medium,
                    )
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatTile("Bugünkü gəlir", summary.todayIncome, Fin.colors.income, Icons.AutoMirrored.Rounded.TrendingUp, Modifier.weight(1f).testTag("today_income"))
                StatTile("Bugünkü xərc", summary.todayExpense, Fin.colors.expense, Icons.AutoMirrored.Rounded.TrendingDown, Modifier.weight(1f).testTag("today_expense"))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                StatTile("Bu ayki gəlir", summary.monthIncome, Fin.colors.income, Icons.AutoMirrored.Rounded.TrendingUp, Modifier.weight(1f))
                StatTile("Bu ayki xərc", summary.monthExpense, Fin.colors.expense, Icons.AutoMirrored.Rounded.TrendingDown, Modifier.weight(1f))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(
                    onClick = onAddExpense,
                    modifier = Modifier.weight(1.3f).height(64.dp).testTag("btn_add_expense"),
                    shape = MaterialTheme.shapes.large,
                    colors = ButtonDefaults.buttonColors(containerColor = Fin.colors.expense, contentColor = Color.White),
                ) {
                    Icon(Icons.Rounded.Remove, null)
                    Spacer(Modifier.width(8.dp))
                    Text("Xərc əlavə et", style = MaterialTheme.typography.titleMedium)
                }
                Button(
                    onClick = onAddIncome,
                    modifier = Modifier.weight(1f).height(64.dp).testTag("btn_add_income"),
                    shape = MaterialTheme.shapes.large,
                    colors = ButtonDefaults.buttonColors(containerColor = Fin.colors.income, contentColor = Color.White),
                ) {
                    Icon(Icons.Rounded.Add, null)
                    Spacer(Modifier.width(6.dp))
                    Text("Gəlir", style = MaterialTheme.typography.titleMedium)
                }
            }
        }
        item { TodayCard(ledger, daily, onOpenDaily) }
        if (summary.receivables > 0 || summary.payables > 0) item {
            AppCard(onClick = onOpenDebts) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(Icons.Rounded.Handshake, MaterialTheme.colorScheme.primary)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text("Borclar", style = MaterialTheme.typography.titleMedium)
                        Text("Mənə qaytarılacaq: ${Money.format(summary.receivables)}", style = MaterialTheme.typography.bodySmall, color = Fin.colors.income)
                        Text("Mənim borcum: ${Money.format(summary.payables)}", style = MaterialTheme.typography.bodySmall, color = Fin.colors.expense)
                    }
                    Icon(Icons.AutoMirrored.Rounded.ArrowForward, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            SectionTitle("Son əməliyyatlar") {
                if (ledger.transactions.isNotEmpty()) TextButton(onClick = onOpenHistory) { Text("Hamısı") }
            }
        }
        if (recent.isEmpty()) item {
            EmptyState(Icons.Rounded.Receipt, "Hələ əməliyyat yoxdur", "İlk gəlir və ya xərcinizi əlavə edin – balans avtomatik hesablanacaq.")
        } else items(recent, key = { it.id }) { t ->
            TransactionRow(t, ledger, showDate = true) { onOpenTx(t.id) }
        }
    }
}

@Composable
private fun HeroBalance(total: Long, netWorth: Long, receivables: Long, payables: Long) {
    Box(
        Modifier.fillMaxWidth().clip(MaterialTheme.shapes.extraLarge)
            .background(Brush.linearGradient(listOf(Fin.colors.heroStart, Fin.colors.heroEnd)))
            .padding(24.dp)
    ) {
        Column {
            Text("Ümumi balans", color = Fin.colors.onHero.copy(alpha = 0.8f), style = MaterialTheme.typography.titleSmall)
            Spacer(Modifier.height(6.dp))
            Text(
                Money.format(total),
                color = Fin.colors.onHero,
                style = MaterialTheme.typography.displaySmall,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.testTag("total_balance"),
            )
            Spacer(Modifier.height(18.dp))
            HorizontalDivider(color = Fin.colors.onHero.copy(alpha = 0.2f))
            Spacer(Modifier.height(12.dp))
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Ümumi qalıq (borclarla)", color = Fin.colors.onHero.copy(alpha = 0.75f), style = MaterialTheme.typography.labelMedium)
                    Text(Money.format(netWorth), color = Fin.colors.onHero, style = MaterialTheme.typography.titleLarge, modifier = Modifier.testTag("net_worth"))
                }
                if (receivables > 0 || payables > 0) {
                    Column(horizontalAlignment = Alignment.End) {
                        if (receivables > 0) Text("Mənə: +" + Money.format(receivables), color = Color(0xFFBBF7D0), style = MaterialTheme.typography.labelMedium)
                        if (payables > 0) Text("Borcum: −" + Money.format(payables), color = Color(0xFFFECACA), style = MaterialTheme.typography.labelMedium)
                    }
                }
            }
        }
    }
}

@Composable
private fun StatTile(label: String, amount: Long, color: Color, icon: androidx.compose.ui.graphics.vector.ImageVector, modifier: Modifier = Modifier) {
    AppCard(modifier) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconBadge(icon, color, size = 32.dp)
            Spacer(Modifier.width(8.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
        Spacer(Modifier.height(10.dp))
        Text(Money.format(amount), style = MaterialTheme.typography.titleMedium, color = color, fontWeight = FontWeight.Bold, maxLines = 1)
    }
}

@Composable
private fun TodayCard(ledger: Ledger, daily: az.menimbudcem.app.domain.DailyReport, onOpen: () -> Unit) {
    AppCard(onClick = onOpen, modifier = Modifier.testTag("today_card")) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconBadge(Icons.Rounded.Today, MaterialTheme.colorScheme.primary)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text("Bugünkü vəziyyət", style = MaterialTheme.typography.titleMedium)
                Text("Günlük hesabata bax", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Icon(Icons.AutoMirrored.Rounded.ArrowForward, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
        Spacer(Modifier.height(12.dp))
        KeyValue("Günün əvvəlində", Money.format(daily.openingBalance))
        KeyValue("Gün ərzində gəlir", "+" + Money.format(daily.income), Fin.colors.income)
        KeyValue("Gün ərzində xərc", "−" + Money.format(daily.expense), Fin.colors.expense)
        KeyValue("Hazırda qalan", Money.format(daily.closingBalance), bold = true)
        if (daily.expensesByCategory.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            Text("Nəyə xərcləmişəm?", style = MaterialTheme.typography.labelLarge)
            Spacer(Modifier.height(6.dp))
            daily.expensesByCategory.take(4).forEach { (catId, sum) ->
                val cat = catId?.let { ledger.categoryById[it] }
                Row(Modifier.padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                    CategoryBadge(cat, size = 26.dp)
                    Spacer(Modifier.width(8.dp))
                    Text(cat?.name ?: "—", Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
                    Text(Money.format(sum), style = MaterialTheme.typography.bodyMedium, color = Fin.colors.expense)
                }
            }
        }
    }
}

@Composable
fun KeyValue(key: String, value: String, color: Color = MaterialTheme.colorScheme.onSurface, bold: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
        Text(key, Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Text(value, style = if (bold) MaterialTheme.typography.titleSmall else MaterialTheme.typography.bodyMedium, color = color,
            fontWeight = if (bold) FontWeight.Bold else FontWeight.Medium)
    }
}
