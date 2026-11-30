package az.qiymetcap.ui.importer

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Description
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.FileOpen
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import az.qiymetcap.importer.ColumnMapping
import az.qiymetcap.importer.ForcedMapping
import az.qiymetcap.importer.ParseOutcome
import az.qiymetcap.ui.components.AppCard
import androidx.compose.material.icons.filled.ViewColumn
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.OutlinedButton
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.BigButton
import az.qiymetcap.ui.components.BigOutlinedButton
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.ui.components.IconBubble
import az.qiymetcap.ui.components.Pill
import az.qiymetcap.ui.theme.Blue
import az.qiymetcap.ui.theme.Orange
import az.qiymetcap.ui.theme.RedSoft
import az.qiymetcap.util.Fmt

private val MIME_TYPES = arrayOf(
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
    "text/csv",
    "text/comma-separated-values",
    "application/octet-stream",
    "*/*",
)

@Composable
fun ImportScreen(onBack: () -> Unit, onOpenProducts: () -> Unit, onOpenSettings: () -> Unit) {
    val vm: ImportViewModel = viewModel()
    val state by vm.state.collectAsState()
    val picker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) vm.load(uri)
    }
    val pick = { picker.launch(MIME_TYPES) }

    Scaffold(
        topBar = { AppTopBar("Excel import", onBack = onBack) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Box(Modifier.padding(pad).fillMaxSize()) {
            when (val s = state) {
                ImportUiState.Idle -> IdleContent(pick, onOpenSettings)
                is ImportUiState.Loading -> Column(Modifier.align(Alignment.Center), horizontalAlignment = Alignment.CenterHorizontally) {
                    CircularProgressIndicator()
                    Spacer(Modifier.height(12.dp))
                    Text(s.message, style = MaterialTheme.typography.titleMedium)
                }
                is ImportUiState.Preview -> PreviewContent(s, onCancel = vm::reset, onConfirm = vm::confirm, onRemap = vm::remap)
                is ImportUiState.Done -> DoneContent(s, onOpenProducts, onAgain = { vm.reset() }, onBack = onBack)
                is ImportUiState.Failed -> Column(Modifier.fillMaxSize().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.Center) {
                    IconBubble(Icons.Filled.ErrorOutline, RedSoft, 72)
                    Spacer(Modifier.height(16.dp))
                    Text("Import alınmadı", style = MaterialTheme.typography.titleLarge)
                    Spacer(Modifier.height(8.dp))
                    Text(s.message, textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(20.dp))
                    BigButton("BAŞQA FAYL SEÇ", Icons.Filled.FileOpen, pick)
                    Spacer(Modifier.height(8.dp))
                    BigOutlinedButton("İMPORT PARAMETRLƏRİ", Icons.Filled.Settings, onOpenSettings)
                }
            }
        }
    }
}

@Composable
private fun IdleContent(pick: () -> Unit, onOpenSettings: () -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                IconBubble(Icons.Filled.UploadFile, MaterialTheme.colorScheme.primary, 72)
                Spacer(Modifier.height(12.dp))
                Text("Excel faylından məhsul yüklə", style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Dəstəklənir: .xlsx, .xls, .csv\nİmportdan əvvəl siyahını yoxlaya biləcəksiniz.",
                    textAlign = TextAlign.Center, color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(18.dp))
                BigButton("EXCEL FAYLI SEÇ", Icons.Filled.FileOpen, pick)
            }
        }
        Spacer(Modifier.height(16.dp))
        Text("Fayl nümunəsi", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 4.dp, bottom = 8.dp))
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(12.dp)) {
                val rows = listOf(
                    listOf("Məhsul adı", "Barkod", "Qiymət", "Məhsul kodu", "Kateqoriya"),
                    listOf("Coca-Cola 1L", "4760012345678", "2.50", "CC1", "İçki"),
                    listOf("Fanta 1L", "4760012345679", "2.40", "", "İçki"),
                    listOf("Pepsi 1L", "4760012345680", "2.30", "", ""),
                )
                rows.forEachIndexed { i, r ->
                    Row(
                        Modifier.fillMaxWidth()
                            .background(if (i == 0) MaterialTheme.colorScheme.primaryContainer else Color.Transparent, RoundedCornerShape(6.dp))
                            .padding(vertical = 6.dp, horizontal = 4.dp),
                    ) {
                        r.forEachIndexed { j, c ->
                            Text(
                                c, modifier = Modifier.weight(if (j == 0) 1.5f else if (j == 1) 1.7f else 1f),
                                fontSize = 11.sp, fontWeight = if (i == 0) FontWeight.Bold else FontWeight.Normal,
                                maxLines = 1, overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Tip("Başlıq sətri avtomatik tanınır: \"Məhsul adı\", \"Barkod\", \"Qiymət\", \"Məhsul kodu\", \"Kateqoriya\" (rus/ingilis adları da olar).")
                Tip("Barkod sütununu Excel-də \"Mətn\" (Text) formatında saxlamaq tövsiyə olunur ki, öndəki sıfırlar itməsin.")
                Tip("Qiymət 2.50 və ya 2,50 yazıla bilər.")
                Tip("Eyni barkod bir neçə dəfə varsa, sonuncu sətir götürülür.")
                TextButton(onClick = onOpenSettings) {
                    Icon(Icons.Filled.Settings, null); Spacer(Modifier.width(6.dp)); Text("Import parametrləri (sütunlar)")
                }
            }
        }
    }
}

@Composable
private fun Tip(text: String) {
    Row(Modifier.padding(vertical = 4.dp)) {
        Text("•", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun PreviewContent(p: ImportUiState.Preview, onCancel: () -> Unit, onConfirm: (Boolean) -> Unit, onRemap: (ForcedMapping) -> Unit) {
    var replaceAll by remember { mutableStateOf(false) }
    var showPicker by remember { mutableStateOf(p.rows.isEmpty()) }
    var tab by remember { mutableIntStateOf(0) }
    var confirmReplace by remember { mutableStateOf(false) }
    val o = p.outcome

    Column(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.weight(1f), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (p.rows.isEmpty() || o.errors.size > o.dataRows / 2) item {
                AppCard(Modifier.fillMaxWidth(), containerColor = MaterialTheme.colorScheme.errorContainer) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.WarningAmber, null, tint = MaterialTheme.colorScheme.error)
                            Spacer(Modifier.width(8.dp))
                            Text(
                                if (p.rows.isEmpty()) "Heç bir məhsul tanınmadı" else "Sətirlərin çoxu xətalıdır",
                                fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onErrorContainer,
                            )
                        }
                        Spacer(Modifier.height(6.dp))
                        o.errorSummary.take(3).forEach { (k, n) ->
                            Text("• ${k.title}: $n sətir", color = MaterialTheme.colorScheme.onErrorContainer, fontSize = 14.sp)
                        }
                        Text(
                            "Çox güman ki, sütunlar səhv seçilib. \"Sütunları dəyiş\" ilə Ad, Barkod və Qiymət sütunlarını göstərin.",
                            fontSize = 13.sp, color = MaterialTheme.colorScheme.onErrorContainer, modifier = Modifier.padding(top = 6.dp),
                        )
                        BigButton("SÜTUNLARI SEÇ", Icons.Filled.ViewColumn, { showPicker = true }, modifier = Modifier.padding(top = 10.dp))
                    }
                }
            }
            item {
                AppCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icons.Filled.Description, null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(Modifier.width(8.dp))
                            Text(p.fileName, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            Pill(p.format, MaterialTheme.colorScheme.primary)
                        }
                        Spacer(Modifier.height(4.dp))
                        Text(
                            "Vərəq: ${p.sheetName} • Başlıq: ${o.headerRowNumber?.let { "$it-ci sətir" } ?: "yoxdur"}" +
                                if (o.autoDetected) " (avtomatik)" else "",
                            fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Spacer(Modifier.height(8.dp))
                        ColumnSummary(o)
                        OutlinedButton(onClick = { showPicker = true }, modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) {
                            Icon(Icons.Filled.ViewColumn, null); Spacer(Modifier.width(8.dp)); Text("Sütunları dəyiş")
                        }
                        Spacer(Modifier.height(12.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Stat("Sətir", o.dataRows.toString(), MaterialTheme.colorScheme.onSurface, Modifier.weight(1f))
                            Stat("Yeni", p.newCount.toString(), MaterialTheme.colorScheme.primary, Modifier.weight(1f))
                            Stat("Yenilənən", p.updateCount.toString(), Blue, Modifier.weight(1f))
                        }
                        Spacer(Modifier.height(8.dp))
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Stat("Dəyişməyən", p.sameCount.toString(), MaterialTheme.colorScheme.onSurfaceVariant, Modifier.weight(1f))
                            Stat("Təkrar", o.duplicates.size.toString(), Orange, Modifier.weight(1f))
                            Stat("Xətalı", o.errors.size.toString(), RedSoft, Modifier.weight(1f))
                        }
                    }
                }
            }
            item {
                AppCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(vertical = 8.dp)) {
                        Text("Import rejimi", style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp))
                        ModeRow(!replaceAll, "Yenilə (tövsiyə olunur)", "Köhnə məhsullar silinmir. Yeni barkodlar əlavə olunur, mövcudların adı/qiyməti yenilənir.") { replaceAll = false }
                        ModeRow(replaceAll, "Bütün bazanı əvəz et", "Bazadakı ${p.existingTotal} məhsul silinir, yalnız bu fayldakılar qalır.") { replaceAll = true }
                    }
                }
            }
            item {
                TabRow(selectedTabIndex = tab, containerColor = MaterialTheme.colorScheme.background) {
                    Tab(tab == 0, { tab = 0 }, text = { Text("Məhsullar (${p.rows.size})") })
                    Tab(tab == 1, { tab = 1 }, text = { Text("Xəta (${o.errors.size})") })
                    Tab(tab == 2, { tab = 2 }, text = { Text("Təkrar (${o.duplicates.size})") })
                }
            }
            val limit = 500
            when (tab) {
                0 -> {
                    items(p.rows.take(limit), key = { "r" + it.row.rowNumber }) { r -> PreviewRowItem(r) }
                    if (p.rows.size > limit) item { MoreNote(p.rows.size - limit) }
                }
                1 -> {
                    if (o.errors.isEmpty()) item { Text("Xətalı sətir yoxdur ✓", Modifier.padding(16.dp), color = MaterialTheme.colorScheme.primary) }
                    else item {
                        AppCard(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(12.dp)) {
                                Text("Xəta növləri", fontWeight = FontWeight.Bold)
                                o.errorSummary.forEach { (k, n) -> Text("• ${k.title}: $n", color = RedSoft, fontSize = 14.sp) }
                            }
                        }
                    }
                    items(o.errors.take(limit), key = { "e" + it.rowNumber }) { e ->
                        AppCard(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(12.dp)) {
                                Text("Sətir ${e.rowNumber}: ${e.message}", color = RedSoft, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                                if (e.preview.isNotBlank()) Text(e.preview, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 2)
                            }
                        }
                    }
                    if (o.errors.size > limit) item { MoreNote(o.errors.size - limit) }
                }
                else -> {
                    if (o.duplicates.isEmpty()) item { Text("Təkrar barkod yoxdur ✓", Modifier.padding(16.dp), color = MaterialTheme.colorScheme.primary) }
                    items(o.duplicates.take(limit), key = { "d" + it.barcode }) { d ->
                        AppCard(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(12.dp)) {
                                Text(d.barcode, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.Bold)
                                Text("Sətirlər: ${d.rows.joinToString(", ")} → sonuncu götürülür (${d.keptName})", fontSize = 13.sp, color = Orange)
                            }
                        }
                    }
                }
            }
        }
        // Alt düymələr
        Column(Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface).padding(16.dp)) {
            BigButton(
                if (replaceAll) "BAZANI ƏVƏZ ET (${p.rows.size})" else "İMPORT ET (${p.newCount} yeni, ${p.updateCount} yenilənən)",
                Icons.Filled.CheckCircle,
                { if (replaceAll) confirmReplace = true else onConfirm(false) },
                enabled = p.rows.isNotEmpty(),
                containerColor = if (replaceAll) RedSoft else MaterialTheme.colorScheme.primary,
            )
            TextButton(onClick = onCancel, modifier = Modifier.fillMaxWidth()) { Text("Ləğv et") }
        }
    }
    if (showPicker) {
        ColumnPickerDialog(o, onDismiss = { showPicker = false }, onApply = { showPicker = false; onRemap(it) })
    }
    if (confirmReplace) {
        ConfirmDialog(
            title = "Bütün baza əvəz edilsin?",
            text = "Bazadakı bütün məhsullar silinəcək və yalnız bu fayldakı ${p.rows.size} məhsul qalacaq. Bu əməliyyat geri qaytarılmır. Əvvəlcə backup etməyiniz tövsiyə olunur.",
            confirmText = "Əvəz et",
            destructive = true,
            onConfirm = { confirmReplace = false; onConfirm(true) },
            onDismiss = { confirmReplace = false },
        )
    }
}

@Composable
private fun MoreNote(n: Int) {
    Text("… və daha $n sətir", Modifier.padding(12.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
}

@Composable
private fun ModeRow(selected: Boolean, title: String, subtitle: String, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().selectable(selected, onClick = onClick).padding(horizontal = 8.dp, vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        RadioButton(selected, onClick)
        Column {
            Text(title, fontWeight = FontWeight.Bold)
            Text(subtitle, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun Stat(label: String, value: String, color: Color, modifier: Modifier) {
    Column(
        modifier.background(color.copy(alpha = 0.10f), RoundedCornerShape(14.dp)).padding(vertical = 10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp, color = color)
        Text(label, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@Composable
private fun PreviewRowItem(r: PreviewRow) {
    AppCard(Modifier.fillMaxWidth()) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(r.row.name, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${r.row.barcode}  •  sətir ${r.row.rowNumber}", fontSize = 12.sp, fontFamily = FontFamily.Monospace, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (r.status == RowStatus.UPDATE && r.oldPrice != null && r.oldPrice != r.row.price) {
                    Text("Köhnə qiymət: ${Fmt.price(r.oldPrice)}", fontSize = 12.sp, color = Blue)
                }
            }
            Column(horizontalAlignment = Alignment.End) {
                Text(Fmt.price(r.row.price), fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.primary)
                when (r.status) {
                    RowStatus.NEW -> Pill("YENİ", MaterialTheme.colorScheme.primary)
                    RowStatus.UPDATE -> Pill("YENİLƏNİR", Blue)
                    RowStatus.SAME -> Pill("EYNİ", MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable
private fun DoneContent(d: ImportUiState.Done, onOpenProducts: () -> Unit, onAgain: () -> Unit, onBack: () -> Unit) {
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Spacer(Modifier.height(24.dp))
        IconBubble(Icons.Filled.CheckCircle, MaterialTheme.colorScheme.primary, 88)
        Spacer(Modifier.height(16.dp))
        Text("Import tamamlandı", style = MaterialTheme.typography.headlineSmall)
        Text(d.fileName, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(20.dp))
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                ResultLine("Əlavə edildi", d.result.added, MaterialTheme.colorScheme.primary)
                HorizontalDivider()
                ResultLine("Yeniləndi", d.result.updated, Blue)
                HorizontalDivider()
                ResultLine("Dəyişməyən", d.result.unchanged, MaterialTheme.colorScheme.onSurfaceVariant)
                if (d.replaced) { HorizontalDivider(); ResultLine("Silindi (köhnə)", d.result.deleted, RedSoft) }
                HorizontalDivider()
                ResultLine("Təkrar barkod", d.duplicates, Orange)
                HorizontalDivider()
                ResultLine("Xətalı sətir (atlandı)", d.errors, RedSoft)
            }
        }
        Spacer(Modifier.height(20.dp))
        BigButton("MƏHSULLARA BAX", Icons.Filled.Inventory2, onOpenProducts)
        Spacer(Modifier.height(10.dp))
        BigOutlinedButton("YENİ FAYL İMPORT ET", Icons.Filled.UploadFile, onAgain)
        TextButton(onClick = onBack) { Text("Ana səhifə") }
    }
}

@Composable
private fun ResultLine(label: String, value: Int, color: Color) {
    Row(Modifier.fillMaxWidth().padding(vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(Modifier.size(10.dp).background(color, RoundedCornerShape(5.dp)))
        Spacer(Modifier.width(10.dp))
        Text(label, Modifier.weight(1f))
        Text(value.toString(), fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = color)
    }
}


private fun colTitle(o: ParseOutcome, col: Int, headerRowIndex: Int?): String {
    if (col < 0) return "—"
    val letter = ColumnMapping.colLetter(col)
    val header = headerRowIndex?.let { h -> o.sampleRows.firstOrNull { it.index == h }?.cell(col)?.text }
    val sample = o.sampleRows.firstOrNull { it.index != headerRowIndex && it.cell(col).text.isNotBlank() }?.cell(col)?.text
    val hint = header?.takeIf { it.isNotBlank() } ?: sample ?: ""
    return if (hint.isBlank()) letter else "$letter: ${hint.take(24)}"
}

@Composable
private fun ColumnSummary(o: ParseOutcome) {
    val h = o.headerRowNumber?.minus(1)
    val how = when (o.detection) {
        "başlıq" -> "başlığa görə avtomatik"
        "məzmun" -> "məzmuna görə avtomatik"
        "əl ilə" -> "əl ilə seçilib"
        "parametrlər" -> "parametrlərdən"
        else -> "tanınmadı"
    }
    Text("Sütunlar ($how):", fontSize = 12.sp, fontWeight = FontWeight.Bold)
    listOf("Ad" to o.mapping.name, "Barkod" to o.mapping.barcode, "Qiymət" to o.mapping.price, "Kod" to o.mapping.code, "Kateqoriya" to o.mapping.category)
        .forEach { (label, c) ->
            if (c >= 0 || label in listOf("Ad", "Barkod", "Qiymət")) {
                Text("$label → ${colTitle(o, c, h)}", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
}

@Composable
private fun ColumnPickerDialog(o: ParseOutcome, onDismiss: () -> Unit, onApply: (ForcedMapping) -> Unit) {
    var name by remember { mutableIntStateOf(o.mapping.name) }
    var barcode by remember { mutableIntStateOf(o.mapping.barcode) }
    var price by remember { mutableIntStateOf(o.mapping.price) }
    var code by remember { mutableIntStateOf(o.mapping.code) }
    var category by remember { mutableIntStateOf(o.mapping.category) }
    var header by remember { mutableStateOf(o.headerRowNumber?.minus(1)) }
    val cols = o.columnCount.coerceAtLeast(1)

    androidx.compose.ui.window.Dialog(
        onDismissRequest = onDismiss,
        properties = androidx.compose.ui.window.DialogProperties(usePlatformDefaultWidth = false),
    ) {
        androidx.compose.material3.Surface(
            Modifier.fillMaxWidth().padding(12.dp),
            shape = RoundedCornerShape(24.dp),
            color = MaterialTheme.colorScheme.surface,
        ) {
            Column(Modifier.verticalScroll(rememberScrollState()).padding(16.dp)) {
                Text("Sütunları seçin", style = MaterialTheme.typography.titleLarge)
                Text("Faylın ilk sətirləri:", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(top = 4.dp, bottom = 6.dp))
                // Faylın önizləməsi
                Row(
                    Modifier.fillMaxWidth().horizontalScroll(rememberScrollState())
                        .background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(12.dp)).padding(8.dp),
                ) {
                    Column {
                        Text("#", fontSize = 11.sp, fontWeight = FontWeight.Bold, modifier = Modifier.width(28.dp))
                        o.sampleRows.forEach { r -> Text("${r.index + 1}", fontSize = 11.sp, modifier = Modifier.width(28.dp).height(20.dp)) }
                    }
                    for (c in 0 until cols) {
                        val role = when (c) { name -> "Ad"; barcode -> "Barkod"; price -> "Qiymət"; code -> "Kod"; category -> "Kat."; else -> "" }
                        Column(
                            Modifier.width(110.dp).background(
                                if (role.isNotEmpty()) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f) else Color.Transparent,
                                RoundedCornerShape(6.dp),
                            ).padding(horizontal = 4.dp),
                        ) {
                            Text("${ColumnMapping.colLetter(c)} ${if (role.isNotEmpty()) "· $role" else ""}", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            o.sampleRows.forEach { r ->
                                Text(
                                    r.cell(c).text, fontSize = 11.sp, maxLines = 1, overflow = TextOverflow.Ellipsis,
                                    fontWeight = if (r.index == header) FontWeight.Bold else FontWeight.Normal,
                                    modifier = Modifier.height(20.dp),
                                )
                            }
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
                ColumnSelect("Məhsul adı *", name, cols, false, o, header) { name = it }
                ColumnSelect("Barkod *", barcode, cols, false, o, header) { barcode = it }
                ColumnSelect("Satış qiyməti *", price, cols, false, o, header) { price = it }
                ColumnSelect("Məhsul kodu", code, cols, true, o, header) { code = it }
                ColumnSelect("Kateqoriya", category, cols, true, o, header) { category = it }
                // Başlıq sətri
                var open by remember { mutableStateOf(false) }
                Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Başlıq sətri", Modifier.weight(1f), fontWeight = FontWeight.SemiBold)
                    Box {
                        OutlinedButton(onClick = { open = true }) { Text(header?.let { "${it + 1}-ci sətir" } ?: "Yoxdur") }
                        androidx.compose.material3.DropdownMenu(open, { open = false }) {
                            androidx.compose.material3.DropdownMenuItem(text = { Text("Yoxdur (hamısı məhsuldur)") }, onClick = { header = null; open = false })
                            o.sampleRows.forEach { r ->
                                androidx.compose.material3.DropdownMenuItem(
                                    text = { Text("${r.index + 1}: ${r.cells.take(4).joinToString(" | ") { it.text }.take(40)}") },
                                    onClick = { header = r.index; open = false },
                                )
                            }
                        }
                    }
                }
                val distinct = listOf(name, barcode, price).toSet().size == 3
                if (!distinct) Text("Ad, Barkod və Qiymət fərqli sütunlar olmalıdır", color = MaterialTheme.colorScheme.error, fontSize = 13.sp)
                Spacer(Modifier.height(12.dp))
                BigButton(
                    "TƏTBİQ ET", Icons.Filled.CheckCircle,
                    { onApply(ForcedMapping(ColumnMapping(name, barcode, price, code, category), header)) },
                    enabled = name >= 0 && barcode >= 0 && price >= 0 && distinct,
                )
                TextButton(onClick = onDismiss, modifier = Modifier.fillMaxWidth()) { Text("Ləğv et") }
            }
        }
    }
}

@Composable
private fun ColumnSelect(label: String, value: Int, cols: Int, optional: Boolean, o: ParseOutcome, header: Int?, onSelect: (Int) -> Unit) {
    var open by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth().padding(vertical = 4.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f), fontWeight = FontWeight.SemiBold)
        Box {
            OutlinedButton(onClick = { open = true }, modifier = Modifier.width(190.dp)) {
                Text(colTitle(o, value, header), maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            androidx.compose.material3.DropdownMenu(open, { open = false }) {
                if (optional) androidx.compose.material3.DropdownMenuItem(text = { Text("— (yoxdur)") }, onClick = { onSelect(-1); open = false })
                for (c in 0 until cols) {
                    androidx.compose.material3.DropdownMenuItem(text = { Text(colTitle(o, c, header)) }, onClick = { onSelect(c); open = false })
                }
            }
        }
    }
}
