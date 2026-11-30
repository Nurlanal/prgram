package az.sayim.barkod.ui.screens

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Sort
import androidx.compose.material.icons.automirrored.filled.Undo
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.AddBox
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.ErrorOutline
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.Keyboard
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Pause
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.RestartAlt
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.VideocamOff
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.ListItem
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import az.sayim.barkod.data.db.CountItemEntity
import az.sayim.barkod.data.db.EventType
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.db.ScanEventEntity
import az.sayim.barkod.data.db.ScanSource
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.data.db.UnknownBarcodeEntity
import az.sayim.barkod.data.repo.AppSettings
import az.sayim.barkod.data.repo.ScanResult
import az.sayim.barkod.scanner.CameraScanGate
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.BarcodeImage
import az.sayim.barkod.ui.components.AutoFocus
import az.sayim.barkod.ui.components.CameraPermissionBox
import az.sayim.barkod.ui.components.CameraPreview
import az.sayim.barkod.ui.components.ConfirmDialog
import az.sayim.barkod.ui.components.EmptyState
import az.sayim.barkod.ui.components.ProductDialog
import az.sayim.barkod.ui.components.StatBox
import az.sayim.barkod.ui.components.TextInputDialog
import az.sayim.barkod.ui.components.TorchButton
import az.sayim.barkod.ui.components.appContainer
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.ui.components.rememberCameraPermission
import az.sayim.barkod.ui.theme.Warning
import az.sayim.barkod.ui.theme.successColor
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.flow.first

private sealed interface CountDialog {
    data object Manual : CountDialog
    data object Search : CountDialog
    data object Rename : CountDialog
    data object Complete : CountDialog
    data object ResetAll : CountDialog
    data object MoveToPrint : CountDialog
    data class EditProduct(val product: ProductEntity) : CountDialog
    data class Qty(val item: CountItemEntity) : CountDialog
    data class Create(val barcode: String) : CountDialog
}

@Composable
fun CountScreen(sessionId: Long, onBack: () -> Unit, onResult: () -> Unit, onPrint: () -> Unit = {}) {
    val container = appContainer()
    val vm = appViewModel(key = "count_$sessionId") { CountViewModel(it, sessionId) }
    val settings by container.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val session by vm.session.collectAsStateWithLifecycle()
    val stats by vm.stats.collectAsStateWithLifecycle()
    val items by vm.items.collectAsStateWithLifecycle()
    val unknown by vm.unknown.collectAsStateWithLifecycle()
    val events by vm.events.collectAsStateWithLifecycle()
    val last by vm.last.collectAsStateWithLifecycle()
    val canUndo by vm.canUndo.collectAsStateWithLifecycle()
    val query by vm.query.collectAsStateWithLifecycle()
    val sort by vm.sort.collectAsStateWithLifecycle()

    val snackbar = remember { SnackbarHostState() }
    var dialog by remember { mutableStateOf<CountDialog?>(null) }
    var searchFocused by remember { mutableStateOf(false) }
    var cameraOn by remember { mutableStateOf(settings.cameraOnStart) }
    var torch by remember { mutableStateOf(false) }
    var tab by remember { mutableIntStateOf(0) }
    val (camGranted, requestCam) = rememberCameraPermission()
    val active = session?.status == SessionStatus.ACTIVE
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    // Saxlanmış ayara görə kamera vəziyyəti (ilk yükləmədə)
    LaunchedEffect(Unit) {
        val st = container.settings.settings.first()
        cameraOn = st.cameraOnStart
        if (st.cameraOnStart && !camGranted) requestCam()
    }
    LaunchedEffect(Unit) { vm.messages.collect { snackbar.currentSnackbarData?.dismiss(); snackbar.showSnackbar(it) } }

    // --- Bluetooth / USB scanner ---
    val hw = container.hardwareScanner
    LaunchedEffect(dialog, searchFocused) { hw.enabled = dialog == null && !searchFocused }
    DisposableEffect(Unit) { onDispose { hw.enabled = false } }
    LaunchedEffect(Unit) { hw.scans.collect { vm.onScan(it, ScanSource.SCANNER) } }

    // --- Terminal broadcast intent (Zebra DataWedge, Honeywell, Urovo, Newland ...) ---
    DisposableEffect(settings.broadcastAction, settings.broadcastExtra) {
        val action = settings.broadcastAction
        if (action.isBlank()) return@DisposableEffect onDispose { }
        val keys = listOf(settings.broadcastExtra, "com.symbol.datawedge.data_string", "barcode_string", "barcodeData",
            "SCAN_BARCODE1", "data", "barcode", "scannerdata", "decode_rslt", "value").filter { it.isNotBlank() }
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context?, intent: Intent?) {
                val ex = intent?.extras ?: return
                val v = keys.firstNotNullOfOrNull { k -> ex.getString(k) }
                    ?: keys.firstNotNullOfOrNull { k -> ex.getByteArray(k)?.let { String(it) } }
                if (v != null) vm.onScan(v, ScanSource.SCANNER)
            }
        }
        ContextCompat.registerReceiver(context, receiver, IntentFilter(action), ContextCompat.RECEIVER_EXPORTED)
        onDispose { runCatching { context.unregisterReceiver(receiver) } }
    }

    val view = LocalView.current
    DisposableEffect(settings.keepScreenOn) {
        view.keepScreenOn = settings.keepScreenOn
        onDispose { view.keepScreenOn = false }
    }

    val gate = remember { CameraScanGate() }
    gate.repeatMs = settings.cameraRepeatMs.toLong()
    gate.doubleCheck = settings.cameraDoubleCheck

    // skan zamanı çərçivənin rəngi qısa müddət yanır
    var flash by remember { mutableStateOf<Color?>(null) }
    val ok = successColor()
    val err = MaterialTheme.colorScheme.error
    LaunchedEffect(last?.seq) {
        val l = last ?: return@LaunchedEffect
        flash = if (l.result is ScanResult.Found) ok else err
        delay(350); flash = null
    }

    var menu by remember { mutableStateOf(false) }
    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            AppTopBar(
                title = session?.name ?: "Sayım",
                subtitle = when (session?.status) {
                    SessionStatus.PAUSED -> "Dayandırılıb"
                    SessionStatus.COMPLETED -> "Tamamlanıb"
                    else -> "Aktiv • scanner hazırdır"
                },
                onBack = onBack,
                actions = {
                    IconButton(onClick = { vm.undo() }, enabled = canUndo) { Icon(Icons.AutoMirrored.Filled.Undo, "Geri al") }
                    if (session?.status == SessionStatus.ACTIVE) IconButton(onClick = { vm.pause() }) { Icon(Icons.Default.Pause, "Dayandır") }
                    else IconButton(onClick = { vm.resume() }) { Icon(Icons.Default.PlayArrow, "Davam et") }
                    Box {
                        IconButton(onClick = { menu = true }) { Icon(Icons.Default.MoreVert, "Menyu") }
                        DropdownMenu(menu, { menu = false }) {
                            DropdownMenuItem({ Text("Adı dəyiş") }, { menu = false; dialog = CountDialog.Rename }, leadingIcon = { Icon(Icons.Default.Edit, null) })
                            DropdownMenuItem({ Text("Qiymət çapına köçür") }, { menu = false; dialog = CountDialog.MoveToPrint }, leadingIcon = { Icon(Icons.Default.LocalOffer, null) })
                            DropdownMenuItem({ Text("Qiymət çapı bölməsi") }, { menu = false; onPrint() }, leadingIcon = { Icon(Icons.Default.Print, null) })
                            DropdownMenuItem({ Text("Nəticə və ixrac") }, { menu = false; onResult() }, leadingIcon = { Icon(Icons.Default.FileDownload, null) })
                            DropdownMenuItem({ Text("Bütün sayları sıfırla") }, { menu = false; dialog = CountDialog.ResetAll }, leadingIcon = { Icon(Icons.Default.RestartAlt, null) })
                            if (session?.status != SessionStatus.COMPLETED)
                                DropdownMenuItem({ Text("Sayımı tamamla") }, { menu = false; dialog = CountDialog.Complete }, leadingIcon = { Icon(Icons.Default.DoneAll, null) })
                        }
                    }
                },
            )
        },
    ) { pad ->
        BoxWithConstraints(Modifier.fillMaxSize().padding(pad)) {
            val wide = maxWidth >= 720.dp
            val tall = maxHeight >= 640.dp
            val camHeight = if (wide) 300.dp else if (tall) 210.dp else 160.dp

            val scanPanel: @Composable ColumnScope.() -> Unit = {
                if (session?.status != SessionStatus.ACTIVE) StatusBanner(session?.status, onResume = { vm.resume() })
                if (cameraOn && active) {
                    Box(Modifier.fillMaxWidth().height(camHeight)) {
                        if (camGranted) {
                            CameraPreview(Modifier.fillMaxSize(), torch, flash) { v ->
                                if (dialog == null && gate.offer(v, System.currentTimeMillis())) vm.onScan(v!!, ScanSource.CAMERA)
                            }
                            Row(Modifier.align(Alignment.TopEnd).padding(8.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                TorchButton(torch, { torch = !torch })
                                FilledTonalIconButton(onClick = { cameraOn = false; torch = false }) { Icon(Icons.Default.VideocamOff, "Kameranı bağla") }
                            }
                        } else CameraPermissionBox(Modifier.fillMaxSize(), requestCam)
                    }
                }
                LastScanCard(last, onCreate = { dialog = CountDialog.Create(it) })
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    BigAction("Geri al", Icons.AutoMirrored.Filled.Undo, Modifier.weight(1f), enabled = canUndo) { vm.undo() }
                    BigAction("Əl ilə", Icons.Default.Keyboard, Modifier.weight(1f)) { dialog = CountDialog.Manual }
                    BigAction("Axtar", Icons.Default.Search, Modifier.weight(1f)) { dialog = CountDialog.Search }
                    BigAction(if (cameraOn) "Kamera ✓" else "Kamera", Icons.Default.CameraAlt, Modifier.weight(1f)) {
                        if (!cameraOn && !camGranted) requestCam(); cameraOn = !cameraOn; if (!cameraOn) torch = false
                    }
                }
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatBox("Unikal", "${stats.uniqueCount}", Modifier.weight(1f))
                    StatBox("Ümumi say", Fmt.qty(stats.totalQty), Modifier.weight(1f))
                    StatBox("Skan", "${stats.scanCount}", Modifier.weight(1f))
                    StatBox("Məbləğ", Fmt.money(stats.totalAmount), Modifier.weight(1.3f), color = successColor())
                }
            }

            val listPanel: @Composable ColumnScope.() -> Unit = {
                PrimaryTabRow(selectedTabIndex = tab) {
                    Tab(tab == 0, { tab = 0 }, text = { Text("Siyahı (${items.size})") })
                    Tab(tab == 1, { tab = 1 }, text = {
                        BadgedBox(badge = { if (unknown.isNotEmpty()) Badge { Text("${unknown.size}") } }) { Text("Tapılmayan") }
                    })
                    Tab(tab == 2, { tab = 2 }, text = { Text("Tarixçə") })
                }
                when (tab) {
                    0 -> ItemsTab(items, query, sort, (last?.result as? ScanResult.Found)?.product?.id,
                        onQuery = { vm.query.value = it }, onSort = { vm.sort.value = it },
                        onFocus = { searchFocused = it },
                        onInc = vm::inc, onDec = vm::dec, onOpen = { dialog = CountDialog.Qty(it) })
                    1 -> UnknownTab(unknown, onCreate = { dialog = CountDialog.Create(it) }, onDelete = { vm.deleteUnknown(it) })
                    else -> HistoryTab(events)
                }
            }

            if (wide) {
                Row(Modifier.fillMaxSize().padding(12.dp), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    Column(Modifier.weight(0.45f).fillMaxHeight(), verticalArrangement = Arrangement.spacedBy(10.dp), content = scanPanel)
                    Column(Modifier.weight(0.55f).fillMaxHeight(), content = listPanel)
                }
            } else {
                Column(Modifier.fillMaxSize()) {
                    Column(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), content = scanPanel)
                    Column(Modifier.weight(1f), content = listPanel)
                }
            }
        }
    }

    when (val d = dialog) {
        CountDialog.Manual -> ManualEntryDialog(onSubmit = { vm.onScan(it, ScanSource.MANUAL) }, onDismiss = { dialog = null })
        CountDialog.Search -> SearchProductDialog(search = vm::search, onPick = { vm.addProduct(it) }, onDismiss = { dialog = null })
        CountDialog.Rename -> TextInputDialog("Sayımın adı", session?.name ?: "", "Ad", onConfirm = { vm.rename(it) }, onDismiss = { dialog = null })
        CountDialog.Complete -> ConfirmDialog("Sayımı tamamla",
            "Sayım tamamlanmış kimi qeyd olunacaq. Sonra nəticələri Excel-ə ixrac edə bilərsiniz. Lazım olsa, yenidən aça bilərsiniz.",
            confirm = "Tamamla", onConfirm = { vm.complete(); onResult() }, onDismiss = { dialog = null })
        CountDialog.ResetAll -> ConfirmDialog("Bütün sayları sıfırla", "Bu sayımdakı bütün məhsulların miqdarı 0 olacaq. Davam edilsin?",
            confirm = "Sıfırla", danger = true, onConfirm = { vm.resetAll() }, onDismiss = { dialog = null })
        is CountDialog.Qty -> QuantityDialog(d.item, onSet = { vm.setQty(d.item, it) }, onDelete = { vm.remove(d.item) },
            onPrint = { vm.addToPrint(d.item) },
            onEdit = { scope.launch { vm.product(d.item.productId)?.let { dialog = CountDialog.EditProduct(it) } } },
            onDismiss = { if (dialog is CountDialog.Qty) dialog = null })
        is CountDialog.EditProduct -> ProductDialog(initial = d.product, onSave = { vm.saveProduct(it) }, onDismiss = { dialog = null })
        CountDialog.MoveToPrint -> MoveToPrintDialog(items.size, onConfirm = { q, r -> vm.moveToPrint(q, r); onPrint() }, onDismiss = { dialog = null })
        is CountDialog.Create -> ProductDialog(initial = null, presetBarcode = d.barcode, title = "Barkoddan məhsul yarat",
            lockBarcode = true, onSave = { vm.createProduct(it) }, onDismiss = { dialog = null })
        null -> {}
    }
}

@Composable
private fun StatusBanner(status: String?, onResume: () -> Unit) {
    Surface(shape = RoundedCornerShape(12.dp), color = Warning.copy(alpha = 0.18f), modifier = Modifier.fillMaxWidth()) {
        Row(Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
            Text(if (status == SessionStatus.COMPLETED) "Sayım tamamlanıb. Skan etmək üçün yenidən açın."
                else "Sayım dayandırılıb. Skanlar qəbul edilmir.", Modifier.weight(1f))
            Button(onClick = onResume) { Icon(Icons.Default.PlayArrow, null); Text(if (status == SessionStatus.COMPLETED) "Yenidən aç" else "Davam et") }
        }
    }
}

@Composable
private fun BigAction(label: String, icon: androidx.compose.ui.graphics.vector.ImageVector, modifier: Modifier, enabled: Boolean = true, onClick: () -> Unit) {
    FilledTonalButton(onClick = onClick, modifier = modifier.height(56.dp), enabled = enabled,
        shape = RoundedCornerShape(14.dp), contentPadding = androidx.compose.foundation.layout.PaddingValues(4.dp)) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, null, Modifier.size(22.dp))
            Text(label, fontSize = 12.sp, maxLines = 1)
        }
    }
}

@Composable
private fun LastScanCard(last: LastScan?, onCreate: (String) -> Unit) {
    val r = last?.result
    val okC = successColor()
    val (bg, border) = when (r) {
        is ScanResult.Found -> okC.copy(alpha = 0.12f) to okC
        is ScanResult.NotFound -> MaterialTheme.colorScheme.errorContainer to MaterialTheme.colorScheme.error
        else -> MaterialTheme.colorScheme.surfaceContainerHigh to MaterialTheme.colorScheme.outlineVariant
    }
    Box(Modifier.fillMaxWidth().heightIn(min = 84.dp).background(bg, RoundedCornerShape(16.dp)).border(2.dp, border, RoundedCornerShape(16.dp)).padding(12.dp)) {
        when (r) {
            is ScanResult.Found -> Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.CheckCircle, null, tint = okC, modifier = Modifier.size(32.dp))
                Column(Modifier.weight(1f).padding(horizontal = 10.dp)) {
                    Text(r.product.name, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("Kod: ${r.product.code.ifEmpty { "—" }}  •  Qiymət: ${Fmt.money(r.product.price)}",
                        style = MaterialTheme.typography.bodySmall)
                    r.product.barcode?.let { BarcodeImage(it, Modifier.padding(top = 4.dp).widthIn(max = 220.dp).fillMaxWidth(), barHeight = 30.dp) }
                }
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(Fmt.qty(r.quantity), fontSize = 34.sp, fontWeight = FontWeight.Bold, color = okC)
                    Text("ədəd", style = MaterialTheme.typography.labelSmall)
                }
            }
            is ScanResult.NotFound -> Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.ErrorOutline, null, tint = MaterialTheme.colorScheme.error, modifier = Modifier.size(32.dp))
                Column(Modifier.weight(1f).padding(horizontal = 10.dp)) {
                    Text("Bu barkod bazada yoxdur", style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.error)
                    Text(r.barcode, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.bodyMedium)
                    Text("Tapılmayanlar siyahısına əlavə edildi (${r.times}×)", style = MaterialTheme.typography.bodySmall)
                }
                OutlinedButton(onClick = { onCreate(r.barcode) }) { Text("Məhsul yarat") }
            }
            else -> Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.align(Alignment.CenterStart)) {
                Icon(Icons.Default.QrCodeScanner, null, Modifier.size(32.dp), tint = MaterialTheme.colorScheme.primary)
                Column(Modifier.padding(horizontal = 10.dp)) {
                    Text("Barkodu skan edin", style = MaterialTheme.typography.titleMedium)
                    Text("Kamera, Bluetooth və ya USB scanner hazırdır", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}

@Composable
private fun ColumnScope.ItemsTab(
    items: List<CountItemEntity>, query: String, sort: SortMode, highlightId: Long?,
    onQuery: (String) -> Unit, onSort: (SortMode) -> Unit, onFocus: (Boolean) -> Unit,
    onInc: (CountItemEntity) -> Unit, onDec: (CountItemEntity) -> Unit, onOpen: (CountItemEntity) -> Unit,
) {
    val focus = LocalFocusManager.current
    var sortMenu by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        OutlinedTextField(
            value = query, onValueChange = onQuery, singleLine = true, placeholder = { Text("Siyahıda axtar") },
            leadingIcon = { Icon(Icons.Default.Search, null) },
            trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { onQuery("") }) { Icon(Icons.Default.Clear, "Təmizlə") } },
            modifier = Modifier.weight(1f).onFocusChanged { onFocus(it.isFocused) },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { focus.clearFocus() }),
        )
        Box {
            IconButton(onClick = { sortMenu = true }) { Icon(Icons.AutoMirrored.Filled.Sort, "Sırala") }
            DropdownMenu(sortMenu, { sortMenu = false }) {
                SortMode.entries.forEach { m ->
                    DropdownMenuItem({ Text((if (m == sort) "✓ " else "   ") + m.title) }, { onSort(m); sortMenu = false })
                }
            }
        }
    }
    if (items.isEmpty()) {
        EmptyState(Icons.Default.QrCodeScanner, if (query.isEmpty()) "Hələ heç nə skan edilməyib" else "Nəticə tapılmadı",
            if (query.isEmpty()) "Barkodu skan etdikdə məhsul burada görünəcək" else null, Modifier.weight(1f))
        return
    }
    val state = rememberLazyListState()
    LaunchedEffect(highlightId, sort) { if (sort == SortMode.RECENT && highlightId != null) state.scrollToItem(0) }
    LazyColumn(Modifier.weight(1f), state = state,
        contentPadding = androidx.compose.foundation.layout.PaddingValues(horizontal = 12.dp, vertical = 4.dp),
        verticalArrangement = Arrangement.spacedBy(6.dp)) {
        items(items, key = { it.id }) { item -> CountRow(item, item.productId == highlightId, onInc, onDec, onOpen) }
    }
}

@Composable
private fun CountRow(item: CountItemEntity, highlight: Boolean, onInc: (CountItemEntity) -> Unit,
                     onDec: (CountItemEntity) -> Unit, onOpen: (CountItemEntity) -> Unit) {
    val okC = successColor()
    Card(
        onClick = { onOpen(item) },
        shape = RoundedCornerShape(14.dp),
        colors = CardDefaults.cardColors(containerColor = if (highlight) okC.copy(alpha = 0.14f) else MaterialTheme.colorScheme.surface),
        border = if (highlight) androidx.compose.foundation.BorderStroke(2.dp, okC) else null,
    ) {
        Row(Modifier.padding(start = 12.dp, top = 8.dp, bottom = 8.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text(item.name, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                Text("${item.barcode ?: "barkodsuz"}${if (item.code.isNotEmpty()) "  •  " + item.code else ""}",
                    style = MaterialTheme.typography.bodySmall, fontFamily = FontFamily.Monospace,
                    color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${Fmt.money(item.price)} × ${Fmt.qty(item.quantity)} = ${Fmt.money(item.price * item.quantity)}",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            FilledTonalIconButton(onClick = { onDec(item) }, modifier = Modifier.size(44.dp)) { Icon(Icons.Default.Remove, "Azalt") }
            Text(Fmt.qty(item.quantity), Modifier.widthIn(min = 52.dp).padding(horizontal = 4.dp).clickable { onOpen(item) },
                fontSize = 22.sp, fontWeight = FontWeight.Bold, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
            FilledTonalIconButton(onClick = { onInc(item) }, modifier = Modifier.size(44.dp)) { Icon(Icons.Default.Add, "Artır") }
        }
    }
}

@Composable
private fun ColumnScope.UnknownTab(list: List<UnknownBarcodeEntity>, onCreate: (String) -> Unit, onDelete: (String) -> Unit) {
    if (list.isEmpty()) {
        EmptyState(Icons.Default.CheckCircle, "Tapılmayan barkod yoxdur", "Bazada olmayan barkodlar burada saxlanılır", Modifier.weight(1f))
        return
    }
    LazyColumn(Modifier.weight(1f)) {
        items(list, key = { it.id }) { u ->
            ListItem(
                headlineContent = { Text(u.barcode, fontFamily = FontFamily.Monospace, fontWeight = FontWeight.SemiBold) },
                supportingContent = { Text("${u.count} dəfə skan edilib • son: ${Fmt.time(u.lastAt)}") },
                trailingContent = {
                    Row {
                        IconButton(onClick = { onCreate(u.barcode) }) { Icon(Icons.Default.AddBox, "Məhsul yarat", tint = MaterialTheme.colorScheme.primary) }
                        IconButton(onClick = { onDelete(u.barcode) }) { Icon(Icons.Default.Delete, "Sil") }
                    }
                },
            )
            HorizontalDivider()
        }
    }
}

@Composable
private fun ColumnScope.HistoryTab(events: List<ScanEventEntity>) {
    if (events.isEmpty()) {
        EmptyState(Icons.Default.QrCodeScanner, "Tarixçə boşdur", null, Modifier.weight(1f)); return
    }
    LazyColumn(Modifier.weight(1f)) {
        items(events, key = { it.id }) { e ->
            val src = when (e.source) {
                ScanSource.CAMERA -> "Kamera"; ScanSource.SCANNER -> "Scanner"; ScanSource.MANUAL -> "Əl ilə"
                ScanSource.SEARCH -> "Axtarış"; else -> "Düzəliş"
            }
            val color = when (e.type) {
                EventType.UNKNOWN -> MaterialTheme.colorScheme.error
                EventType.ADJUST -> Warning
                else -> successColor()
            }
            ListItem(
                overlineContent = { Text("${Fmt.time(e.timestamp)} • $src") },
                headlineContent = {
                    Text(if (e.type == EventType.UNKNOWN) "Tapılmadı: ${e.barcode}" else e.name, maxLines = 1, overflow = TextOverflow.Ellipsis)
                },
                supportingContent = { if (e.type != EventType.UNKNOWN) Text(e.barcode ?: "", fontFamily = FontFamily.Monospace) },
                trailingContent = {
                    Text((if (e.delta > 0) "+" else "") + Fmt.qty(e.delta), color = color, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                },
            )
            HorizontalDivider()
        }
    }
}

@Composable
private fun ManualEntryDialog(onSubmit: (String) -> Unit, onDismiss: () -> Unit) {
    var text by remember { mutableStateOf("") }
    var numeric by remember { mutableStateOf(true) }
    var count by remember { mutableIntStateOf(0) }
    val fr = remember { FocusRequester() }
    AutoFocus(fr, numeric)
    fun submit() { if (text.isNotBlank()) { onSubmit(text.trim()); text = ""; count++ } }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Barkodu əl ilə daxil et") },
        text = {
            Column {
                OutlinedTextField(
                    value = text, onValueChange = { text = it }, singleLine = true, label = { Text("Barkod") },
                    modifier = Modifier.fillMaxWidth().focusRequester(fr),
                    textStyle = MaterialTheme.typography.titleLarge.copy(fontFamily = FontFamily.Monospace),
                    trailingIcon = {
                        TextButton(onClick = { numeric = !numeric }) { Text(if (numeric) "ABC" else "123") }
                    },
                    keyboardOptions = KeyboardOptions(keyboardType = if (numeric) KeyboardType.Number else KeyboardType.Ascii, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { submit() }),
                )
                if (count > 0) Text("$count barkod əlavə edildi", style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 6.dp))
            }
        },
        confirmButton = { Button(onClick = { submit() }) { Text("Əlavə et (+1)") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Bağla") } },
    )
}

@Composable
private fun SearchProductDialog(search: suspend (String) -> List<ProductEntity>, onPick: (ProductEntity) -> Unit, onDismiss: () -> Unit) {
    var q by remember { mutableStateOf("") }
    var results by remember { mutableStateOf<List<ProductEntity>>(emptyList()) }
    var added by remember { mutableStateOf<String?>(null) }
    val fr = remember { FocusRequester() }
    AutoFocus(fr)
    LaunchedEffect(q) { delay(200); results = search(q) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Məhsul axtar") },
        text = {
            Column {
                OutlinedTextField(value = q, onValueChange = { q = it }, singleLine = true,
                    placeholder = { Text("Ad, barkod və ya kod") }, leadingIcon = { Icon(Icons.Default.Search, null) },
                    modifier = Modifier.fillMaxWidth().focusRequester(fr))
                added?.let { Text("+1: $it", color = successColor(), style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp)) }
                Spacer(Modifier.height(6.dp))
                LazyColumn(Modifier.fillMaxWidth().height(340.dp)) {
                    items(results, key = { it.id }) { p ->
                        ListItem(
                            modifier = Modifier.clickable { onPick(p); added = p.name },
                            headlineContent = { Text(p.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                            supportingContent = { Text("${p.barcode ?: "barkodsuz"} • ${p.code} • ${Fmt.money(p.price)}", fontFamily = FontFamily.Monospace) },
                            trailingContent = { Icon(Icons.Default.Add, "Əlavə et") },
                        )
                        HorizontalDivider()
                    }
                }
            }
        },
        confirmButton = { TextButton(onClick = onDismiss) { Text("Bağla") } },
    )
}

@Composable
private fun QuantityDialog(item: CountItemEntity, onSet: (Double) -> Unit, onDelete: () -> Unit, onPrint: () -> Unit, onEdit: () -> Unit, onDismiss: () -> Unit) {
    var text by remember { mutableStateOf(Fmt.qty(item.quantity).replace(",", "")) }
    val fr = remember { FocusRequester() }
    AutoFocus(fr)
    fun save() { Fmt.parseNumber(text)?.let { onSet(it) }; onDismiss() }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(item.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("${item.barcode ?: "barkodsuz"} • ${item.code}", fontFamily = FontFamily.Monospace)
                Text("Skan sayı: ${item.scanCount} • Son: ${Fmt.dateTime(item.lastScanAt)}", style = MaterialTheme.typography.bodySmall)
                OutlinedTextField(value = text, onValueChange = { text = it }, singleLine = true, label = { Text("Faktiki say") },
                    modifier = Modifier.fillMaxWidth().focusRequester(fr),
                    textStyle = MaterialTheme.typography.headlineSmall,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done),
                    keyboardActions = KeyboardActions(onDone = { save() }))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { onSet(0.0); onDismiss() }) { Icon(Icons.Default.RestartAlt, null); Text("Sıfırla") }
                    OutlinedButton(onClick = { onDelete(); onDismiss() }) {
                        Icon(Icons.Default.Delete, null, tint = MaterialTheme.colorScheme.error)
                        Text("Sil", color = MaterialTheme.colorScheme.error)
                    }
                }
                OutlinedButton(onClick = { onEdit() }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Default.Edit, null); Text(" Məhsulu redaktə et (ad, barkod, qiymət)")
                }
                OutlinedButton(onClick = { onPrint(); onDismiss() }, modifier = Modifier.fillMaxWidth()) {
                    Icon(Icons.Default.LocalOffer, null); Text(" Qiymət çapına əlavə et")
                }
            }
        },
        confirmButton = { Button(onClick = { save() }) { Text("Yadda saxla") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}


@Composable
private fun MoveToPrintDialog(count: Int, onConfirm: (byQuantity: Boolean, remove: Boolean) -> Unit, onDismiss: () -> Unit) {
    var byQty by remember { mutableStateOf(false) }
    var remove by remember { mutableStateOf(true) }
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = { Icon(Icons.Default.LocalOffer, null) },
        title = { Text("Qiymət çapına köçür") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Siyahıdakı $count məhsul \"Qiymət çapı\" bölməsinə köçürüləcək.")
                Text("Etiket sayı:", fontWeight = FontWeight.SemiBold, modifier = Modifier.padding(top = 6.dp))
                Row(Modifier.fillMaxWidth().clickable { byQty = false }, verticalAlignment = Alignment.CenterVertically) {
                    androidx.compose.material3.RadioButton(!byQty, { byQty = false }); Text("Hər məhsula 1 etiket")
                }
                Row(Modifier.fillMaxWidth().clickable { byQty = true }, verticalAlignment = Alignment.CenterVertically) {
                    androidx.compose.material3.RadioButton(byQty, { byQty = true }); Text("Sayılan miqdar qədər etiket")
                }
                Row(Modifier.fillMaxWidth().clickable { remove = !remove }, verticalAlignment = Alignment.CenterVertically) {
                    androidx.compose.material3.Checkbox(remove, { remove = it }); Text("Köçürdükdən sonra bu sayımdan çıxar")
                }
            }
        },
        confirmButton = { Button(onClick = { onConfirm(byQty, remove); onDismiss() }, enabled = count > 0) { Text("Köçür") } },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}
