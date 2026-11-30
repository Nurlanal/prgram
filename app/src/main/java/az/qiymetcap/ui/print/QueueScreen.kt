package az.qiymetcap.ui.print

import android.graphics.Bitmap
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Share
import androidx.compose.material.icons.filled.Straighten
import androidx.compose.material.icons.outlined.PrintDisabled
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarResult
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.qiymetcap.appContainer
import az.qiymetcap.barcode.BarcodeUtils
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.QueueItem
import az.qiymetcap.print.LabelPdf
import az.qiymetcap.print.LabelRenderer
import az.qiymetcap.print.LabelSpec
import az.qiymetcap.ui.components.BigButton
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.ui.components.EmptyState
import az.qiymetcap.ui.components.findActivity
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QueueScreen(
    onBack: () -> Unit,
    onScan: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenProduct: (Long) -> Unit,
) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val repo = container.repository
    val settings by container.settings.flow.collectAsState()
    val items by repo.queueItems.collectAsState(initial = null)
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var confirmClear by remember { mutableStateOf(false) }
    var sizeDialog by remember { mutableStateOf(false) }

    val list = items.orEmpty()
    val totalLabels = list.sumOf { it.copies }
    val printAll = rememberBatchPrintAction(snackbar, onNeedSetup = onOpenSettings, onPrinted = {
        scope.launch {
            val r = snackbar.showSnackbar("Çap edildi. Siyahı təmizlənsin?", actionLabel = "Təmizlə", duration = SnackbarDuration.Long)
            if (r == SnackbarResult.ActionPerformed) repo.clearQueue()
        }
    })

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text("Qiymət çapı", fontWeight = FontWeight.Bold)
                        Text(
                            "${list.size} məhsul • $totalLabels etiket",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                },
                navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Geri") } },
                actions = {
                    IconButton(onClick = onScan) { Icon(Icons.Filled.Add, "Skan edib əlavə et") }
                    if (list.isNotEmpty()) IconButton(onClick = { confirmClear = true }) { Icon(Icons.Filled.DeleteSweep, "Siyahını təmizlə") }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
        bottomBar = {
            if (list.isNotEmpty()) BottomPanel(
                labelTitle = LabelSpec.from(settings).title,
                printerText = if (container.printerManager.isConfigured(settings)) container.printerManager.statusText(settings) else "seçilməyib",
                configured = container.printerManager.isConfigured(settings),
                isSystem = settings.connectionType == ConnType.SYSTEM,
                totalLabels = totalLabels,
                onChangeSize = { sizeDialog = true },
                onPrinterSetup = onOpenSettings,
                onPrint = { printAll(list.map { it.product to it.copies }) },
                onSystemPrint = {
                    val act = context.findActivity() ?: return@BottomPanel
                    scope.launch {
                        try { container.printerManager.printWithSystem(act, list.map { it.product to it.copies }) }
                        catch (e: Exception) { snackbar.showSnackbar("Xəta: ${e.message}") }
                    }
                },
                onPdf = {
                    scope.launch {
                        try {
                            val f = LabelPdf.create(context, list.map { it.product to it.copies }, settings)
                            LabelPdf.share(context, f)
                        } catch (e: Exception) { snackbar.showSnackbar("PDF yaradılmadı: ${e.message}") }
                    }
                },
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        when {
            items == null -> {}
            list.isEmpty() -> Box(Modifier.padding(pad).fillMaxSize(), contentAlignment = Alignment.Center) {
                EmptyState(
                    Icons.Outlined.PrintDisabled, "Çap siyahısı boşdur",
                    "Məhsulları skan edin — onlar avtomatik bu siyahıya əlavə olunacaq.",
                    action = { BigButton("SKAN ET", Icons.Filled.QrCodeScanner, onScan) },
                )
            }
            else -> LazyColumn(
                Modifier.padding(pad).fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                items(list, key = { it.product.barcode }) { item ->
                    QueueCard(
                        item = item,
                        currency = settings.currency,
                        onClick = { onOpenProduct(item.product.id) },
                        onMinus = { scope.launch { repo.setQueueCopies(item.product.barcode, item.copies - 1) } },
                        onPlus = { scope.launch { repo.setQueueCopies(item.product.barcode, item.copies + 1) } },
                    )
                }
            }
        }
    }

    if (confirmClear) {
        ConfirmDialog(
            title = "Siyahını təmizlə",
            text = "Çap siyahısındakı bütün məhsullar çıxarılsın? (Məhsullar bazadan silinmir.)",
            confirmText = "Təmizlə", destructive = true,
            onConfirm = { confirmClear = false; scope.launch { repo.clearQueue() } },
            onDismiss = { confirmClear = false },
        )
    }
    if (sizeDialog) {
        LabelSizeDialog(
            selected = settings.labelSizeId,
            customW = settings.customWidthMm, customH = settings.customHeightMm,
            onSelect = { id, w, h -> container.settings.update { it.copy(labelSizeId = id, customWidthMm = w, customHeightMm = h) } },
            onDismiss = { sizeDialog = false },
        )
    }
}

@Composable
private fun QueueCard(item: QueueItem, currency: String, onClick: () -> Unit, onMinus: () -> Unit, onPlus: () -> Unit) {
    val p = item.product
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(24.dp),
        color = MaterialTheme.colorScheme.surface,
        shadowElevation = 1.dp,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Text(p.name, fontWeight = FontWeight.Bold, fontSize = 17.sp, maxLines = 2, overflow = TextOverflow.Ellipsis)
            Text(p.barcode, fontSize = 14.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Row(verticalAlignment = Alignment.Bottom) {
                        Text(Fmt.price(p.price), fontWeight = FontWeight.ExtraBold, fontSize = 30.sp, color = MaterialTheme.colorScheme.primary)
                        Spacer(Modifier.width(6.dp))
                        Text(currency, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(bottom = 4.dp))
                    }
                    BarcodeImage(p.barcode)
                }
                Spacer(Modifier.width(12.dp))
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("etiket", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.height(4.dp))
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        val colors = IconButtonDefaults.filledIconButtonColors(
                            containerColor = MaterialTheme.colorScheme.primaryContainer,
                            contentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                        )
                        FilledIconButton(onClick = onMinus, modifier = Modifier.size(48.dp), colors = colors) {
                            if (item.copies <= 1) Icon(Icons.Filled.DeleteOutline, "Siyahıdan çıxar")
                            else Icon(Icons.Filled.Remove, "Azalt")
                        }
                        Text(
                            "${item.copies}", fontSize = 22.sp, fontWeight = FontWeight.Bold,
                            modifier = Modifier.width(40.dp), textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                        )
                        FilledIconButton(onClick = onPlus, modifier = Modifier.size(48.dp), colors = colors) {
                            Icon(Icons.Filled.Add, "Artır")
                        }
                    }
                }
            }
        }
    }
}

/** Barkod şəkli (ağ fonda xətlər + rəqəmlər). */
@Composable
fun BarcodeImage(code: String, modifier: Modifier = Modifier) {
    val bmp = remember(code) {
        val fmt = BarcodeUtils.labelFormat(code, "AUTO") ?: return@remember null
        val m = LabelRenderer.encodeBarcode(code, fmt) ?: return@remember null
        val scale = 3
        val b = Bitmap.createBitmap(m.width * scale, 60, Bitmap.Config.ARGB_8888)
        for (x in 0 until m.width * scale) {
            val color = if (m.get(x / scale, 0)) android.graphics.Color.BLACK else android.graphics.Color.WHITE
            for (y in 0 until 60) b.setPixel(x, y, color)
        }
        b.asImageBitmap()
    }
    Column(
        modifier
            .padding(top = 8.dp)
            .fillMaxWidth()
            .background(Color.White, RoundedCornerShape(12.dp))
            .border(1.dp, MaterialTheme.colorScheme.outlineVariant, RoundedCornerShape(12.dp))
            .padding(horizontal = 14.dp, vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (bmp != null) {
            Image(
                bmp, contentDescription = "Barkod", contentScale = ContentScale.FillBounds,
                filterQuality = FilterQuality.None, modifier = Modifier.fillMaxWidth().height(50.dp),
            )
        }
        Text(code, color = Color.Black, fontFamily = FontFamily.Monospace, fontSize = 14.sp, letterSpacing = 3.sp, maxLines = 1)
    }
}

@Composable
private fun BottomPanel(
    labelTitle: String,
    printerText: String,
    configured: Boolean,
    isSystem: Boolean,
    totalLabels: Int,
    onChangeSize: () -> Unit,
    onPrinterSetup: () -> Unit,
    onPrint: () -> Unit,
    onSystemPrint: () -> Unit,
    onPdf: () -> Unit,
) {
    Surface(
        color = MaterialTheme.colorScheme.surfaceContainerHigh,
        shape = RoundedCornerShape(topStart = 24.dp, topEnd = 24.dp),
        shadowElevation = 8.dp,
    ) {
        Column(Modifier.navigationBarsPadding().padding(horizontal = 16.dp, vertical = 10.dp)) {
            PanelRow(Icons.Filled.Straighten, "Etiket: $labelTitle", "Dəyiş", onChangeSize)
            PanelRow(Icons.Filled.Bluetooth, "Printer: $printerText", "Ayarla", onPrinterSetup)
            Spacer(Modifier.height(8.dp))
            if (configured) {
                BigButton("ÇAP ET ($totalLabels etiket)", Icons.Filled.Print, if (isSystem) onSystemPrint else onPrint)
            } else {
                BigButton("PRINTER SEÇ", Icons.Filled.Print, onPrinterSetup)
            }
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                FilledTonalButton(onClick = onSystemPrint, modifier = Modifier.weight(1f).height(50.dp), shape = RoundedCornerShape(16.dp), colors = ButtonDefaults.filledTonalButtonColors(containerColor = MaterialTheme.colorScheme.primaryContainer, contentColor = MaterialTheme.colorScheme.onPrimaryContainer)) {
                    Icon(Icons.Filled.Print, null); Spacer(Modifier.width(6.dp)); Text("Android çap")
                }
                FilledTonalButton(onClick = onPdf, modifier = Modifier.weight(1f).height(50.dp), shape = RoundedCornerShape(16.dp), colors = ButtonDefaults.filledTonalButtonColors(containerColor = MaterialTheme.colorScheme.primaryContainer, contentColor = MaterialTheme.colorScheme.onPrimaryContainer)) {
                    Icon(Icons.Filled.Share, null); Spacer(Modifier.width(6.dp)); Text("PDF")
                }
            }
        }
    }
}

@Composable
private fun PanelRow(icon: androidx.compose.ui.graphics.vector.ImageVector, text: String, action: String, onClick: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clickable(onClick = onClick).padding(vertical = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.width(12.dp))
        Text(text, Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis, fontSize = 16.sp)
        Text(action, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
    }
}

@Composable
private fun LabelSizeDialog(
    selected: String, customW: Float, customH: Float,
    onSelect: (String, Float, Float) -> Unit, onDismiss: () -> Unit,
) {
    var id by remember { mutableStateOf(selected) }
    var w by remember { mutableStateOf(customW.toInt().toString()) }
    var h by remember { mutableStateOf(customH.toInt().toString()) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Etiket ölçüsü") },
        text = {
            Column {
                (LabelSpec.presets.map { it.id to it.title } + ("custom" to "Xüsusi ölçü")).forEach { (k, t) ->
                    Row(Modifier.fillMaxWidth().selectable(id == k) { id = k }, verticalAlignment = Alignment.CenterVertically) {
                        RadioButton(id == k, { id = k }); Text(t)
                    }
                }
                if (id == "custom") Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(w, { w = it.filter(Char::isDigit).take(3) }, label = { Text("En, mm") }, singleLine = true, modifier = Modifier.weight(1f))
                    OutlinedTextField(h, { h = it.filter(Char::isDigit).take(3) }, label = { Text("Hündürlük, mm") }, singleLine = true, modifier = Modifier.weight(1f))
                }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                onSelect(id, w.toFloatOrNull() ?: customW, h.toFloatOrNull() ?: customH); onDismiss()
            }) { Text("Seç") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

