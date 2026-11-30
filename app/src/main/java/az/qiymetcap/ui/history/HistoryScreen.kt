package az.qiymetcap.ui.history

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.qiymetcap.appContainer
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.ui.components.EmptyState
import az.qiymetcap.ui.components.IconBubble
import az.qiymetcap.ui.theme.RedSoft
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.launch

@Composable
fun HistoryScreen(onBack: () -> Unit, onOpen: (String) -> Unit) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    val list by remember { container.repository.recentScans(500) }.collectAsState(initial = null)
    var confirm by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            AppTopBar("Son skanlar", onBack = onBack, actions = {
                if (!list.isNullOrEmpty()) IconButton(onClick = { confirm = true }) { Icon(Icons.Filled.DeleteSweep, "Təmizlə") }
            })
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        val l = list
        when {
            l == null -> {}
            l.isEmpty() -> EmptyState(Icons.Filled.History, "Skan tarixçəsi boşdur", "Skan etdiyiniz məhsullar burada görünəcək", Modifier.padding(pad))
            else -> LazyColumn(
                Modifier.padding(pad).fillMaxSize(),
                contentPadding = PaddingValues(16.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                items(l, key = { it.id }) { r ->
                    AppCard(Modifier.fillMaxWidth(), onClick = { onOpen(r.barcode) }) {
                        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
                            IconBubble(
                                if (r.found) Icons.Filled.CheckCircle else Icons.Filled.WarningAmber,
                                if (r.found) MaterialTheme.colorScheme.primary else RedSoft, 40,
                            )
                            Spacer(Modifier.width(12.dp))
                            Column(Modifier.weight(1f)) {
                                Text(r.name ?: "Məhsul tapılmadı", fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis,
                                    color = if (r.found) MaterialTheme.colorScheme.onSurface else RedSoft)
                                Text(r.barcode, fontFamily = FontFamily.Monospace, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(Fmt.dateTime(r.scannedAt), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            if (r.price != null) {
                                Text(Fmt.priceWithCurrency(r.price, settings.currency), fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = MaterialTheme.colorScheme.primary)
                            }
                        }
                    }
                }
            }
        }
    }
    if (confirm) {
        ConfirmDialog(
            title = "Tarixçəni təmizlə",
            text = "Bütün skan tarixçəsi silinsin? Məhsullar silinməyəcək.",
            confirmText = "Təmizlə",
            destructive = true,
            onConfirm = { confirm = false; scope.launch { container.repository.clearHistory() } },
            onDismiss = { confirm = false },
        )
    }
}
