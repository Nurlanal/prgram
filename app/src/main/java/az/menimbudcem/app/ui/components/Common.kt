package az.menimbudcem.app.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.ui.theme.Fin

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AppTopBar(title: String, onBack: (() -> Unit)? = null, actions: @Composable RowScope.() -> Unit = {}) {
    TopAppBar(
        title = { Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        navigationIcon = {
            if (onBack != null) IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Rounded.ArrowBack, contentDescription = "Geri")
            }
        },
        actions = actions,
        colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
    )
}

@Composable
fun IconBadge(icon: ImageVector, tint: Color, size: Dp = 44.dp, background: Color = tint.copy(alpha = 0.15f)) {
    Box(
        Modifier.size(size).clip(RoundedCornerShape(size * 0.32f)).background(background),
        contentAlignment = Alignment.Center,
    ) { Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(size * 0.52f)) }
}

@Composable
fun CategoryBadge(category: Category?, size: Dp = 44.dp) {
    val color = category?.let { Color(it.color) } ?: MaterialTheme.colorScheme.onSurfaceVariant
    IconBadge(CategoryIcons.get(category?.iconKey ?: "more"), color, size)
}

@Composable
fun SectionTitle(text: String, modifier: Modifier = Modifier, action: (@Composable () -> Unit)? = null) {
    Row(modifier.fillMaxWidth().padding(top = 8.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(text, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
        action?.invoke()
    }
}

@Composable
fun AppCard(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainer)
    val shape = MaterialTheme.shapes.large
    if (onClick != null) {
        Card(onClick = onClick, modifier = modifier.fillMaxWidth(), shape = shape, colors = colors) { Column(Modifier.padding(16.dp), content = content) }
    } else {
        Card(modifier = modifier.fillMaxWidth(), shape = shape, colors = colors) { Column(Modifier.padding(16.dp), content = content) }
    }
}

@Composable
fun amountColor(type: TxType): Color = when (type) {
    TxType.INCOME -> Fin.colors.income
    TxType.EXPENSE -> Fin.colors.expense
    TxType.TRANSFER -> Fin.colors.transfer
}

fun signedAmount(t: Transaction): String = when (t.type) {
    TxType.INCOME -> "+" + Money.format(t.amount)
    TxType.EXPENSE -> "−" + Money.format(t.amount)
    TxType.TRANSFER -> Money.format(t.amount)
}

/** Tarixçə və hesabatlarda bir əməliyyat sətri. */
@Composable
fun TransactionRow(t: Transaction, ledger: Ledger, showDate: Boolean = false, onClick: () -> Unit) {
    val cat = t.categoryId?.let { ledger.categoryById[it] }
    val wallet = ledger.walletById[t.walletId]
    val title = when (t.type) {
        TxType.TRANSFER -> "Köçürmə"
        else -> t.title.ifBlank { cat?.name ?: "—" }
    }
    val subtitle = buildString {
        when (t.type) {
            TxType.TRANSFER -> append("${wallet?.name ?: "?"} → ${t.toWalletId?.let { ledger.walletById[it]?.name } ?: "?"}")
            else -> {
                if (t.title.isNotBlank() && cat != null) append(cat.name).append(" · ")
                append(wallet?.name ?: "")
            }
        }
        append(" · ")
        append(if (showDate) Dates.formatDateTime(t.dateTime) else Dates.formatTime(t.dateTime))
    }
    Row(
        Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).clickable(onClick = onClick).padding(vertical = 10.dp, horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (t.type == TxType.TRANSFER) IconBadge(Icons.Rounded.SwapHoriz, Fin.colors.transfer) else CategoryBadge(cat)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (t.note.isNotBlank()) {
                Text(t.note, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.8f), maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
        Spacer(Modifier.width(8.dp))
        Text(signedAmount(t), color = amountColor(t.type), style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
    }
}

@Composable
fun ConfirmDialog(
    title: String,
    text: String,
    confirmText: String = "Sil",
    destructive: Boolean = true,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = { Text(text) },
        confirmButton = {
            TextButton(onClick = { onConfirm(); onDismiss() }) {
                Text(confirmText, color = if (destructive) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary)
            }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

/** Məbləğ daxil etmə sahəsi (yalnız rəqəm və vergül/nöqtə). */
@Composable
fun AmountField(
    value: String,
    onValueChange: (String) -> Unit,
    modifier: Modifier = Modifier,
    label: String = "Məbləğ",
    error: String? = null,
    accent: Color = MaterialTheme.colorScheme.primary,
) {
    OutlinedTextField(
        value = value,
        onValueChange = { v -> if (v.all { it.isDigit() || it == ',' || it == '.' || it == ' ' } && v.length <= 16) onValueChange(v) },
        modifier = modifier.fillMaxWidth(),
        label = { Text(label) },
        suffix = { Text(Money.SYMBOL, style = MaterialTheme.typography.headlineSmall) },
        textStyle = MaterialTheme.typography.headlineMedium.copy(color = accent, fontWeight = FontWeight.Bold),
        singleLine = true,
        isError = error != null,
        supportingText = error?.let { { Text(it) } },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        shape = MaterialTheme.shapes.medium,
    )
}

@Composable
fun EmptyState(icon: ImageVector, title: String, text: String, modifier: Modifier = Modifier) {
    Column(modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Box(Modifier.size(72.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) {
            Icon(icon, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(36.dp))
        }
        Spacer(Modifier.height(16.dp))
        Text(title, style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
}

/** Seçim çipləri sırası (məs. növ seçimi). */
@Composable
fun <T> SegmentedChoice(options: List<Pair<T, String>>, selected: T, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    SingleChoiceSegmentedButtonRow(modifier.fillMaxWidth()) {
        options.forEachIndexed { i, (value, label) ->
            SegmentedButton(
                selected = value == selected,
                onClick = { onSelect(value) },
                shape = SegmentedButtonDefaults.itemShape(i, options.size),
            ) { Text(label, maxLines = 1) }
        }
    }
}
