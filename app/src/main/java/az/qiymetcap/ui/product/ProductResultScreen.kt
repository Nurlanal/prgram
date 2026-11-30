package az.qiymetcap.ui.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddCircle
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.automirrored.filled.PlaylistAddCheck
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.SearchOff
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.qiymetcap.appContainer
import az.qiymetcap.data.DuplicateBarcodeException
import az.qiymetcap.data.Product
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.BigButton
import az.qiymetcap.ui.components.BigOutlinedButton
import az.qiymetcap.ui.components.InfoRow
import az.qiymetcap.ui.components.Pill
import az.qiymetcap.ui.print.rememberPrintAction
import az.qiymetcap.ui.theme.PriceStyle
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.launch

private sealed interface ResultState {
    data object Loading : ResultState
    data class Found(val product: Product) : ResultState
    data object NotFound : ResultState
}

@Composable
fun ProductResultScreen(
    barcode: String,
    onBack: () -> Unit,
    onNewScan: () -> Unit,
    onEdit: (Long) -> Unit,
    onOpenPrint: (Long) -> Unit,
    onOpenSettings: () -> Unit,
    onOpenQueue: () -> Unit = {},
) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    var state by remember { mutableStateOf<ResultState>(ResultState.Loading) }
    val print = rememberPrintAction(snackbar, onNeedSetup = onOpenSettings)

    LaunchedEffect(barcode) {
        state = container.repository.lookup(barcode)?.let { ResultState.Found(it) } ?: ResultState.NotFound
    }

    Scaffold(
        topBar = {
            AppTopBar(
                title = when (state) {
                    is ResultState.Found -> "Məhsul tapıldı"
                    ResultState.NotFound -> "Məhsul tapılmadı"
                    else -> "Axtarılır…"
                },
                onBack = onBack,
                actions = {
                    val s = state
                    if (s is ResultState.Found) {
                        IconButton(onClick = { onEdit(s.product.id) }) { Icon(Icons.Filled.Edit, "Redaktə et") }
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Box(Modifier.padding(pad).fillMaxSize()) {
            when (val s = state) {
                ResultState.Loading -> CircularProgressIndicator(Modifier.align(Alignment.Center))
                is ResultState.Found -> FoundContent(
                    product = s.product,
                    currency = settings.currency,
                    onPrint = { print(s.product, 1) },
                    onPreview = { onOpenPrint(s.product.id) },
                    onNewScan = onNewScan,
                    onEdit = { onEdit(s.product.id) },
                    onAddToQueue = {
                        scope.launch {
                            val n = container.repository.addToQueue(s.product.barcode)
                            val r = snackbar.showSnackbar("Çap siyahısına əlavə edildi ($n etiket)", actionLabel = "Siyahı")
                            if (r == androidx.compose.material3.SnackbarResult.ActionPerformed) onOpenQueue()
                        }
                    },
                    onOpenQueue = onOpenQueue,
                )
                ResultState.NotFound -> NotFoundContent(
                    barcode = barcode,
                    currency = settings.currency,
                    onNewScan = onNewScan,
                    onSave = { product ->
                        scope.launch {
                            try {
                                val id = container.repository.save(product)
                                state = ResultState.Found(product.copy(id = id))
                                snackbar.showSnackbar("Məhsul bazaya əlavə edildi ✓")
                            } catch (e: DuplicateBarcodeException) {
                                snackbar.showSnackbar(e.message ?: "Barkod artıq mövcuddur")
                            }
                        }
                    },
                )
            }
        }
    }
}

@Composable
private fun FoundContent(
    product: Product,
    currency: String,
    onPrint: () -> Unit,
    onPreview: () -> Unit,
    onNewScan: () -> Unit,
    onEdit: () -> Unit,
    onAddToQueue: () -> Unit,
    onOpenQueue: () -> Unit,
) {
    val container = LocalContext.current.appContainer()
    val queue by container.repository.queueItems.collectAsState(initial = emptyList())
    val inQueue = queue.firstOrNull { it.product.barcode == product.barcode }?.copies ?: 0
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.fillMaxWidth().padding(vertical = 24.dp, horizontal = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.CheckCircle, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(22.dp))
                    Spacer(Modifier.width(6.dp))
                    Text("MƏHSUL TAPILDI", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.ExtraBold, letterSpacing = 1.sp)
                }
                Spacer(Modifier.height(18.dp))
                Text(
                    product.name.uppercase(),
                    style = MaterialTheme.typography.headlineSmall,
                    textAlign = TextAlign.Center,
                    fontWeight = FontWeight.ExtraBold,
                )
                if (product.category.isNotBlank()) {
                    Spacer(Modifier.height(8.dp))
                    Pill(product.category, MaterialTheme.colorScheme.tertiary)
                }
                Spacer(Modifier.height(18.dp))
                Row(verticalAlignment = Alignment.Bottom) {
                    val priceText = Fmt.price(product.price)
                    Text(
                        priceText,
                        style = PriceStyle.copy(fontSize = if (priceText.length > 7) 56.sp else 76.sp),
                        color = MaterialTheme.colorScheme.primary,
                    )
                    Spacer(Modifier.width(8.dp))
                    Text(currency, fontSize = 28.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(bottom = 12.dp))
                }
                Spacer(Modifier.height(8.dp))
                Text(product.barcode, fontFamily = FontFamily.Monospace, fontSize = 20.sp, letterSpacing = 2.sp)
            }
        }
        Spacer(Modifier.height(12.dp))
        AppCard(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(horizontal = 18.dp, vertical = 10.dp)) {
                InfoRow("Barkod", product.barcode)
                HorizontalDivider()
                InfoRow("Məhsul kodu", product.code)
                HorizontalDivider()
                InfoRow("Kateqoriya", product.category)
                HorizontalDivider()
                InfoRow("Yenilənib", Fmt.dateTime(product.updatedAt))
            }
        }
        Spacer(Modifier.height(16.dp))
        BigButton("QİYMƏT ÇAP", Icons.Filled.Print, onPrint)
        Spacer(Modifier.height(10.dp))
        BigOutlinedButton("YENİ SKAN", Icons.Filled.QrCodeScanner, onNewScan)
        Spacer(Modifier.height(10.dp))
        AppCard(Modifier.fillMaxWidth(), onClick = onOpenQueue, containerColor = MaterialTheme.colorScheme.primaryContainer) {
            Row(Modifier.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.AutoMirrored.Filled.PlaylistAddCheck, null, tint = MaterialTheme.colorScheme.onPrimaryContainer)
                Spacer(Modifier.width(10.dp))
                Column(Modifier.weight(1f)) {
                    Text("Çap siyahısı", fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.onPrimaryContainer)
                    Text(
                        if (inQueue > 0) "Bu məhsul: $inQueue etiket • cəmi ${queue.sumOf { it.copies }}" else "Bu məhsul siyahıda yoxdur",
                        fontSize = 13.sp, color = MaterialTheme.colorScheme.onPrimaryContainer,
                    )
                }
                TextButton(onClick = onAddToQueue) { Icon(Icons.Filled.Add, null); Text("1") }
            }
        }
        Spacer(Modifier.height(4.dp))
        Row(horizontalArrangement = Arrangement.Center, modifier = Modifier.fillMaxWidth()) {
            TextButton(onClick = onPreview) {
                Icon(Icons.Filled.Visibility, null); Spacer(Modifier.width(6.dp)); Text("Etiket önizləmə")
            }
            TextButton(onClick = onEdit) {
                Icon(Icons.Filled.Edit, null); Spacer(Modifier.width(6.dp)); Text("Redaktə")
            }
        }
    }
}

@Composable
private fun NotFoundContent(
    barcode: String,
    currency: String,
    onNewScan: () -> Unit,
    onSave: (Product) -> Unit,
) {
    val form = rememberProductFormState(initialBarcode = barcode)
    var showForm by remember { mutableStateOf(false) }
    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).imePadding().padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        AppCard(Modifier.fillMaxWidth(), containerColor = MaterialTheme.colorScheme.errorContainer) {
            Column(Modifier.fillMaxWidth().padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(Icons.Filled.SearchOff, null, tint = MaterialTheme.colorScheme.error, modifier = Modifier.size(56.dp))
                Spacer(Modifier.height(10.dp))
                Text("MƏHSUL TAPILMADI", fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = MaterialTheme.colorScheme.onErrorContainer)
                Spacer(Modifier.height(4.dp))
                Text("Bu barkod bazada yoxdur", color = MaterialTheme.colorScheme.onErrorContainer)
                Spacer(Modifier.height(14.dp))
                Text(barcode, fontFamily = FontFamily.Monospace, fontSize = 24.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp, textAlign = TextAlign.Center)
            }
        }
        Spacer(Modifier.height(16.dp))
        if (!showForm) {
            BigButton("YENİ MƏHSUL ƏLAVƏ ET", Icons.Filled.AddCircle, { showForm = true })
            Spacer(Modifier.height(10.dp))
            BigOutlinedButton("YENİ SKAN", Icons.Filled.QrCodeScanner, onNewScan)
        } else {
            AppCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    Text("Yeni məhsul", style = MaterialTheme.typography.titleLarge)
                    Spacer(Modifier.height(10.dp))
                    ProductFormFields(form, currency, barcodeEditable = true)
                    form.error.value?.let {
                        Spacer(Modifier.height(8.dp))
                        Text(it, color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            Spacer(Modifier.height(14.dp))
            BigButton("BAZAYA ƏLAVƏ ET", Icons.Filled.AddCircle, { form.toProduct()?.let(onSave) })
            Spacer(Modifier.height(10.dp))
            BigOutlinedButton("YENİ SKAN", Icons.Filled.QrCodeScanner, onNewScan)
        }
    }
}
