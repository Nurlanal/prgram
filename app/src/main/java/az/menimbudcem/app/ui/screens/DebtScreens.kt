package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.CallMade
import androidx.compose.material.icons.automirrored.rounded.CallReceived
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Handshake
import androidx.compose.material.icons.rounded.Payments
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtDirection
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.domain.BalanceCalculator
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Validation
import az.menimbudcem.app.ui.components.*
import az.menimbudcem.app.ui.theme.Fin
import java.time.LocalDate
import java.time.LocalDateTime

@Composable
private fun directionColor(d: DebtDirection) = if (d == DebtDirection.LENT) Fin.colors.income else Fin.colors.expense

/** Borclar siyahısı. */
@Composable
fun DebtsScreen(ledger: Ledger, onAdd: () -> Unit, onOpen: (Long) -> Unit, onBack: () -> Unit) {
    var tab by rememberSaveable { mutableStateOf(DebtDirection.LENT) }
    var showClosed by rememberSaveable { mutableStateOf(false) }
    val receivables = remember(ledger) { BalanceCalculator.receivables(ledger) }
    val payables = remember(ledger) { BalanceCalculator.payables(ledger) }
    val list = remember(ledger, tab, showClosed) {
        ledger.debts.filter { it.direction == tab && (showClosed || !BalanceCalculator.isClosed(ledger, it)) }
    }
    Scaffold(
        topBar = { AppTopBar("Borclar", onBack) },
        floatingActionButton = {
            ExtendedFloatingActionButton(onClick = onAdd, icon = { Icon(Icons.Rounded.Add, null) }, text = { Text("Yeni borc") })
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 100.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    AppCard(Modifier.weight(1f)) {
                        Text("Mənə qaytarılacaq", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(Money.format(receivables), style = MaterialTheme.typography.titleMedium, color = Fin.colors.income)
                    }
                    AppCard(Modifier.weight(1f)) {
                        Text("Mənim borcum", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(Money.format(payables), style = MaterialTheme.typography.titleMedium, color = Fin.colors.expense)
                    }
                }
            }
            item {
                SegmentedChoice(listOf(DebtDirection.LENT to "Borc vermişəm", DebtDirection.BORROWED to "Borc almışam"), tab, { tab = it })
            }
            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Bağlanmış borcları göstər", Modifier.weight(1f), style = MaterialTheme.typography.bodyMedium)
                    Switch(showClosed, { showClosed = it })
                }
            }
            if (list.isEmpty()) item {
                EmptyState(Icons.Rounded.Handshake, "Borc yoxdur",
                    if (tab == DebtDirection.LENT) "Kiməsə borc verəndə burada qeyd edin." else "Kimdənsə borc alanda burada qeyd edin.")
            } else items(list, key = { it.id }) { d -> DebtCard(ledger, d) { onOpen(d.id) } }
        }
    }
}

@Composable
private fun DebtCard(ledger: Ledger, d: Debt, onClick: () -> Unit) {
    val remaining = BalanceCalculator.remaining(ledger, d)
    val paid = d.amount - remaining
    val color = directionColor(d.direction)
    val today = LocalDate.now(Dates.zone)
    val overdue = remaining > 0 && d.dueDate != null && Dates.toLocalDate(d.dueDate).isBefore(today)
    AppCard(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconBadge(if (d.direction == DebtDirection.LENT) Icons.AutoMirrored.Rounded.CallMade else Icons.AutoMirrored.Rounded.CallReceived, color)
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(d.personName, style = MaterialTheme.typography.titleMedium)
                Text(
                    when {
                        remaining == 0L -> "Tam bağlanıb"
                        d.dueDate != null -> "Ödəniş tarixi: ${Dates.formatDate(Dates.toLocalDate(d.dueDate))}"
                        else -> "Verilib: ${Dates.formatDate(Dates.toLocalDate(d.date))}"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = if (overdue) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(Money.format(remaining), style = MaterialTheme.typography.titleMedium, color = color, fontWeight = FontWeight.Bold)
                Text("qalıq / ${Money.format(d.amount)}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        if (paid > 0) {
            Spacer(Modifier.height(10.dp))
            LinearProgressIndicator(
                progress = { paid.toFloat() / d.amount },
                modifier = Modifier.fillMaxWidth().height(6.dp),
                color = color, trackColor = MaterialTheme.colorScheme.surfaceContainerHighest, drawStopIndicator = {},
            )
        }
        if (overdue) {
            Spacer(Modifier.height(6.dp))
            Text("Ödəniş tarixi keçib", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.error)
        }
    }
}

/** Yeni borc və ya borcun redaktəsi. */
@Composable
fun DebtEditorScreen(ledger: Ledger, debtId: Long, busy: Boolean, onSave: (Debt, () -> Unit) -> Unit, onBack: () -> Unit) {
    val existing = remember(debtId) { ledger.debts.firstOrNull { it.id == debtId } }
    var direction by rememberSaveable { mutableStateOf(existing?.direction ?: DebtDirection.LENT) }
    var person by rememberSaveable { mutableStateOf(existing?.personName ?: "") }
    var amount by rememberSaveable { mutableStateOf(existing?.let { Money.toInput(it.amount) } ?: "") }
    var walletId by rememberSaveable { mutableStateOf(existing?.walletId ?: ledger.wallets.firstOrNull()?.id) }
    var date by rememberSaveable { mutableStateOf(existing?.let { Dates.toLocalDateTime(it.date) } ?: LocalDateTime.now().withSecond(0).withNano(0)) }
    var due by rememberSaveable { mutableStateOf(existing?.dueDate?.let { Dates.toLocalDate(it) }) }
    var note by rememberSaveable { mutableStateOf(existing?.note ?: "") }
    var affects by rememberSaveable { mutableStateOf(existing?.affectsBalance ?: true) }
    var amountErr by remember { mutableStateOf<String?>(null) }
    var err by remember { mutableStateOf<String?>(null) }
    var pickDue by remember { mutableStateOf(false) }
    val balances = remember(ledger) { BalanceCalculator.walletBalances(ledger) }

    Scaffold(topBar = { AppTopBar(if (existing == null) "Yeni borc" else "Borcu redaktə et", onBack) }, containerColor = MaterialTheme.colorScheme.background) { pad ->
        Column(
            Modifier.padding(pad).fillMaxSize().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            SegmentedChoice(listOf(DebtDirection.LENT to "Borc verirəm", DebtDirection.BORROWED to "Borc alıram"), direction, { direction = it })
            OutlinedTextField(
                person, { if (it.length <= Validation.MAX_TEXT) person = it },
                label = { Text(if (direction == DebtDirection.LENT) "Kimə borc vermişəm?" else "Kimdən borc almışam?") },
                singleLine = true, modifier = Modifier.fillMaxWidth().testTag("debt_person"), shape = MaterialTheme.shapes.medium,
            )
            AmountField(amount, { amount = it; amountErr = null }, Modifier.testTag("debt_amount"), label = "Borcun məbləği", error = amountErr,
                accent = directionColor(direction))
            Text("Hesab", style = MaterialTheme.typography.titleSmall)
            WalletSelector(ledger, balances, walletId) { walletId = it }
            Text("Borc tarixi", style = MaterialTheme.typography.titleSmall)
            DateTimeRow(date, { date = it })
            Text("Ödəniş (qaytarılma) tarixi", style = MaterialTheme.typography.titleSmall)
            Row(verticalAlignment = Alignment.CenterVertically) {
                OutlinedButton(onClick = { pickDue = true }, modifier = Modifier.weight(1f).height(52.dp), shape = MaterialTheme.shapes.medium) {
                    Text(due?.let { Dates.formatDate(it) } ?: "Seçilməyib")
                }
                if (due != null) TextButton(onClick = { due = null }) { Text("Təmizlə") }
            }
            OutlinedTextField(note, { if (it.length <= Validation.MAX_NOTE) note = it }, label = { Text("Qeyd") },
                modifier = Modifier.fillMaxWidth(), minLines = 2, shape = MaterialTheme.shapes.medium)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("Balansa təsir etsin", style = MaterialTheme.typography.bodyLarge)
                    Text(
                        if (direction == DebtDirection.LENT) "Verilən pul seçilmiş hesabdan çıxılır." else "Alınan pul seçilmiş hesaba əlavə olunur.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Text("Köhnə borcu qeyd edirsinizsə (pul artıq balansda nəzərə alınıbsa) söndürün.",
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Switch(affects, { affects = it })
            }
            err?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            Button(
                onClick = {
                    val r = Validation.amount(amount)
                    if (r is Validation.AmountResult.Error) { amountErr = r.message; return@Button }
                    if (person.isBlank()) { err = "Şəxsin adını daxil edin"; return@Button }
                    val w = walletId ?: run { err = "Hesab seçin"; return@Button }
                    onSave(
                        Debt(
                            id = existing?.id ?: 0, personName = person.trim(), direction = direction,
                            amount = (r as Validation.AmountResult.Ok).minor, walletId = w, date = Dates.toMillis(date),
                            dueDate = due?.let { Dates.startOfDay(it) }, note = note.trim(), affectsBalance = affects,
                            createdAt = existing?.createdAt ?: System.currentTimeMillis(),
                        )
                    ) { onBack() }
                },
                enabled = !busy,
                modifier = Modifier.fillMaxWidth().height(56.dp).testTag("debt_save"),
                shape = MaterialTheme.shapes.medium,
            ) { Text("Yadda saxla") }
            Spacer(Modifier.height(24.dp))
        }
    }
    if (pickDue) DatePickerDialogAz(due ?: date.toLocalDate().plusMonths(1), { pickDue = false }) { due = it }
}

/** Borcun detalları: ödənişlər, hissə-hissə qaytarma. */
@Composable
fun DebtDetailScreen(
    ledger: Ledger,
    debtId: Long,
    busy: Boolean,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    onAddPayment: (DebtPayment, () -> Unit) -> Unit,
    onDeletePayment: (Long) -> Unit,
    onBack: () -> Unit,
) {
    val debt = ledger.debts.firstOrNull { it.id == debtId }
    if (debt == null) {
        LaunchedEffect(Unit) { onBack() }
        return
    }
    val payments = ledger.paymentsByDebt[debt.id].orEmpty().sortedByDescending { it.date }
    val remaining = BalanceCalculator.remaining(ledger, debt)
    val color = directionColor(debt.direction)
    var payDialog by remember { mutableStateOf(false) }
    var confirmDelete by remember { mutableStateOf(false) }
    var deletePayment by remember { mutableStateOf<DebtPayment?>(null) }

    Scaffold(
        topBar = {
            AppTopBar(debt.personName, onBack) {
                IconButton(onClick = onEdit) { Icon(Icons.Rounded.Edit, "Redaktə et") }
                IconButton(onClick = { confirmDelete = true }) { Icon(Icons.Rounded.Delete, "Sil", tint = MaterialTheme.colorScheme.error) }
            }
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                AppCard {
                    Text(if (debt.direction == DebtDirection.LENT) "Borc vermişəm" else "Borc almışam",
                        style = MaterialTheme.typography.labelLarge, color = color)
                    Spacer(Modifier.height(4.dp))
                    Text("Qalan borc", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(Money.format(remaining), style = MaterialTheme.typography.headlineMedium, color = color, modifier = Modifier.testTag("debt_remaining"))
                    Spacer(Modifier.height(10.dp))
                    KeyValue("Borcun məbləği", Money.format(debt.amount))
                    KeyValue("Ödənilib", Money.format(debt.amount - remaining))
                    KeyValue("Tarix", Dates.formatDateTime(debt.date))
                    debt.dueDate?.let { KeyValue("Ödəniş tarixi", Dates.formatDate(Dates.toLocalDate(it))) }
                    KeyValue("Hesab", ledger.walletById[debt.walletId]?.name ?: "—")
                    if (!debt.affectsBalance) KeyValue("Balansa təsir", "Xeyr (köhnə borc)")
                    if (debt.note.isNotBlank()) {
                        Spacer(Modifier.height(6.dp)); Text(debt.note, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            if (remaining > 0) item {
                Button(
                    onClick = { payDialog = true },
                    modifier = Modifier.fillMaxWidth().height(56.dp).testTag("debt_pay"),
                    shape = MaterialTheme.shapes.medium,
                    colors = ButtonDefaults.buttonColors(containerColor = color, contentColor = Color.White),
                ) {
                    Icon(Icons.Rounded.Payments, null); Spacer(Modifier.width(8.dp))
                    Text(if (debt.direction == DebtDirection.LENT) "Qaytarılan məbləği qeyd et" else "Borcu ödə")
                }
            } else item {
                Text("Bu borc tam bağlanıb ✓", color = Fin.colors.income, style = MaterialTheme.typography.titleMedium)
            }
            item { SectionTitle("Ödənişlər (${payments.size})") }
            if (payments.isEmpty()) item {
                Text("Hələ ödəniş yoxdur. Borc hissə-hissə qaytarıla bilər.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            items(payments, key = { it.id }) { p ->
                Row(Modifier.fillMaxWidth().padding(vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    IconBadge(Icons.Rounded.Payments, color, size = 36.dp)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(Money.format(p.amount), style = MaterialTheme.typography.titleSmall)
                        Text("${Dates.formatDateTime(p.date)} · ${ledger.walletById[p.walletId]?.name ?: ""}",
                            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        if (p.note.isNotBlank()) Text(p.note, style = MaterialTheme.typography.bodySmall)
                    }
                    IconButton(onClick = { deletePayment = p }) { Icon(Icons.Rounded.Delete, "Ödənişi sil", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                }
            }
        }
    }

    if (payDialog) PaymentDialog(ledger, debt, remaining, busy, onDismiss = { payDialog = false }) { p -> onAddPayment(p) { payDialog = false } }
    if (confirmDelete) ConfirmDialog(
        "Borc silinsin?",
        "\"${debt.personName}\" borcu və onun bütün ödənişləri silinəcək. Balans avtomatik yenidən hesablanacaq.",
        onConfirm = onDelete, onDismiss = { confirmDelete = false },
    )
    deletePayment?.let { p ->
        ConfirmDialog("Ödəniş silinsin?", "${Money.format(p.amount)} məbləğli ödəniş silinəcək.",
            onConfirm = { onDeletePayment(p.id) }, onDismiss = { deletePayment = null })
    }
}

@Composable
private fun PaymentDialog(ledger: Ledger, debt: Debt, remaining: Long, busy: Boolean, onDismiss: () -> Unit, onSave: (DebtPayment) -> Unit) {
    var amount by remember { mutableStateOf(Money.toInput(remaining)) }
    var walletId by remember { mutableStateOf(debt.walletId) }
    var date by remember { mutableStateOf(LocalDateTime.now().withSecond(0).withNano(0)) }
    var note by remember { mutableStateOf("") }
    var err by remember { mutableStateOf<String?>(null) }
    val balances = remember(ledger) { BalanceCalculator.walletBalances(ledger) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (debt.direction == DebtDirection.LENT) "Qaytarılan məbləğ" else "Borcun ödənişi") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Qalan borc: ${Money.format(remaining)}", style = MaterialTheme.typography.bodyMedium)
                AmountField(amount, { amount = it; err = null }, Modifier.testTag("pay_amount"), error = err)
                WalletSelector(ledger, balances, walletId) { walletId = it }
                DateTimeRow(date, { date = it }, showTime = false)
                OutlinedTextField(note, { if (it.length <= Validation.MAX_NOTE) note = it }, label = { Text("Qeyd") }, modifier = Modifier.fillMaxWidth())
            }
        },
        confirmButton = {
            TextButton(
                enabled = !busy,
                modifier = Modifier.testTag("pay_save"),
                onClick = {
                    when (val r = Validation.amount(amount)) {
                        is Validation.AmountResult.Error -> err = r.message
                        is Validation.AmountResult.Ok -> {
                            val e = Validation.debtPayment(r.minor, remaining)
                            if (e != null) err = e
                            else onSave(DebtPayment(debtId = debt.id, amount = r.minor, walletId = walletId, date = Dates.toMillis(date), note = note))
                        }
                    }
                },
            ) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}
