package az.qiymetcap.ui.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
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
import az.qiymetcap.data.Product
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.ui.components.EmptyState
import az.qiymetcap.ui.components.Pill
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.launch

@Composable
fun ProductsScreen(
    onBack: () -> Unit,
    onEdit: (Long) -> Unit,
    onAdd: () -> Unit,
    onImport: () -> Unit,
    onPrint: (Long) -> Unit,
    onOpenQueue: () -> Unit = {},
) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    var query by rememberSaveable { mutableStateOf("") }
    val products by remember(query) { container.repository.search(query) }.collectAsState(initial = null)
    val total by container.repository.productCount.collectAsState(initial = 0)
    var toDelete by remember { mutableStateOf<Product?>(null) }
    val scope = rememberCoroutineScope()
    val snackbar = remember { androidx.compose.material3.SnackbarHostState() }

    Scaffold(
        snackbarHost = { androidx.compose.material3.SnackbarHost(snackbar) },
        topBar = {
            AppTopBar("Məhsullar ($total)", onBack = onBack, actions = {
                IconButton(onClick = onImport) { Icon(Icons.Filled.UploadFile, "Excel import") }
            })
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = onAdd,
                icon = { Icon(Icons.Filled.Add, null) },
                text = { Text("Yeni məhsul") },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Column(Modifier.padding(pad).fillMaxSize()) {
            OutlinedTextField(
                value = query,
                onValueChange = { query = it },
                placeholder = { Text("Ad, barkod və ya kod ilə axtar") },
                leadingIcon = { Icon(Icons.Filled.Search, null) },
                trailingIcon = if (query.isNotEmpty()) {
                    { IconButton(onClick = { query = "" }) { Icon(Icons.Filled.Clear, "Təmizlə") } }
                } else null,
                singleLine = true,
                shape = RoundedCornerShape(18.dp),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedContainerColor = MaterialTheme.colorScheme.surface,
                    unfocusedContainerColor = MaterialTheme.colorScheme.surface,
                ),
                modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
            )
            val list = products
            when {
                list == null -> {}
                list.isEmpty() && query.isBlank() -> EmptyState(
                    Icons.Filled.Inventory2, "Hələ məhsul yoxdur",
                    "Excel faylından import edin və ya yeni məhsul əlavə edin.",
                    action = {
                        az.qiymetcap.ui.components.BigButton("EXCEL İMPORT", Icons.Filled.UploadFile, onImport)
                    },
                )
                list.isEmpty() -> EmptyState(Icons.Filled.Search, "Heç nə tapılmadı", "\"$query\" üzrə nəticə yoxdur")
                else -> LazyColumn(
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 96.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    items(list, key = { it.id }) { p ->
                        ProductRow(
                            p, settings.currency,
                            onClick = { onEdit(p.id) },
                            onPrint = { onPrint(p.id) },
                            onQueue = {
                                scope.launch {
                                    val n = container.repository.addToQueue(p.barcode)
                                    val r = snackbar.showSnackbar("${p.name}: siyahıda $n etiket", actionLabel = "Siyahı", duration = androidx.compose.material3.SnackbarDuration.Short)
                                    if (r == androidx.compose.material3.SnackbarResult.ActionPerformed) onOpenQueue()
                                }
                            },
                            onDelete = { toDelete = p },
                        )
                    }
                }
            }
        }
    }

    toDelete?.let { p ->
        ConfirmDialog(
            title = "Məhsulu sil",
            text = "\"${p.name}\" bazadan silinsin?",
            confirmText = "Sil",
            destructive = true,
            onConfirm = { toDelete = null; scope.launch { container.repository.delete(p) } },
            onDismiss = { toDelete = null },
        )
    }
}

@Composable
private fun ProductRow(p: Product, currency: String, onClick: () -> Unit, onPrint: () -> Unit, onQueue: () -> Unit, onDelete: () -> Unit) {
    var menu by remember { mutableStateOf(false) }
    AppCard(Modifier.fillMaxWidth(), onClick = onClick) {
        Row(Modifier.padding(start = 16.dp, top = 12.dp, bottom = 12.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(p.name, fontWeight = FontWeight.Bold, fontSize = 16.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(p.barcode, fontFamily = FontFamily.Monospace, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (p.category.isNotBlank() || p.code.isNotBlank()) {
                    Row(Modifier.padding(top = 4.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        if (p.category.isNotBlank()) Pill(p.category, MaterialTheme.colorScheme.tertiary)
                        if (p.code.isNotBlank()) Pill("Kod: ${p.code}", MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
            Spacer(Modifier.width(8.dp))
            Column(horizontalAlignment = Alignment.End) {
                Text(Fmt.price(p.price), fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = MaterialTheme.colorScheme.primary)
                Text(currency, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Box {
                IconButton(onClick = { menu = true }) { Icon(Icons.Filled.MoreVert, "Menyu") }
                DropdownMenu(expanded = menu, onDismissRequest = { menu = false }) {
                    DropdownMenuItem(text = { Text("Çap siyahısına əlavə et") }, leadingIcon = { Icon(Icons.Filled.Add, null) }, onClick = { menu = false; onQueue() })
                    DropdownMenuItem(text = { Text("Önizləmə və çap") }, leadingIcon = { Icon(Icons.Filled.Print, null) }, onClick = { menu = false; onPrint() })
                    DropdownMenuItem(text = { Text("Redaktə et") }, leadingIcon = { Icon(Icons.Filled.Edit, null) }, onClick = { menu = false; onClick() })
                    DropdownMenuItem(
                        text = { Text("Sil", color = MaterialTheme.colorScheme.error) },
                        leadingIcon = { Icon(Icons.Filled.Delete, null, tint = MaterialTheme.colorScheme.error) },
                        onClick = { menu = false; onDelete() },
                    )
                }
            }
        }
    }
}
