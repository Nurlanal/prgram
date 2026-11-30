package az.sayim.barkod.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.PictureAsPdf
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.Save
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.SessionStats
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.export.ExportFormat
import az.sayim.barkod.export.ExportScope
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.FileShare
import az.sayim.barkod.ui.components.StatBox
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.ui.theme.successColor
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.io.File

class ResultViewModel(private val c: AppContainer, val id: Long) : ViewModel() {
    val session = c.counts.session(id).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    val stats = c.counts.stats(id).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), SessionStats(0, 0.0, 0.0, 0, 0))
    val top = c.counts.items(id).map { l -> l.sortedBy { it.name.lowercase() } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val productCount = c.products.count.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)

    suspend fun export(scope: ExportScope, format: ExportFormat): File {
        val s = c.counts.getSession(id) ?: error("Sayım tapılmadı")
        return c.exporter.export(s, scope, format)
    }
    fun resume() = viewModelScope.launch { c.counts.resume(id) }
}

@Composable
fun SessionResultScreen(id: Long, onBack: () -> Unit, onContinue: () -> Unit) {
    val vm = appViewModel(key = "result_$id") { ResultViewModel(it, id) }
    val session by vm.session.collectAsStateWithLifecycle()
    val stats by vm.stats.collectAsStateWithLifecycle()
    val items by vm.top.collectAsStateWithLifecycle()
    val productCount by vm.productCount.collectAsStateWithLifecycle()
    var scope by remember { mutableStateOf(ExportScope.SCANNED) }
    var busy by remember { mutableStateOf(false) }
    var exported by remember { mutableStateOf<Pair<File, ExportFormat>?>(null) }
    val snackbar = remember { SnackbarHostState() }
    val cs = rememberCoroutineScope()
    val context = LocalContext.current

    var pendingSave by remember { mutableStateOf<Pair<File, ExportFormat>?>(null) }
    val saver = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("*/*")) { uri ->
        val p = pendingSave ?: return@rememberLauncherForActivityResult
        if (uri != null) cs.launch {
            runCatching { FileShare.copyTo(context, p.first, uri) }
                .onSuccess { snackbar.showSnackbar("Fayl telefona saxlanıldı") }
                .onFailure { snackbar.showSnackbar("Saxlanılmadı: ${it.message}") }
        }
        pendingSave = null
    }

    fun doExport(f: ExportFormat) {
        busy = true
        cs.launch {
            runCatching { vm.export(scope, f) }
                .onSuccess { exported = it to f }
                .onFailure { snackbar.showSnackbar("İxrac xətası: ${it.message}") }
            busy = false
        }
    }

    Scaffold(
        topBar = { AppTopBar(session?.name ?: "Nəticə", session?.let { "Sayım tarixi: ${Fmt.dateTime(it.createdAt)}" }, onBack = onBack) },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { pad ->
        LazyColumn(Modifier.fillMaxSize().padding(pad), contentPadding = PaddingValues(12.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatBox("Unikal məhsul", "${stats.uniqueCount}", Modifier.weight(1f))
                    StatBox("Ümumi say", Fmt.qty(stats.totalQty), Modifier.weight(1f))
                    StatBox("Skan sayı", "${stats.scanCount}", Modifier.weight(1f))
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatBox("Ümumi məbləğ", Fmt.money(stats.totalAmount), Modifier.weight(1.4f), color = successColor())
                    StatBox("Tapılmayan", "${stats.unknownCount}", Modifier.weight(1f), color = MaterialTheme.colorScheme.error)
                    StatBox("Sayılmayan", "${(productCount - stats.uniqueCount).coerceAtLeast(0)}", Modifier.weight(1f),
                        color = MaterialTheme.colorScheme.tertiary)
                }
            }
            item {
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
                    Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text("Nəticələri ixrac et", style = MaterialTheme.typography.titleMedium)
                        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                            ExportScope.entries.forEachIndexed { i, s ->
                                SegmentedButton(selected = scope == s, onClick = { scope = s },
                                    shape = SegmentedButtonDefaults.itemShape(i, ExportScope.entries.size)) {
                                    Text(if (s == ExportScope.SCANNED) "Yalnız skan edilənlər" else "Bütün məhsullar", maxLines = 1)
                                }
                            }
                        }
                        Text(scope.title, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Button(onClick = { doExport(ExportFormat.XLSX) }, enabled = !busy, modifier = Modifier.fillMaxWidth().height(56.dp)) {
                            Icon(Icons.Default.TableChart, null); Text("  Excel-ə ixrac et (.xlsx)")
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FilledTonalButton(onClick = { doExport(ExportFormat.CSV) }, enabled = !busy, modifier = Modifier.weight(1f).height(52.dp)) {
                                Icon(Icons.Default.Description, null); Text(" CSV")
                            }
                            FilledTonalButton(onClick = { doExport(ExportFormat.PDF) }, enabled = !busy, modifier = Modifier.weight(1f).height(52.dp)) {
                                Icon(Icons.Default.PictureAsPdf, null); Text(" PDF")
                            }
                        }
                        if (busy) Row(verticalAlignment = Alignment.CenterVertically) {
                            CircularProgressIndicator(Modifier.height(24.dp)); Text("  Fayl hazırlanır…")
                        }
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (session?.status == SessionStatus.COMPLETED) {
                        OutlinedButton(onClick = { vm.resume(); onContinue() }, Modifier.weight(1f)) { Icon(Icons.Default.PlayArrow, null); Text(" Yenidən aç") }
                    } else {
                        OutlinedButton(onClick = onContinue, Modifier.weight(1f)) { Icon(Icons.Default.PlayArrow, null); Text(" Sayıma davam et") }
                    }
                }
            }
            item { Text("Sayılmış məhsullar (${items.size})", style = MaterialTheme.typography.titleMedium) }
            items(items, key = { it.id }) { it ->
                ListItem(
                    headlineContent = { Text(it.name, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    supportingContent = { Text("${it.barcode ?: "barkodsuz"} • ${Fmt.money(it.price)}", fontFamily = FontFamily.Monospace) },
                    trailingContent = {
                        Column(horizontalAlignment = Alignment.End) {
                            Text(Fmt.qty(it.quantity), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium)
                            Text(Fmt.money(it.quantity * it.price), style = MaterialTheme.typography.bodySmall)
                        }
                    },
                )
                HorizontalDivider()
            }
        }
    }

    exported?.let { (file, f) ->
        AlertDialog(
            onDismissRequest = { exported = null },
            title = { Text("Fayl hazırdır") },
            text = { Text("${file.name}\n\nWhatsApp, Telegram, e-poçt və s. ilə paylaşa və ya telefonun yaddaşına saxlaya bilərsiniz.") },
            confirmButton = {
                Button(onClick = { FileShare.share(context, file, f.mime); exported = null }) { Icon(Icons.Default.Share, null); Text(" Paylaş") }
            },
            dismissButton = {
                Row {
                    TextButton(onClick = { pendingSave = file to f; saver.launch(file.name); exported = null }) {
                        Icon(Icons.Default.Save, null); Text(" Saxla")
                    }
                    TextButton(onClick = {
                        if (!FileShare.open(context, file, f.mime)) cs.launch { snackbar.showSnackbar("Faylı açmaq üçün proqram tapılmadı") }
                        exported = null
                    }) { Text("Aç") }
                }
            },
        )
    }
}
