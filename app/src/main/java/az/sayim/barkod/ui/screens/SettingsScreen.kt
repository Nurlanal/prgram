package az.sayim.barkod.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Backup
import androidx.compose.material.icons.filled.Restore
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Slider
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import az.sayim.barkod.data.repo.AppSettings
import az.sayim.barkod.data.repo.ThemeMode
import az.sayim.barkod.ui.components.AppTopBar
import az.sayim.barkod.ui.components.ConfirmDialog
import az.sayim.barkod.ui.components.appContainer
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.launch

@Composable
fun SettingsScreen(onBack: () -> Unit) {
    val c = appContainer()
    val s by c.settings.settings.collectAsStateWithLifecycle(AppSettings())
    val repo = c.settings
    val scope = rememberCoroutineScope()
    val snackbar = remember { SnackbarHostState() }
    var confirmRestore by remember { mutableStateOf<android.net.Uri?>(null) }
    var restartAsk by remember { mutableStateOf(false) }

    val backupLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { uri ->
        if (uri != null) scope.launch {
            runCatching { c.backup.backup(uri) }
                .onSuccess { snackbar.showSnackbar("Ehtiyat nüsxəsi saxlanıldı") }
                .onFailure { snackbar.showSnackbar("Xəta: ${it.message}") }
        }
    }
    val restoreLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri -> confirmRestore = uri }

    Scaffold(topBar = { AppTopBar("Ayarlar", onBack = onBack) }, snackbarHost = { SnackbarHost(snackbar) }) { pad ->
        Column(Modifier.fillMaxSize().padding(pad).verticalScroll(rememberScrollState()).padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Section("Görünüş") {
                Text("Tema")
                SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                    val opts = listOf(ThemeMode.SYSTEM to "Sistem", ThemeMode.LIGHT to "Açıq", ThemeMode.DARK to "Qaranlıq")
                    opts.forEachIndexed { i, (m, label) ->
                        SegmentedButton(selected = s.theme == m, onClick = { scope.launch { repo.setTheme(m) } },
                            shape = SegmentedButtonDefaults.itemShape(i, opts.size)) { Text(label) }
                    }
                }
                SwitchRow("Sayım zamanı ekran sönməsin", s.keepScreenOn) { scope.launch { repo.setKeepScreenOn(it) } }
            }
            Section("Skan") {
                SwitchRow("Səs siqnalı", s.sound) { scope.launch { repo.setSound(it) } }
                SwitchRow("Vibrasiya", s.vibration) { scope.launch { repo.setVibration(it) } }
                SwitchRow("Sayım ekranında kamera avtomatik açılsın", s.cameraOnStart) { scope.launch { repo.setCameraOnStart(it) } }
                SwitchRow("Kamera: ikiqat yoxlama (daha dəqiq)", s.cameraDoubleCheck) { scope.launch { repo.setCameraDoubleCheck(it) } }
                var slider by remember(s.cameraRepeatMs) { mutableFloatStateOf(s.cameraRepeatMs.toFloat()) }
                Text("Kamera: eyni barkodu təkrar saymaq üçün fasilə: ${Fmt.qty(slider / 1000.0)} san")
                Slider(value = slider, onValueChange = { slider = it }, valueRange = 300f..5000f, steps = 46,
                    onValueChangeFinished = { scope.launch { repo.setCameraRepeat(slider.toInt()) } })
                Text("Məhsulu kamera qarşısında saxladıqda bu müddətdən tez təkrar sayılmır.",
                    style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Section("Bluetooth / USB scanner") {
                Text("Scanner-i klaviatura (HID) rejimində qoşun. Sayım ekranında oxunan barkod avtomatik qəbul olunur. " +
                        "Scanner sonda Enter (CR) və ya Tab göndərməlidir.", style = MaterialTheme.typography.bodySmall)
                SwitchRow("Enter göndərməyən scanner-lər üçün avtomatik tamamlama", s.scannerAutoSubmit) { scope.launch { repo.setAutoSubmit(it) } }
                var action by remember(s.broadcastAction) { mutableStateOf(s.broadcastAction) }
                var extra by remember(s.broadcastExtra) { mutableStateOf(s.broadcastExtra) }
                Text("Daxili scanner-li terminallar (Zebra, Honeywell, Urovo...) — Broadcast Intent rejimi (istəyə görə):",
                    style = MaterialTheme.typography.bodySmall)
                OutlinedTextField(action, { action = it }, label = { Text("Intent action") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("məs. az.sayim.barkod.SCAN") })
                OutlinedTextField(extra, { extra = it }, label = { Text("Extra açarı (barkod sahəsi)") }, singleLine = true, modifier = Modifier.fillMaxWidth(),
                    placeholder = { Text("məs. com.symbol.datawedge.data_string") })
                FilledTonalButton(onClick = { scope.launch { repo.setBroadcast(action, extra); snackbar.showSnackbar("Yadda saxlandı") } }) { Text("Yadda saxla") }
            }
            Section("Ehtiyat nüsxə (backup)") {
                Text("Bütün məhsullar və sayımlar bir fayla yazılır. Faylı telefonda, yaddaş kartında və ya kompüterdə saxlaya bilərsiniz.",
                    style = MaterialTheme.typography.bodySmall)
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = { backupLauncher.launch("barkod_sayim_backup_${Fmt.fileStamp()}.db") }, Modifier.weight(1f)) {
                        Icon(Icons.Default.Backup, null); Text(" Backup")
                    }
                    FilledTonalButton(onClick = { restoreLauncher.launch(arrayOf("*/*")) }, Modifier.weight(1f)) {
                        Icon(Icons.Default.Restore, null); Text(" Bərpa et")
                    }
                }
            }
            Section("Haqqında") {
                Text("Barkod Sayım 1.2.0", style = MaterialTheme.typography.titleSmall)
                Text("Proqram 100% offline işləyir: internet icazəsi yoxdur, server, bulud, reklam və ya qeydiyyat yoxdur. " +
                        "Bütün məlumatlar yalnız bu cihazda saxlanılır. Barkod tanıma modeli proqramın daxilindədir.",
                    style = MaterialTheme.typography.bodySmall)
            }
        }
    }

    confirmRestore?.let { uri ->
        ConfirmDialog("Bərpa et", "Hazırkı bütün məlumatlar ehtiyat nüsxədəki məlumatlarla əvəz olunacaq. Davam edilsin?",
            confirm = "Bərpa et", danger = true,
            onConfirm = {
                scope.launch {
                    runCatching { c.backup.restore(uri) }
                        .onSuccess { restartAsk = true }
                        .onFailure { snackbar.showSnackbar(it.message ?: "Bərpa alınmadı") }
                }
            }, onDismiss = { confirmRestore = null })
    }
    if (restartAsk) AlertDialog(
        onDismissRequest = {},
        title = { Text("Bərpa tamamlandı") },
        text = { Text("Dəyişikliklərin tətbiqi üçün proqram yenidən başladılacaq.") },
        confirmButton = { TextButton(onClick = { c.backup.restartApp() }) { Text("Yenidən başlat") } },
    )
}

@Composable
private fun Section(title: String, content: @Composable () -> Unit) {
    Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface)) {
        Column(Modifier.fillMaxWidth().padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            content()
        }
    }
}

@Composable
private fun SwitchRow(label: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth().toggleable(checked, role = Role.Switch, onValueChange = onChange).padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically) {
        Text(label, Modifier.weight(1f))
        Switch(checked, null)
    }
}
