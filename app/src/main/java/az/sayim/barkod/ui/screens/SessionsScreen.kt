package az.sayim.barkod.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Assessment
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DoneAll
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.FileDownload
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.PlayArrow
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.data.db.SessionSummary
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.ConfirmDialog
import az.sayim.barkod.ui.components.EmptyState
import az.sayim.barkod.ui.components.TextInputDialog
import az.sayim.barkod.ui.components.appViewModel
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class SessionListMode { ALL, HISTORY, EXPORT }

class SessionsViewModel(private val c: AppContainer, mode: SessionListMode) : ViewModel() {
    val list = c.counts.summaries(onlyCompleted = mode == SessionListMode.HISTORY)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    fun defaultName() = c.counts.defaultSessionName()
    suspend fun create(name: String) = c.counts.createSession(name)
    fun rename(id: Long, n: String) = viewModelScope.launch { if (n.isNotBlank()) c.counts.rename(id, n) }
    fun complete(id: Long) = viewModelScope.launch { c.counts.complete(id) }
    fun resume(id: Long) = viewModelScope.launch { c.counts.resume(id) }
    fun delete(id: Long) = viewModelScope.launch { c.counts.deleteSession(id) }
}

@Composable
fun SessionsScreen(mode: SessionListMode, onBack: () -> Unit, onOpenCount: (Long) -> Unit, onOpenResult: (Long) -> Unit) {
    val vm = appViewModel(key = "sessions_$mode") { SessionsViewModel(it, mode) }
    val list by vm.list.collectAsStateWithLifecycle()
    var creating by remember { mutableStateOf(false) }
    var renaming by remember { mutableStateOf<SessionSummary?>(null) }
    var deleting by remember { mutableStateOf<SessionSummary?>(null) }
    val scope = rememberCoroutineScope()
    val (title, sub) = when (mode) {
        SessionListMode.ALL -> "Sayımlar" to "Bütün sayım sessiyaları"
        SessionListMode.HISTORY -> "Sayım tarixçəsi" to "Tamamlanmış sayımlar"
        SessionListMode.EXPORT -> "Excel export" to "İxrac üçün sayım seçin"
    }
    Scaffold(
        topBar = { AppTopBar(title, sub, onBack = onBack) },
        floatingActionButton = {
            if (mode == SessionListMode.ALL) ExtendedFloatingActionButton(onClick = { creating = true },
                icon = { Icon(Icons.Default.Add, null) }, text = { Text("Yeni sayım") })
        },
    ) { pad ->
        val l = list
        Box(Modifier.fillMaxSize().padding(pad)) {
            if (l != null && l.isEmpty()) {
                EmptyState(Icons.Default.History, if (mode == SessionListMode.HISTORY) "Tamamlanmış sayım yoxdur" else "Hələ sayım yoxdur",
                    "Əsas ekranda \"SAYIMA BAŞLA\" düyməsini basın")
            } else if (l != null) {
                LazyVerticalGrid(GridCells.Adaptive(340.dp), contentPadding = PaddingValues(12.dp, 12.dp, 12.dp, 96.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(l, key = { it.session.id }) { s ->
                        SessionCard(s, mode,
                            onContinue = { onOpenCount(s.session.id) },
                            onResult = { onOpenResult(s.session.id) },
                            onRename = { renaming = s }, onComplete = { vm.complete(s.session.id) },
                            onReopen = { vm.resume(s.session.id); onOpenCount(s.session.id) },
                            onDelete = { deleting = s })
                    }
                }
            }
        }
    }
    if (creating) TextInputDialog("Yeni sayım", vm.defaultName(), "Sayımın adı", confirm = "Başla",
        onConfirm = { n -> scope.launch { val id = vm.create(n); withContext(Dispatchers.Main) { onOpenCount(id) } } }, onDismiss = { creating = false })
    renaming?.let { s ->
        TextInputDialog("Sayımın adını dəyiş", s.session.name, "Ad", onConfirm = { vm.rename(s.session.id, it) }, onDismiss = { renaming = null })
    }
    deleting?.let { s ->
        ConfirmDialog("Sayımı sil", "\"${s.session.name}\" sayımı və bütün nəticələri birdəfəlik silinəcək.", confirm = "Sil", danger = true,
            onConfirm = { vm.delete(s.session.id) }, onDismiss = { deleting = null })
    }
}

@Composable
private fun SessionCard(
    s: SessionSummary, mode: SessionListMode, onContinue: () -> Unit, onResult: () -> Unit, onRename: () -> Unit,
    onComplete: () -> Unit, onReopen: () -> Unit, onDelete: () -> Unit,
) {
    var menu by remember { mutableStateOf(false) }
    val completed = s.session.status == SessionStatus.COMPLETED
    Card(onClick = if (completed || mode == SessionListMode.EXPORT) onResult else onContinue, shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(s.session.name, style = MaterialTheme.typography.titleMedium, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("Yaradılıb: ${Fmt.dateTime(s.session.createdAt)}" + (s.session.completedAt?.let { "\nTamamlanıb: ${Fmt.dateTime(it)}" } ?: ""),
                        style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                sessionStatusChip(s.session.status)
                Box {
                    IconButton(onClick = { menu = true }) { Icon(Icons.Default.MoreVert, "Menyu") }
                    DropdownMenu(menu, { menu = false }) {
                        DropdownMenuItem({ Text("Adı dəyiş") }, { menu = false; onRename() }, leadingIcon = { Icon(Icons.Default.Edit, null) })
                        if (!completed) DropdownMenuItem({ Text("Tamamla") }, { menu = false; onComplete() }, leadingIcon = { Icon(Icons.Default.DoneAll, null) })
                        else DropdownMenuItem({ Text("Yenidən aç") }, { menu = false; onReopen() }, leadingIcon = { Icon(Icons.Default.PlayArrow, null) })
                        DropdownMenuItem({ Text("Sil") }, { menu = false; onDelete() }, leadingIcon = { Icon(Icons.Default.Delete, null) })
                    }
                }
            }
            Text("Unikal: ${s.uniqueCount}  •  Ümumi say: ${Fmt.qty(s.totalQty)}  •  Skan: ${s.scanCount}",
                style = MaterialTheme.typography.bodyMedium)
            Text("Məbləğ: ${Fmt.money(s.totalAmount)}" + if (s.unknownCount > 0) "  •  Tapılmayan: ${s.unknownCount}" else "",
                style = MaterialTheme.typography.bodyMedium)
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                if (!completed && mode != SessionListMode.EXPORT) FilledTonalButton(onClick = onContinue, Modifier.weight(1f)) {
                    Icon(Icons.Default.PlayArrow, null); Text(" Davam et")
                }
                OutlinedButton(onClick = onResult, Modifier.weight(1f)) {
                    Icon(if (mode == SessionListMode.EXPORT) Icons.Default.FileDownload else Icons.Default.Assessment, null)
                    Text(if (mode == SessionListMode.EXPORT) " İxrac et" else " Nəticə")
                }
            }
        }
    }
}
