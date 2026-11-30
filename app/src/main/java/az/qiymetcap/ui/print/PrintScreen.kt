package az.qiymetcap.ui.print

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedIconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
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
import az.qiymetcap.data.Product
import az.qiymetcap.print.LabelSpec
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.BigButton
import az.qiymetcap.ui.components.SectionTitle
import az.qiymetcap.util.Fmt

@Composable
fun PrintScreen(productId: Long?, onBack: () -> Unit, onOpenSettings: () -> Unit) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    var selected by remember { mutableStateOf<Product?>(null) }
    var selectedId by rememberSaveable { mutableStateOf(productId ?: -1L) }
    var query by rememberSaveable { mutableStateOf("") }
    var copies by rememberSaveable { mutableIntStateOf(1) }
    val print = rememberPrintAction(snackbar, onNeedSetup = onOpenSettings)

    LaunchedEffect(selectedId) {
        selected = if (selectedId > 0) container.repository.getById(selectedId) else null
    }
    val results by remember(query) { container.repository.search(query, 30) }.collectAsState(initial = emptyList())

    Scaffold(
        topBar = {
            AppTopBar("Qiymət çap", onBack = onBack, actions = {
                IconButton(onClick = onOpenSettings) { Icon(Icons.Filled.Settings, "Printer parametrləri") }
            })
        },
        snackbarHost = { SnackbarHost(snackbar) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Column(Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp)) {
            // Printer statusu
            AppCard(Modifier.fillMaxWidth(), onClick = onOpenSettings) {
                Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Print, null, tint = if (container.printerManager.isConfigured(settings)) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(container.printerManager.statusText(settings), fontWeight = FontWeight.Bold)
                        Text("${LabelSpec.from(settings).title} • ${settings.dpi} dpi • ${if (settings.protocol == "TSPL") "TSPL" else "ESC/POS"}",
                            fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    Text("Dəyiş", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                }
            }

            SectionTitle("Məhsul")
            val sel = selected
            if (sel == null) {
                OutlinedTextField(
                    value = query,
                    onValueChange = { query = it },
                    placeholder = { Text("Məhsul adı və ya barkod") },
                    leadingIcon = { Icon(Icons.Filled.Search, null) },
                    singleLine = true,
                    shape = RoundedCornerShape(18.dp),
                    modifier = Modifier.fillMaxWidth(),
                )
                Spacer(Modifier.height(8.dp))
                AppCard(Modifier.fillMaxWidth()) {
                    if (results.isEmpty()) {
                        Text("Məhsul tapılmadı", Modifier.padding(16.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                    results.take(12).forEachIndexed { i, p ->
                        if (i > 0) HorizontalDivider()
                        Row(
                            Modifier.fillMaxWidth().heightIn(min = 56.dp).padding(horizontal = 16.dp, vertical = 8.dp)
                                .let { m -> m },
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(Modifier.weight(1f)) {
                                Text(p.name, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                Text(p.barcode, fontSize = 12.sp, fontFamily = FontFamily.Monospace, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text(Fmt.price(p.price), fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                            TextButton(onClick = { selectedId = p.id }) { Text("Seç") }
                        }
                    }
                }
            } else {
                AppCard(Modifier.fillMaxWidth()) {
                    Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(sel.name, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                            Text(sel.barcode, fontFamily = FontFamily.Monospace, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(Fmt.priceWithCurrency(sel.price, settings.currency), fontWeight = FontWeight.ExtraBold, fontSize = 22.sp, color = MaterialTheme.colorScheme.primary)
                        }
                        IconButton(onClick = { selectedId = -1L }) { Icon(Icons.Filled.Clear, "Başqa məhsul seç") }
                    }
                }

                SectionTitle("Etiket ölçüsü")
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    val opts = LabelSpec.presets.map { it.id to it.title } + ("custom" to "Xüsusi")
                    items(opts) { (id, title) ->
                        FilterChip(
                            selected = settings.labelSizeId == id,
                            onClick = { container.settings.update { it.copy(labelSizeId = id) } },
                            label = { Text(title) },
                        )
                    }
                }

                SectionTitle("Önizləmə")
                val bmp = remember(sel, settings) { container.printerManager.renderLabel(sel, settings) }
                Box(
                    Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surfaceVariant, RoundedCornerShape(18.dp)).padding(20.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    val ratio = bmp.width.toFloat() / bmp.height
                    Image(
                        bitmap = bmp.asImageBitmap(),
                        contentDescription = "Etiket önizləmə",
                        contentScale = ContentScale.Fit,
                        filterQuality = FilterQuality.None,
                        modifier = Modifier
                            .fillMaxWidth(if (ratio > 1.2f) 0.95f else 0.7f)
                            .border(1.dp, Color.LightGray, RoundedCornerShape(6.dp))
                            .background(Color.White, RoundedCornerShape(6.dp))
                            .padding(4.dp),
                    )
                }
                Text(
                    "${bmp.width} × ${bmp.height} nöqtə",
                    fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.padding(top = 6.dp).align(Alignment.CenterHorizontally),
                )

                SectionTitle("Nüsxə sayı")
                Row(verticalAlignment = Alignment.CenterVertically) {
                    OutlinedIconButton(onClick = { if (copies > 1) copies-- }, modifier = Modifier.size(52.dp)) { Icon(Icons.Filled.Remove, "Azalt") }
                    Text("$copies", fontSize = 28.sp, fontWeight = FontWeight.ExtraBold, modifier = Modifier.padding(horizontal = 24.dp))
                    OutlinedIconButton(onClick = { if (copies < 99) copies++ }, modifier = Modifier.size(52.dp)) { Icon(Icons.Filled.Add, "Artır") }
                }
                Spacer(Modifier.height(20.dp))
                BigButton("ÇAP ET ($copies)", Icons.Filled.Print, { print(sel, copies) })
            }
        }
    }
}
