package az.sayim.barkod.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.PrintItemEntity
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.repo.AppSettings
import az.sayim.barkod.export.LabelSize
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.BarcodeImage
import az.sayim.barkod.ui.components.ConfirmDialog
import az.sayim.barkod.ui.components.EmptyState
import az.sayim.barkod.ui.components.FileShare
import az.sayim.barkod.ui.components.appContainer
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File

class PrintViewModel(private val c: AppContainer) : ViewModel() {
    val items = c.print.items.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    fun inc(i: PrintItemEntity) = viewModelScope.launch { c.print.setCopies(i, i.copies + 1) }
    fun dec(i: PrintItemEntity) = viewModelScope.launch { if (i.copies > 1) c.print.setCopies(i, i.copies - 1) }
    fun setCopies(i: PrintItemEntity, n: Int) = viewModelScope.launch { c.print.setCopies(i, n) }
    fun setPrice(i: PrintItemEntity, p: Double, upd: Boolean) = viewModelScope.launch { c.print.setPrice(i, p, upd) }
    fun delete(i: PrintItemEntity) = viewModelScope.launch { c.print.delete(i) }
    fun clear() = viewModelScope.launch { c.print.clear() }
    fun add(p: ProductEntity) = viewModelScope.launch { c.print.addProduct(p) }
    suspend fun search(q: String) = c.products.search(q, 80)
    suspend fun pdf(size: LabelSize, code: Boolean): File = c.labels.createPdf(c.print.all(), size, code)
}

@Composable
fun PrintScreen(onBack: () -> Unit) {
    val c = appContainer()
    val vm = appViewModel { PrintViewModel(it) }
    val items by vm.items.collectAsStateWithLifecycle()
    val settings by c.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val size = runCatching { LabelSize.valueOf(settings.labelSize) }.getOrDefault(LabelSize.T58x40)
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var busy by remember { mutableStateOf(false) }
    var editing by remember { mutableStateOf<PrintItemEntity?>(null) }
    var adding by remember { mutableStateOf(false) }
    var sizeDialog by remember { mutableStateOf(false) }
    var confirmClear by remember { mutableStateOf(false) }
    val list = items.orEmpty()
    val totalLabels = list.sumOf { it.copies }

    fun run(action: (File) -> Unit) {
        if (list.isEmpty()) return
        busy = true
        scope.launch {
            runCatching { vm.pdf(size, settings.labelShowCode) }
                .onSuccess(action)
                .onFailure { snackbar.showSnackbar("Xəta: ${it.message}") }
            busy = false
        }
    }

    Scaffold(
        topBar = {
            AppTopBar("Qiymət çapı", "${list.size} məhsul • $totalLabels etiket", onBack = onBack, actions = {
                IconButton(onClick = { adding = true }) { Icon(Icons.Default.Add, "Məhsul əlavə et") }
                IconButton(onClick = { confirmClear = true }, enabled = list.isNotEmpty()) { Icon(Icons.Default.DeleteSweep, "Siyahını təmizlə") }
            })
        },
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            if (list.isNotEmpty()) Surface(tonalElevation = 3.dp) {
                Column(Modifier.fillMaxWidth().padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Row(Modifier.fillMaxWidth().selectable(false) { sizeDialog = true }, verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Straighten, null)
                        Text("  Etiket: ${size.title}", Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                        TextButton(onClick = { sizeDialog = true }) { Text("Dəyiş") }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { run { c.labels.print(context, it, size) } }, enabled = !busy, modifier = Modifier.weight(1f).height(56.dp)) {
                            Icon(Icons.Default.Print, null); Text("  Çap et ($totalLabels)")
                        }
                        FilledTonalButton(onClick = { run { FileShare.share(context, it, "application/pdf") } }, enabled = !busy, modifier = Modifier.height(56.dp)) {
                            Icon(Icons.Default.Share, null); Text(" PDF")
                        }
                    }
                    if (busy) Row(verticalAlignment = Alignment.CenterVertically) { CircularProgressIndicator(Modifier.size(20.dp)); Text("  Etiketlər hazırlanır…") }
                }
            }
        },
    ) { pad ->
        Box(Modifier.fillMaxSize().padding(pad)) {
            if (items != null && list.isEmpty()) {
                EmptyState(Icons.Default.LocalOffer, "Çap siyahısı boşdur",
                    "Sayım ekranında ⋮ → \"Qiymət çapına köçür\" seçin və ya yuxarıdakı + ilə məhsul əlavə edin")
            } else LazyColumn(contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(list, key = { it.id }) { item -> PrintRow(item, { vm.dec(item) }, { vm.inc(item) }, { editing = item }) }
            }
        }
    }

    if (sizeDialog) AlertDialog(
        onDismissRequest = { sizeDialog = false },
        title = { Text("Etiket ölçüsü") },
        text = {
            Column {
                LabelSize.entries.forEach { s ->
                    Row(Modifier.fillMaxWidth().selectable(s == size) { scope.launch { c.settings.setLabelSize(s.name) } }.padding(vertical = 4.dp),
                        verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(s == size, { scope.launch { c.settings.setLabelSize(s.name) } }); Text(s.title)
                    }
                }
                Row(Modifier.fillMaxWidth().toggleable(settings.labelShowCode) { scope.launch { c.settings.setLabelShowCode(it) } },
                    verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(settings.labelShowCode, null); Text("Etiketdə məhsul kodu da olsun")
                }
            }
        },
        confirmButton = { TextButton(onClick = { sizeDialog = false }) { Text("Hazır") } },
    )
    if (confirmClear) ConfirmDialog("Siyahını təmizlə", "Çap siyahısındakı bütün məhsullar silinəcək (məhsul bazasına toxunulmur).",
        confirm = "Təmizlə", danger = true, onConfirm = { vm.clear() }, onDismiss = { confirmClear = false })
    editing?.let { item -> EditPrintDialog(item, vm, onDismiss = { editing = null }) }
    if (adding) AddPrintProductDialog(vm, onDismiss = { adding = false })
}

@Composable
private fun PrintRow(item: PrintItemEntity, onDec: () -> Unit, onInc: () -> Unit, onOpen: () -> Unit) {
    Card(onClick = onOpen, shape = RoundedCornerShape(14.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Row(Modifier.padding(start = 12.dp, top = 10.dp, bottom = 10.dp, end = 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(item.name, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text(Fmt.money(item.price) + " ₼", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.primary)
                item.barcode?.let { BarcodeImage(it, Modifier.widthIn(max = 200.dp).fillMaxWidth(), barHeight = 28.dp) }
            }
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                Text("etiket", style = MaterialTheme.typography.labelSmall)
                Row(verticalAlignment = Alignment.CenterVertically) {
                    FilledTonalIconButton(onClick = onDec, Modifier.size(40.dp)) { Icon(Icons.Default.Remove, "Azalt") }
                    Text("${item.copies}", Modifier.padding(horizontal = 8.dp), fontSize = 20.sp, fontWeight = FontWeight.Bold)
                    FilledTonalIconButton(onClick = onInc, Modifier.size(40.dp)) { Icon(Icons.Default.Add, "Artır") }
                }
            }
        }
    }
}

@Composable
private fun EditPrintDialog(item: PrintItemEntity, vm: PrintViewModel, onDismiss: () -> Unit) {
    var price by remember { mutableStateOf(Fmt.money(item.price).replace(",", "")) }
    var copies by remember { mutableStateOf(item.copies.toString()) }
    var updateProduct by remember { mutableStateOf(true) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(item.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(price, { price = it }, label = { Text("Qiymət") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
                Row(Modifier.toggleable(updateProduct) { updateProduct = it }, verticalAlignment = Alignment.CenterVertically) {
                    Checkbox(updateProduct, null); Text("Yeni qiyməti məhsul bazasında da yenilə")
                }
                OutlinedTextField(copies, { copies = it.filter { ch -> ch.isDigit() }.take(3) }, label = { Text("Etiket sayı") }, singleLine = true,
                    modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number))
                TextButton(onClick = { vm.delete(item); onDismiss() }) {
                    Icon(Icons.Default.Delete, null, tint = MaterialTheme.colorScheme.error)
                    Text(" Siyahıdan çıxar", color = MaterialTheme.colorScheme.error)
                }
            }
        },
        confirmButton = {
            Button(onClick = {
                Fmt.parseNumber(price)?.let { if (it != item.price) vm.setPrice(item, it, updateProduct) }
                copies.toIntOrNull()?.let { if (it != item.copies) vm.setCopies(item, it) }
                onDismiss()
            }) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

@Composable
private fun AddPrintProductDialog(vm: PrintViewModel, onDismiss: () -> Unit) {
    var q by remember { mutableStateOf("") }
    var results by remember { mutableStateOf<List<ProductEntity>>(emptyList()) }
    var added by remember { mutableStateOf<String?>(null) }
    androidx.compose.runtime.LaunchedEffect(q) { kotlinx.coroutines.delay(200); results = vm.search(q) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Çapa məhsul əlavə et") },
        text = {
            Column {
                OutlinedTextField(q, { q = it }, singleLine = true, placeholder = { Text("Ad, barkod və ya kod") }, modifier = Modifier.fillMaxWidth())
                added?.let { Text("Əlavə edildi: $it", color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall) }
                LazyColumn(Modifier.fillMaxWidth().height(320.dp)) {
                    items(results, key = { it.id }) { p ->
                        Row(Modifier.fillMaxWidth().selectable(false) { vm.add(p); added = p.name }.padding(vertical = 10.dp),
                            verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text(p.name, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text("${p.barcode ?: "barkodsuz"} • ${Fmt.money(p.price)}", style = MaterialTheme.typography.bodySmall)
                            }
                            Icon(Icons.Default.Add, null)
                        }
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Bağla") } },
    )
}
