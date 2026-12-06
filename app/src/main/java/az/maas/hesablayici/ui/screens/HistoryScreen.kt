package az.maas.hesablayici.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import az.maas.hesablayici.domain.Formatters
import az.maas.hesablayici.domain.MonthRecord
import az.maas.hesablayici.ui.AppViewModel
import az.maas.hesablayici.ui.UiState
import az.maas.hesablayici.ui.components.ConfirmDialog
import az.maas.hesablayici.ui.theme.LocalExtraColors
import az.maas.hesablayici.util.ShareHelper
import java.math.BigDecimal

@Composable
fun HistoryScreen(state: UiState, vm: AppViewModel, onOpen: () -> Unit) {
    val records = state.data.records.values.sortedWith(compareByDescending<MonthRecord> { it.year }.thenByDescending { it.month })
    val withResults = records.map { it to it.result() }
    val context = LocalContext.current
    val extra = LocalExtraColors.current
    var toDelete by remember { mutableStateOf<MonthRecord?>(null) }

    if (records.isEmpty()) {
        Column(
            Modifier
                .fillMaxSize()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Icon(
                Icons.AutoMirrored.Filled.List,
                contentDescription = null,
                modifier = Modifier.size(64.dp),
                tint = MaterialTheme.colorScheme.outline,
            )
            Spacer(Modifier.height(12.dp))
            Text("Tarixçə boşdur", style = MaterialTheme.typography.titleLarge)
            Spacer(Modifier.height(6.dp))
            Text(
                "Hesablama ekranında məlumat daxil etdikdə ay avtomatik burada saxlanılır.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
        return
    }

    val total = withResults.mapNotNull { it.second?.finalSalary }.fold(BigDecimal.ZERO, BigDecimal::add)
    val count = withResults.count { it.second != null }

    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        item {
            Box(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(24.dp))
                    .background(Brush.linearGradient(listOf(extra.heroStart, extra.heroEnd)))
                    .padding(20.dp),
            ) {
                Column {
                    Text("Cəmi ($count ay)", color = extra.onHero.copy(alpha = 0.8f), style = MaterialTheme.typography.titleSmall)
                    Text(
                        Formatters.azn(total),
                        color = extra.onHero,
                        style = MaterialTheme.typography.headlineMedium,
                    )
                    if (count > 0) {
                        Text(
                            "Orta: " + Formatters.azn(total.divide(BigDecimal(count), 2, java.math.RoundingMode.HALF_UP)),
                            color = extra.accent,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
        items(withResults, key = { it.first.key }) { (record, result) ->
            Card(
                shape = RoundedCornerShape(20.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceContainerLow),
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { vm.openRecord(record.key); onOpen() },
            ) {
                Row(Modifier.padding(start = 18.dp, top = 14.dp, bottom = 14.dp, end = 6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Column(Modifier.weight(1f)) {
                        Text(Formatters.monthYear(record.year, record.month), style = MaterialTheme.typography.titleMedium)
                        Spacer(Modifier.height(2.dp))
                        if (result != null) {
                            Text(
                                Formatters.azn(result.finalSalary),
                                style = MaterialTheme.typography.headlineSmall,
                                fontWeight = FontWeight.Bold,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text(
                                "${result.workedDays} gün · gecikmə ${Formatters.duration(result.totalLateMinutes)}" +
                                    if (record.useCalendar) " · təqvim" else "",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            Text(
                                "Məlumat tamamlanmayıb",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.error,
                            )
                        }
                    }
                    IconButton(onClick = { vm.openRecord(record.key); onOpen() }) {
                        Icon(Icons.Filled.Edit, contentDescription = "Redaktə et")
                    }
                    if (result != null) {
                        IconButton(onClick = { ShareHelper.shareText(context, record, result) }) {
                            Icon(Icons.Filled.Share, contentDescription = "Paylaş")
                        }
                    }
                    IconButton(onClick = { toDelete = record }) {
                        Icon(Icons.Filled.Delete, contentDescription = "Sil", tint = MaterialTheme.colorScheme.error)
                    }
                }
            }
        }
    }

    toDelete?.let { r ->
        ConfirmDialog(
            title = "Silinsin?",
            message = "${Formatters.monthYear(r.year, r.month)} hesablaması silinəcək.",
            confirmText = "Sil",
            destructive = true,
            onConfirm = { vm.deleteRecord(r.key); toDelete = null },
            onDismiss = { toDelete = null },
        )
    }
}
