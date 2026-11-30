package az.sayim.barkod.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.GridItemSpan
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.CloudOff
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.automirrored.filled.ListAlt
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.SessionEntity
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.ui.Routes
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.StatusChip
import az.sayim.barkod.ui.components.TextInputDialog
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.ui.theme.Warning
import az.sayim.barkod.ui.theme.successColor
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class HomeViewModel(private val c: AppContainer) : ViewModel() {
    val productCount = c.products.count.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)
    val printCount = c.print.count.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), 0)
    val openSession = c.counts.latestOpen().stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    fun defaultName() = c.counts.defaultSessionName()
    suspend fun create(name: String): Long = c.counts.createSession(name)
}

private data class Tile(val title: String, val icon: ImageVector, val route: String, val hint: String)

@Composable
fun HomeScreen(onNavigate: (String) -> Unit) {
    val vm = appViewModel { HomeViewModel(it) }
    val productCount by vm.productCount.collectAsStateWithLifecycle()
    val open by vm.openSession.collectAsStateWithLifecycle()
    val printCount by vm.printCount.collectAsStateWithLifecycle()
    val scope = rememberCoroutineScope()
    var askNew by remember { mutableStateOf(false) }
    var askChoice by remember { mutableStateOf(false) }

    fun start() { if (open != null) askChoice = true else askNew = true }

    val tiles = listOf(
        Tile("Məhsullar", Icons.Default.Inventory2, Routes.PRODUCTS, "${Fmt.qty(productCount.toDouble())} məhsul"),
        Tile("Excel import", Icons.Default.UploadFile, Routes.IMPORT, "Məhsulları yüklə"),
        Tile("Sayımlar", Icons.AutoMirrored.Filled.ListAlt, Routes.SESSIONS, "Bütün sessiyalar"),
        Tile("Sayım tarixçəsi", Icons.Default.History, Routes.HISTORY, "Tamamlanmış sayımlar"),
        Tile("Excel export", Icons.Default.FileDownload, Routes.EXPORT, "Excel / CSV / PDF"),
        Tile("Qiymət çapı", Icons.Default.LocalOffer, Routes.PRINT, if (printCount > 0) "$printCount məhsul gözləyir" else "Qiymət etiketləri"),
        Tile("Ayarlar", Icons.Default.Settings, Routes.SETTINGS, "Səs, scanner, backup"),
    )

    Scaffold(topBar = {
        AppTopBar("Barkod Sayım", "Offline inventar sayımı", actions = {
            Row(Modifier.padding(end = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.CloudOff, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(" Offline", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        })
    }) { pad ->
        LazyVerticalGrid(
            columns = GridCells.Adaptive(160.dp),
            modifier = Modifier.fillMaxSize().padding(pad),
            contentPadding = PaddingValues(16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item(span = { GridItemSpan(maxLineSpan) }) {
                Button(
                    onClick = { start() },
                    modifier = Modifier.fillMaxWidth().height(96.dp),
                    shape = RoundedCornerShape(20.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = MaterialTheme.colorScheme.primary),
                ) {
                    Icon(Icons.Default.QrCodeScanner, null, Modifier.size(40.dp))
                    Column(Modifier.padding(start = 16.dp)) {
                        Text("SAYIMA BAŞLA", fontSize = 24.sp, fontWeight = FontWeight.Bold)
                        Text(if (open != null) "Aktiv sayım var — davam edin" else "Yeni sayım yaradın", style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            open?.let { s ->
                item(span = { GridItemSpan(maxLineSpan) }) { ActiveSessionCard(s) { onNavigate(Routes.count(s.id)) } }
            }
            if (productCount == 0) item(span = { GridItemSpan(maxLineSpan) }) {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.tertiaryContainer)) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Məhsul bazası boşdur", style = MaterialTheme.typography.titleMedium)
                        Text("Sayıma başlamazdan əvvəl məhsulları Excel faylından yükləyin.", style = MaterialTheme.typography.bodyMedium)
                        TextButton(onClick = { onNavigate(Routes.IMPORT) }) { Text("Excel-dən məhsulları yüklə") }
                    }
                }
            }
            items(tiles) { t ->
                Card(
                    onClick = { onNavigate(t.route) },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 120.dp),
                    shape = RoundedCornerShape(18.dp),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
                ) {
                    Column(Modifier.padding(16.dp)) {
                        Box(Modifier.size(44.dp), contentAlignment = Alignment.Center) {
                            Icon(t.icon, null, Modifier.size(34.dp), tint = MaterialTheme.colorScheme.primary)
                        }
                        Text(t.title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(top = 8.dp))
                        Text(t.hint, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }

    if (askChoice) {
        val s = open
        AlertDialog(
            onDismissRequest = { askChoice = false },
            title = { Text("Yarımçıq sayım var") },
            text = { Text("\"${s?.name}\" sayımı tamamlanmayıb. Davam etmək istəyirsiniz, yoxsa yeni sayım yaradasınız?") },
            confirmButton = {
                Button(onClick = { askChoice = false; s?.let { onNavigate(Routes.count(it.id)) } }) {
                    Icon(Icons.Default.PlayArrow, null); Text("Davam et")
                }
            },
            dismissButton = { OutlinedButton(onClick = { askChoice = false; askNew = true }) { Text("Yeni sayım") } },
        )
    }
    if (askNew) {
        TextInputDialog(
            title = "Yeni sayım", initial = vm.defaultName(), label = "Sayımın adı", confirm = "Başla",
            onConfirm = { name -> scope.launch { val id = vm.create(name); withContext(Dispatchers.Main) { onNavigate(Routes.count(id)) } } },
            onDismiss = { askNew = false },
        )
    }
}

@Composable
fun sessionStatusChip(status: String) {
    when (status) {
        SessionStatus.ACTIVE -> StatusChip("Aktiv", successColor())
        SessionStatus.PAUSED -> StatusChip("Dayandırılıb", Warning)
        else -> StatusChip("Tamamlanıb", MaterialTheme.colorScheme.primary)
    }
}

@Composable
private fun ActiveSessionCard(s: SessionEntity, onClick: () -> Unit) {
    Card(onClick = onClick, shape = RoundedCornerShape(18.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Default.Assessment, null, Modifier.size(36.dp))
            Column(Modifier.weight(1f).padding(horizontal = 12.dp)) {
                Text(s.name, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("Son dəyişiklik: ${Fmt.dateTime(s.updatedAt)}", style = MaterialTheme.typography.bodySmall)
            }
            sessionStatusChip(s.status)
        }
    }
}
