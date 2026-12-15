package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.data.model.CategoryType
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.BalanceCalculator
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Validation
import az.menimbudcem.app.ui.components.*
import java.time.LocalDateTime

/**
 * Gəlir, xərc və köçürmə üçün ümumi forma.
 * [txId] == 0 isə yeni əməliyyat, əks halda redaktə.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun TransactionEditorScreen(
    ledger: Ledger,
    initialType: TxType,
    txId: Long,
    busy: Boolean,
    onSave: (Transaction, onDone: () -> Unit) -> Unit,
    onDelete: (Long) -> Unit,
    onManageCategories: () -> Unit,
    onBack: () -> Unit,
) {
    val existing = remember(txId) { ledger.transactions.firstOrNull { it.id == txId } }
    var type by rememberSaveable { mutableStateOf(existing?.type ?: initialType) }
    var amount by rememberSaveable { mutableStateOf(existing?.let { Money.toInput(it.amount) } ?: "") }
    var title by rememberSaveable { mutableStateOf(existing?.title ?: "") }
    var note by rememberSaveable { mutableStateOf(existing?.note ?: "") }
    var categoryId by rememberSaveable { mutableStateOf(existing?.categoryId) }
    var walletId by rememberSaveable { mutableStateOf(existing?.walletId ?: ledger.wallets.firstOrNull()?.id) }
    var toWalletId by rememberSaveable {
        mutableStateOf(existing?.toWalletId ?: ledger.wallets.firstOrNull { it.id != walletId }?.id)
    }
    // Tarix və saat avtomatik olaraq indiki an götürülür.
    var dateTime by rememberSaveable {
        mutableStateOf(existing?.let { Dates.toLocalDateTime(it.dateTime) } ?: LocalDateTime.now().withSecond(0).withNano(0))
    }
    var amountError by remember { mutableStateOf<String?>(null) }
    var formError by remember { mutableStateOf<String?>(null) }
    var confirmDelete by remember { mutableStateOf(false) }

    val catType = if (type == TxType.INCOME) CategoryType.INCOME else CategoryType.EXPENSE
    val cats = remember(ledger, catType) { ledger.categories.filter { it.type == catType } }
    LaunchedEffect(type, cats) {
        if (type != TxType.TRANSFER && cats.none { it.id == categoryId }) categoryId = null
    }
    val balances = remember(ledger) { BalanceCalculator.walletBalances(ledger) }
    val accent = amountColor(type)

    val screenTitle = when {
        existing != null -> "Əməliyyatı redaktə et"
        type == TxType.INCOME -> "Gəlir əlavə et"
        type == TxType.EXPENSE -> "Xərc əlavə et"
        else -> "Hesablar arası köçürmə"
    }

    Scaffold(
        topBar = {
            AppTopBar(screenTitle, onBack) {
                if (existing != null) IconButton(onClick = { confirmDelete = true }, modifier = Modifier.testTag("tx_delete")) {
                    Icon(Icons.Rounded.Delete, "Sil", tint = MaterialTheme.colorScheme.error)
                }
            }
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Column(
            Modifier.padding(pad).fillMaxSize().imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            if (existing == null || existing.type != TxType.TRANSFER) {
                SegmentedChoice(
                    options = buildList {
                        add(TxType.EXPENSE to "Xərc"); add(TxType.INCOME to "Gəlir")
                        if (ledger.wallets.size > 1 && existing == null) add(TxType.TRANSFER to "Köçürmə")
                    },
                    selected = type,
                    onSelect = { type = it; formError = null },
                )
            }
            AmountField(amount, { amount = it; amountError = null }, Modifier.testTag("tx_amount"), error = amountError, accent = accent)

            if (type != TxType.TRANSFER) {
                OutlinedTextField(
                    value = title,
                    onValueChange = { if (it.length <= Validation.MAX_TEXT) title = it },
                    label = { Text(if (type == TxType.INCOME) "Gəlirin adı (məs: Maaş)" else "Harada xərclənib? (məs: Bravo market)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth().testTag("tx_title"),
                    shape = MaterialTheme.shapes.medium,
                )
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Kateqoriya", style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                    TextButton(onClick = onManageCategories) {
                        Icon(Icons.Rounded.Add, null, Modifier.size(18.dp)); Spacer(Modifier.width(4.dp)); Text("Yeni kateqoriya")
                    }
                }
                // 4 sütunlu kateqoriya şəbəkəsi
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    cats.chunked(4).forEach { row ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            row.forEach { c ->
                                val selected = c.id == categoryId
                                val color = Color(c.color)
                                Surface(
                                    onClick = { categoryId = c.id; formError = null },
                                    shape = MaterialTheme.shapes.medium,
                                    color = if (selected) color.copy(alpha = 0.18f) else MaterialTheme.colorScheme.surfaceContainer,
                                    border = BorderStroke(if (selected) 2.dp else 1.dp, if (selected) color else MaterialTheme.colorScheme.outlineVariant),
                                    modifier = Modifier.weight(1f).heightIn(min = 92.dp).testTag("cat_${c.name}"),
                                ) {
                                    Column(Modifier.padding(vertical = 10.dp, horizontal = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                                        CategoryBadge(c, size = 36.dp)
                                        Spacer(Modifier.height(6.dp))
                                        Text(c.name, style = MaterialTheme.typography.labelSmall, textAlign = TextAlign.Center, maxLines = 2, overflow = TextOverflow.Ellipsis)
                                    }
                                }
                            }
                            repeat(4 - row.size) { Spacer(Modifier.weight(1f)) }
                        }
                    }
                }
            }

            Text(if (type == TxType.TRANSFER) "Hansı hesabdan" else "Hesab", style = MaterialTheme.typography.titleSmall)
            WalletSelector(ledger, balances, walletId) { walletId = it; formError = null }
            if (type == TxType.TRANSFER) {
                Text("Hansı hesaba", style = MaterialTheme.typography.titleSmall)
                WalletSelector(ledger, balances, toWalletId) { toWalletId = it; formError = null }
                Text("Köçürmə ümumi balansı dəyişmir – pul yalnız bir hesabdan digərinə keçir.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }

            Text("Tarix və saat", style = MaterialTheme.typography.titleSmall)
            DateTimeRow(dateTime, { dateTime = it })

            OutlinedTextField(
                value = note,
                onValueChange = { if (it.length <= Validation.MAX_NOTE) note = it },
                label = { Text("Əlavə qeyd (istəyə görə)") },
                modifier = Modifier.fillMaxWidth().testTag("tx_note"),
                minLines = 2,
                shape = MaterialTheme.shapes.medium,
            )
            formError?.let { Text(it, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium) }

            Button(
                onClick = {
                    val r = Validation.amount(amount)
                    if (r is Validation.AmountResult.Error) { amountError = r.message; return@Button }
                    val minor = (r as Validation.AmountResult.Ok).minor
                    val tx = Transaction(
                        id = existing?.id ?: 0,
                        type = type,
                        amount = minor,
                        title = title.trim(),
                        categoryId = if (type == TxType.TRANSFER) null else categoryId,
                        walletId = walletId ?: 0,
                        toWalletId = if (type == TxType.TRANSFER) toWalletId else null,
                        dateTime = Dates.toMillis(dateTime),
                        note = note.trim(),
                        createdAt = existing?.createdAt ?: System.currentTimeMillis(),
                    )
                    val err = Validation.transaction(tx.type, tx.amount, walletId, tx.toWalletId, tx.categoryId, tx.title, tx.note)
                    if (err != null) { formError = err; return@Button }
                    onSave(tx) { onBack() }
                },
                enabled = !busy,
                modifier = Modifier.fillMaxWidth().height(56.dp).testTag("tx_save"),
                shape = MaterialTheme.shapes.medium,
                colors = ButtonDefaults.buttonColors(containerColor = accent, contentColor = Color.White),
            ) { Text(if (existing != null) "Yadda saxla" else "Əlavə et", style = MaterialTheme.typography.titleMedium) }
            Spacer(Modifier.height(24.dp))
        }
    }

    if (confirmDelete && existing != null) {
        ConfirmDialog(
            title = "Əməliyyat silinsin?",
            text = "${signedAmount(existing)} məbləğli əməliyyat silinəcək və balans avtomatik yenidən hesablanacaq. Bu addımı geri qaytarmaq olmaz.",
            onConfirm = { onDelete(existing.id); onBack() },
            onDismiss = { confirmDelete = false },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun WalletSelector(ledger: Ledger, balances: Map<Long, Long>, selected: Long?, onSelect: (Long) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        ledger.wallets.forEach { w ->
            FilterChip(
                selected = w.id == selected,
                onClick = { onSelect(w.id) },
                label = {
                    Column(Modifier.padding(vertical = 6.dp)) {
                        Text(w.name)
                        Text(Money.format(balances[w.id] ?: 0), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                },
                leadingIcon = { Icon(walletIcon(w.type), null, Modifier.size(18.dp)) },
                shape = MaterialTheme.shapes.medium,
            )
        }
    }
}

