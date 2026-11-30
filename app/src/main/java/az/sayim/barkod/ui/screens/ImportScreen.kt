package az.sayim.barkod.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.FolderOpen
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material.icons.filled.Warning
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.excel.XlsxWriter
import az.sayim.barkod.importer.Field
import az.sayim.barkod.importer.ImportMode
import az.sayim.barkod.importer.ImportResult
import az.sayim.barkod.importer.ParseResult
import az.sayim.barkod.importer.Preview
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.ui.theme.successColor
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

sealed interface ImportState {
    data object Idle : ImportState
    data class Busy(val text: String, val progress: Float? = null) : ImportState
    data class Mapping(val preview: Preview, val mapping: Map<Field, Int>, val hasHeader: Boolean, val mode: ImportMode) : ImportState
    data class Confirm(val mapping: Mapping, val parsed: ParseResult) : ImportState
    data class Done(val result: ImportResult) : ImportState
    data class Error(val message: String) : ImportState
}

class ImportViewModel(private val c: AppContainer) : ViewModel() {
    val state = MutableStateFlow<ImportState>(ImportState.Idle)

    fun pick(uri: Uri) = viewModelScope.launch {
        state.value = ImportState.Busy("Fayl oxunur…")
        state.value = runCatching {
            val p = c.importer.load(uri)
            val header = p.rows.first()
            val auto = c.importer.autoMap(header)
            // Başlıq tapılmadısa (ilk sətir rəqəmdirsə) başlıqsız fayl kimi qəbul et
            val headerLooksLikeData = header.any { it.number != null } && auto.isEmpty()
            val mapping = if (auto.isEmpty()) defaultMapping(p.columnCount) else auto
            ImportState.Mapping(p, mapping, !headerLooksLikeData, ImportMode.UPSERT)
        }.getOrElse { ImportState.Error("Fayl oxuna bilmədi: ${it.message ?: it.javaClass.simpleName}") }
    }

    private fun defaultMapping(cols: Int): Map<Field, Int> {
        val m = HashMap<Field, Int>()
        Field.entries.forEachIndexed { i, f -> if (i < cols) m[f] = i }
        return m
    }

    fun update(m: ImportState.Mapping) { state.value = m }

    fun parse(m: ImportState.Mapping) = viewModelScope.launch {
        if (m.mapping[Field.BARCODE] == null && m.mapping[Field.NAME] == null) {
            state.value = ImportState.Error("Ən azı Barkod və ya Məhsul adı sütunu seçilməlidir"); return@launch
        }
        state.value = ImportState.Busy("Sətirlər yoxlanılır…")
        state.value = runCatching {
            val parsed = c.importer.parse(m.mapping, m.hasHeader) { n -> state.value = ImportState.Busy("Yoxlanılır: $n sətir…") }
            if (parsed.rows.isEmpty()) ImportState.Error("Faylda import ediləcək sətir tapılmadı")
            else ImportState.Confirm(m, parsed)
        }.getOrElse { ImportState.Error("Xəta: ${it.message}") }
    }

    fun write(cf: ImportState.Confirm) = viewModelScope.launch {
        state.value = ImportState.Busy("Bazaya yazılır…", 0f)
        state.value = runCatching {
            ImportState.Done(c.importer.write(cf.parsed, cf.mapping.mode) { d, t ->
                state.value = ImportState.Busy("Bazaya yazılır: $d / $t", if (t == 0) 1f else d.toFloat() / t)
            })
        }.getOrElse { ImportState.Error("Import xətası: ${it.message}") }
    }

    fun reset() { state.value = ImportState.Idle }
}

@Composable
fun ImportScreen(onBack: () -> Unit, onProducts: () -> Unit) {
    val vm = appViewModel { ImportViewModel(it) }
    val state by vm.state.collectAsStateWithLifecycle()
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri -> uri?.let { vm.pick(it) } }
    val mimes = arrayOf(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel",
        "text/csv", "text/comma-separated-values", "text/plain", "application/octet-stream", "*/*",
    )

    Scaffold(topBar = { AppTopBar("Excel-dən məhsulları yüklə", "xlsx, xls, csv • internetsiz", onBack = onBack) }) { pad ->
        Box(Modifier.fillMaxSize().padding(pad)) {
            when (val s = state) {
                ImportState.Idle -> IdleView { picker.launch(mimes) }
                is ImportState.Busy -> Column(Modifier.fillMaxWidth().padding(32.dp).align(Alignment.Center),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(s.text, style = MaterialTheme.typography.titleMedium)
                    Box(Modifier.height(16.dp))
                    if (s.progress != null) LinearProgressIndicator(progress = { s.progress }, Modifier.fillMaxWidth())
                    else LinearProgressIndicator(Modifier.fillMaxWidth())
                }
                is ImportState.Mapping -> MappingView(s, onChange = vm::update, onNext = { vm.parse(s) }, onCancel = vm::reset)
                is ImportState.Confirm -> {
                    MappingView(s.mapping, onChange = {}, onNext = {}, onCancel = {})
                    ConfirmImportDialog(s, onConfirm = { vm.write(s) }, onCancel = { vm.update(s.mapping) })
                }
                is ImportState.Done -> DoneView(s.result, onProducts = onProducts, onAgain = vm::reset)
                is ImportState.Error -> Column(Modifier.fillMaxWidth().padding(24.dp).align(Alignment.Center),
                    horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Default.ErrorOutline, null, Modifier.size(56.dp), tint = MaterialTheme.colorScheme.error)
                    Text(s.message, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(vertical = 12.dp))
                    Button(onClick = vm::reset) { Text("Yenidən cəhd et") }
                }
            }
        }
    }
}

@Composable
private fun IdleView(onPick: () -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Button(onClick = onPick, modifier = Modifier.fillMaxWidth().height(80.dp), shape = RoundedCornerShape(18.dp)) {
            Icon(Icons.Default.FolderOpen, null, Modifier.size(32.dp))
            Text("  Fayl seç (.xlsx / .xls / .csv)", style = MaterialTheme.typography.titleMedium)
        }
        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text("Gözlənilən format", style = MaterialTheme.typography.titleMedium)
                Text("Barkod | Məhsul adı | Məhsul kodu | Qiymət | (Sistem üzrə miqdar)", style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.SemiBold)
                Text("4761234567890 | Coca-Cola 500ml | CC500 | 1.20", style = MaterialTheme.typography.bodySmall)
                Text("• Sütun adları fərqli olsa, növbəti addımda özünüz seçə bilərsiniz.\n" +
                        "• Barkodlar mətn kimi saxlanılır, baş sıfırlar silinmir.\n" +
                        "• Təkrar barkodlar barədə xəbərdarlıq ediləcək.\n" +
                        "• Bütün proses telefonda, internetsiz aparılır.", style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MappingView(s: ImportState.Mapping, onChange: (ImportState.Mapping) -> Unit, onNext: () -> Unit, onCancel: () -> Unit) {
    val header = s.preview.rows.first()
    val colNames = (0 until s.preview.columnCount).map { i ->
        val h = header.getOrNull(i)?.text?.trim().orEmpty()
        "${XlsxWriter.colName(i)}: " + (if (s.hasHeader && h.isNotEmpty()) h else "sütun ${i + 1}")
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Fayl: ${s.preview.fileName}", style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.selectable(s.hasHeader) { onChange(s.copy(hasHeader = !s.hasHeader)) }) {
            Checkbox(s.hasHeader, { onChange(s.copy(hasHeader = it)) })
            Text("Birinci sətir başlıqdır")
        }
        Text("Sütunları uyğunlaşdırın", style = MaterialTheme.typography.titleMedium)
        Field.entries.forEach { f ->
            var open by remember { mutableStateOf(false) }
            val sel = s.mapping[f]
            ExposedDropdownMenuBox(expanded = open, onExpandedChange = { open = it }) {
                OutlinedTextField(
                    value = sel?.let { colNames.getOrNull(it) } ?: "— seçilməyib —", onValueChange = {}, readOnly = true,
                    label = { Text(f.title + if (f.required) " *" else "") },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(open) },
                    modifier = Modifier.fillMaxWidth().menuAnchor(MenuAnchorType.PrimaryNotEditable),
                )
                ExposedDropdownMenu(expanded = open, onDismissRequest = { open = false }) {
                    DropdownMenuItem({ Text("— seçilməyib —") }, { onChange(s.copy(mapping = s.mapping - f)); open = false })
                    colNames.forEachIndexed { i, n ->
                        DropdownMenuItem({ Text(n) }, { onChange(s.copy(mapping = s.mapping + (f to i))); open = false })
                    }
                }
            }
        }
        Text("İmport rejimi", style = MaterialTheme.typography.titleMedium)
        ImportMode.entries.forEach { m ->
            Row(Modifier.fillMaxWidth().selectable(s.mode == m) { onChange(s.copy(mode = m)) }.padding(vertical = 2.dp),
                verticalAlignment = Alignment.CenterVertically) {
                RadioButton(s.mode == m, { onChange(s.copy(mode = m)) })
                Column {
                    Text(m.title, fontWeight = FontWeight.SemiBold)
                    Text(m.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Text("Önizləmə", style = MaterialTheme.typography.titleMedium)
        PreviewTable(s)
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            OutlinedButton(onClick = onCancel, Modifier.weight(1f).height(52.dp)) { Text("Ləğv et") }
            Button(onClick = onNext, Modifier.weight(1f).height(52.dp)) { Icon(Icons.Default.UploadFile, null); Text(" Davam et") }
        }
    }
}

@Composable
private fun PreviewTable(s: ImportState.Mapping) {
    val rows = s.preview.rows.drop(if (s.hasHeader) 1 else 0).take(8)
    val fields = Field.entries.filter { s.mapping[it] != null }
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.horizontalScroll(rememberScrollState()).padding(8.dp)) {
            Row { fields.forEach { Text(it.title, Modifier.width(140.dp).padding(4.dp), fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium) } }
            HorizontalDivider()
            rows.forEach { r ->
                Row {
                    fields.forEach { f ->
                        Text(r.getOrNull(s.mapping[f]!!)?.text ?: "", Modifier.width(140.dp).padding(4.dp),
                            maxLines = 1, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}

@Composable
private fun ConfirmImportDialog(s: ImportState.Confirm, onConfirm: () -> Unit, onCancel: () -> Unit) {
    val p = s.parsed
    val dups = p.duplicateBarcodes
    AlertDialog(
        onDismissRequest = onCancel,
        icon = { Icon(if (dups.isEmpty()) Icons.Default.CheckCircle else Icons.Default.Warning, null) },
        title = { Text(if (dups.isEmpty()) "İmporta hazırdır" else "Təkrar barkodlar var!") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Oxunan sətir: ${p.rows.size}")
                if (p.emptyBarcode > 0) Text("Barkodsuz məhsul: ${p.emptyBarcode} (sonra barkod təyin edə bilərsiniz)")
                if (p.skipped > 0) Text("Boş sətir ötürüldü: ${p.skipped}")
                Text("Rejim: ${s.mapping.mode.title}")
                if (dups.isNotEmpty()) {
                    Text("Faylda ${dups.size} barkod təkrarlanır. Hər barkod üçün sonuncu sətir götürüləcək:",
                        color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp))
                    dups.entries.take(15).forEach { (k, v) -> Text("• $k — $v dəfə", style = MaterialTheme.typography.bodySmall) }
                    if (dups.size > 15) Text("… və daha ${dups.size - 15}", style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = { Button(onClick = onConfirm) { Text("İmport et") } },
        dismissButton = { TextButton(onClick = onCancel) { Text("Geri") } },
    )
}

@Composable
private fun DoneView(r: ImportResult, onProducts: () -> Unit, onAgain: () -> Unit) {
    Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
        Icon(Icons.Default.CheckCircle, null, Modifier.size(72.dp), tint = successColor())
        Text("İmport uğurla tamamlandı", style = MaterialTheme.typography.headlineSmall, modifier = Modifier.padding(vertical = 12.dp))
        Text("Əlavə edildi: ${Fmt.qty(r.added.toDouble())} məhsul", style = MaterialTheme.typography.titleMedium)
        if (r.updated > 0) Text("Yeniləndi: ${Fmt.qty(r.updated.toDouble())}")
        if (r.skippedExisting > 0) Text("Mövcud olduğu üçün ötürüldü: ${r.skippedExisting}")
        if (r.withoutBarcode > 0) Text("Barkodsuz: ${r.withoutBarcode}")
        if (r.duplicates > 0) Text("Təkrar barkod: ${r.duplicates}", color = MaterialTheme.colorScheme.error)
        Box(Modifier.height(24.dp))
        Button(onClick = onProducts, Modifier.fillMaxWidth().height(52.dp)) { Text("Məhsullara bax") }
        TextButton(onClick = onAgain) { Text("Başqa fayl import et") }
    }
}
