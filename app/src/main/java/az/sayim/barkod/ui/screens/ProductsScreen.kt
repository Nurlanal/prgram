package az.sayim.barkod.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Clear
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import androidx.paging.cachedIn
import androidx.paging.compose.collectAsLazyPagingItems
import androidx.paging.compose.itemKey
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.repo.ProductRepository
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.BarcodeImage
import az.sayim.barkod.ui.components.ConfirmDialog
import az.sayim.barkod.ui.components.EmptyState
import az.sayim.barkod.ui.components.ProductDialog
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class ProductsViewModel(private val c: AppContainer) : ViewModel() {
    val query = MutableStateFlow("")
    val onlyNoBarcode = MutableStateFlow(false)
    val count = c.products.count.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)
    val noBarcodeCount = c.products.withoutBarcodeCount.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)
    val paged = combine(query.debounce(250), onlyNoBarcode) { q, n -> q to n }
        .flatMapLatest { (q, n) -> c.products.paged(q, n) }
        .cachedIn(viewModelScope)

    suspend fun save(p: ProductEntity): String? = when (val r = c.products.save(p)) {
        is ProductRepository.SaveResult.Ok -> {
            c.products.get(r.id)?.let { c.counts.transferUnknownToProduct(it) }
            null
        }
        is ProductRepository.SaveResult.DuplicateBarcode -> "Bu barkod artıq \"${r.other.name}\" məhsuluna təyin olunub"
        ProductRepository.SaveResult.EmptyName -> "Məhsul adı boş ola bilməz"
    }

    fun delete(id: Long) = viewModelScope.launch { c.products.delete(id) }
    fun deleteAll() = viewModelScope.launch { c.products.deleteAll() }
}

@Composable
fun ProductsScreen(onBack: () -> Unit, onImport: () -> Unit) {
    val vm = appViewModel { ProductsViewModel(it) }
    val query by vm.query.collectAsStateWithLifecycle()
    val onlyNo by vm.onlyNoBarcode.collectAsStateWithLifecycle()
    val count by vm.count.collectAsStateWithLifecycle()
    val noBc by vm.noBarcodeCount.collectAsStateWithLifecycle()
    val items = vm.paged.collectAsLazyPagingItems()
    var editing by remember { mutableStateOf<ProductEntity?>(null) }
    var creating by remember { mutableStateOf(false) }
    var confirmAll by remember { mutableStateOf(false) }
    var menu by remember { mutableStateOf(false) }
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()

    Scaffold(
        topBar = {
            AppTopBar("Məhsullar", "${Fmt.qty(count.toDouble())} məhsul bazada", onBack = onBack, actions = {
                IconButton(onClick = onImport) { Icon(Icons.Default.UploadFile, "Excel import") }
                Box {
                    IconButton(onClick = { menu = true }) { Icon(Icons.Default.MoreVert, "Menyu") }
                    DropdownMenu(menu, { menu = false }) {
                        DropdownMenuItem({ Text("Bütün məhsulları sil") }, { menu = false; confirmAll = true },
                            leadingIcon = { Icon(Icons.Default.DeleteForever, null) })
                    }
                }
            })
        },
        floatingActionButton = {
            ExtendedFloatingActionButton(onClick = { creating = true }, icon = { Icon(Icons.Default.Add, null) }, text = { Text("Məhsul əlavə et") })
        },
        snackbarHost = { SnackbarHost(snackbar) },
    ) { pad ->
        Column(Modifier.fillMaxSize().padding(pad)) {
            OutlinedTextField(
                value = query, onValueChange = { vm.query.value = it }, singleLine = true,
                placeholder = { Text("Ad, barkod və ya kod ilə axtar") },
                leadingIcon = { Icon(Icons.Default.Search, null) },
                trailingIcon = { if (query.isNotEmpty()) IconButton(onClick = { vm.query.value = "" }) { Icon(Icons.Default.Clear, null) } },
                modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp, vertical = 6.dp),
            )
            Row(Modifier.padding(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilterChip(selected = !onlyNo, onClick = { vm.onlyNoBarcode.value = false }, label = { Text("Hamısı") })
                FilterChip(selected = onlyNo, onClick = { vm.onlyNoBarcode.value = true }, label = { Text("Barkodsuz ($noBc)") })
            }
            if (items.itemCount == 0) {
                EmptyState(Icons.Default.Inventory2, if (count == 0) "Məhsul bazası boşdur" else "Nəticə tapılmadı",
                    if (count == 0) "Excel import ilə məhsulları yükləyin və ya əl ilə əlavə edin" else null)
            } else {
                LazyColumn(contentPadding = PaddingValues(12.dp, 8.dp, 12.dp, 96.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    items(items.itemCount, key = items.itemKey { it.id }) { i ->
                        val p = items[i] ?: return@items
                        ProductRow(p) { editing = p }
                    }
                }
            }
        }
    }

    if (creating) ProductDialog(initial = null, onSave = { vm.save(it) }, onDismiss = { creating = false })
    editing?.let { p ->
        ProductDialog(initial = p, onSave = { vm.save(it) }, onDelete = { vm.delete(p.id) }, onDismiss = { editing = null })
    }
    if (confirmAll) ConfirmDialog("Bütün məhsulları sil", "Məhsul bazası tamamilə silinəcək. Sayım nəticələri saxlanılır. Davam edilsin?",
        confirm = "Sil", danger = true, onConfirm = { vm.deleteAll(); scope.launch { snackbar.showSnackbar("Məhsullar silindi") } },
        onDismiss = { confirmAll = false })
}

@Composable
private fun ProductRow(p: ProductEntity, onClick: () -> Unit) {
    Card(onClick = onClick, shape = RoundedCornerShape(12.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.padding(12.dp)) {
            Row(verticalAlignment = Alignment.Top) {
                Text(p.name, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f))
                Text(Fmt.money(p.price), style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.primary, modifier = Modifier.padding(start = 8.dp))
            }
            val extra = listOfNotNull(p.code.takeIf { it.isNotEmpty() }?.let { "Kod: $it" }, p.systemQty?.let { "Sistem: ${Fmt.qty(it)}" })
            if (extra.isNotEmpty()) Text(extra.joinToString("  •  "), style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (p.barcode.isNullOrEmpty()) {
                Text("Barkod təyin edilməyib — toxunun", color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(top = 4.dp))
            } else {
                BarcodeImage(p.barcode, Modifier.padding(top = 6.dp).widthIn(max = 240.dp).fillMaxWidth(), barHeight = 40.dp)
            }
        }
    }
}
