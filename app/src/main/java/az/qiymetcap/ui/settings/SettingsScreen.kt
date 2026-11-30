package az.qiymetcap.ui.settings

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Backup
import androidx.compose.material.icons.filled.Bluetooth
import androidx.compose.material.icons.filled.DeleteForever
import androidx.compose.material.icons.filled.DeleteSweep
import androidx.compose.material.icons.filled.Info
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Restore
import androidx.compose.material.icons.filled.Store
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material.icons.filled.Usb
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import az.qiymetcap.BuildConfig
import az.qiymetcap.appContainer
import az.qiymetcap.backup.BackupManager
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.Product
import az.qiymetcap.data.ProtocolType
import az.qiymetcap.print.BtDevice
import az.qiymetcap.print.LabelSpec
import az.qiymetcap.print.UsbPrinters
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.BusyDialog
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.ui.components.IconBubble
import az.qiymetcap.ui.print.rememberPrintAction
import az.qiymetcap.ui.theme.Orange
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.launch

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun SettingsScreen(onBack: () -> Unit) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val store = container.settings
    val s by store.flow.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    fun upd(t: (AppSettings) -> AppSettings) = store.update(t)

    var btDevices by remember { mutableStateOf<List<BtDevice>?>(null) }
    var busy by remember { mutableStateOf<String?>(null) }
    var confirmRestore by remember { mutableStateOf<BackupManager.Parsed?>(null) }
    var confirmDeleteAll by remember { mutableStateOf(false) }
    var confirmClearHistory by remember { mutableStateOf(false) }
    var usbRefresh by remember { mutableStateOf(0) }
    val testPrint = rememberPrintAction(snackbar, onNeedSetup = {})

    val btPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) btDevices = container.printerManager.pairedBluetoothDevices()
        else scope.launch { snackbar.showSnackbar("Bluetooth icazəsi verilmədi") }
    }
    val openBtList = {
        if (Build.VERSION.SDK_INT >= 31 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        ) btPermission.launch(Manifest.permission.BLUETOOTH_CONNECT)
        else btDevices = container.printerManager.pairedBluetoothDevices()
    }

    val backupLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) scope.launch {
            busy = "Backup yaradılır…"
            val msg = try {
                val info = container.backupManager.export(uri)
                "Backup saxlanıldı ✓ (${info.products} məhsul)"
            } catch (e: Exception) { "Backup alınmadı: ${e.message}" }
            busy = null
            snackbar.showSnackbar(msg)
        }
    }
    val restoreLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) scope.launch {
            busy = "Fayl oxunur…"
            try { confirmRestore = container.backupManager.read(uri) } catch (e: Exception) {
                snackbar.showSnackbar("Backup faylı oxunmadı: ${e.message}")
            }
            busy = null
        }
    }

    Scaffold(
        topBar = { AppTopBar("Parametrlər", onBack = onBack) },
        snackbarHost = { SnackbarHost(snackbar) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Column(
            Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).imePadding().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // ---------- Mağaza ----------
            Section("Mağaza", Icons.Filled.Store) {
                OutlinedTextField(s.storeName, { v -> upd { it.copy(storeName = v) } }, label = { Text("Mağaza adı (etiketdə çap olunur)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(s.currency, { v -> upd { it.copy(currency = v.take(6)) } }, label = { Text("Valyuta") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            }

            // ---------- Görünüş ----------
            Section("Görünüş və skaner", Icons.Filled.Palette) {
                Text("Mövzu", fontWeight = FontWeight.SemiBold)
                Chips(listOf("SYSTEM" to "Sistem", "LIGHT" to "Açıq (ağ)", "DARK" to "Tünd"), s.themeMode) { v -> upd { it.copy(themeMode = v) } }
                SwitchRow("Skan zamanı səs siqnalı", s.beep) { v -> upd { it.copy(beep = v) } }
                SwitchRow("Skan zamanı vibrasiya", s.vibrate) { v -> upd { it.copy(vibrate = v) } }
                SwitchRow("Skan edilən məhsulu çap siyahısına əlavə et", s.autoAddToQueue) { v -> upd { it.copy(autoAddToQueue = v) } }
            }

            // ---------- Etiket ----------
            Section("Etiket ölçüsü və formatı", Icons.Filled.LocalOffer) {
                val opts = LabelSpec.presets.map { it.id to it.title } + ("custom" to "Xüsusi ölçü")
                opts.forEach { (id, title) ->
                    Row(
                        Modifier.fillMaxWidth().selectable(s.labelSizeId == id) { upd { it.copy(labelSizeId = id) } }.padding(vertical = 2.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        RadioButton(s.labelSizeId == id, { upd { it.copy(labelSizeId = id) } })
                        Text(title)
                    }
                }
                if (s.labelSizeId == "custom") {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        NumberField("En (mm)", s.customWidthMm, Modifier.weight(1f)) { v -> upd { it.copy(customWidthMm = v) } }
                        NumberField("Hündürlük (mm)", s.customHeightMm, Modifier.weight(1f)) { v -> upd { it.copy(customHeightMm = v) } }
                    }
                }
                HorizontalDivider(Modifier.padding(vertical = 8.dp))
                Text("Çap formatı (etiketdə nə görünsün)", fontWeight = FontWeight.SemiBold)
                SwitchRow("Mağaza adı", s.showStoreName) { v -> upd { it.copy(showStoreName = v) } }
                SwitchRow("Barkod (xətlər)", s.showBarcode) { v -> upd { it.copy(showBarcode = v) } }
                SwitchRow("Barkodun rəqəmləri", s.showBarcodeDigits) { v -> upd { it.copy(showBarcodeDigits = v) } }
                SwitchRow("Məhsul kodu", s.showCode) { v -> upd { it.copy(showCode = v) } }
                SwitchRow("Çap tarixi", s.showDate) { v -> upd { it.copy(showDate = v) } }
                Spacer(Modifier.height(6.dp))
                Text("Etiketdə barkod formatı", fontWeight = FontWeight.SemiBold)
                Chips(listOf("AUTO" to "Avtomatik", "EAN13" to "EAN-13", "CODE128" to "Code 128"), s.labelBarcodeFormat) { v -> upd { it.copy(labelBarcodeFormat = v) } }
            }

            // ---------- Printer ----------
            Section("Printer bağlantısı", Icons.Filled.Print) {
                Chips(
                    listOf(ConnType.NONE to "Yoxdur", ConnType.BLUETOOTH to "Bluetooth", ConnType.WIFI to "Wi-Fi", ConnType.USB to "USB OTG", ConnType.SYSTEM to "Android çap"),
                    s.connectionType,
                ) { v -> upd { it.copy(connectionType = v) } }
                Spacer(Modifier.height(8.dp))
                when (s.connectionType) {
                    ConnType.BLUETOOTH -> {
                        Text(
                            if (s.btAddress.isBlank()) "Printer seçilməyib" else "Seçilib: ${s.btName} (${s.btAddress})",
                            fontWeight = FontWeight.Bold,
                            color = if (s.btAddress.isBlank()) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary,
                        )
                        Hint("Printer əvvəlcə telefonun Bluetooth parametrlərində cütləşdirilməlidir (PIN adətən 0000 və ya 1234).")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedButton(onClick = openBtList, modifier = Modifier.weight(1f)) {
                                Icon(Icons.Filled.Bluetooth, null); Spacer(Modifier.width(6.dp)); Text("Printer seç")
                            }
                            OutlinedButton(onClick = {
                                try { context.startActivity(Intent(Settings.ACTION_BLUETOOTH_SETTINGS)) } catch (_: Exception) {}
                            }, modifier = Modifier.weight(1f)) { Text("Cütləşdir") }
                        }
                    }
                    ConnType.WIFI -> {
                        OutlinedTextField(s.wifiHost, { v -> upd { it.copy(wifiHost = v.trim()) } }, label = { Text("Printerin IP ünvanı (məs: 192.168.1.100)") },
                            singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Uri), modifier = Modifier.fillMaxWidth())
                        Spacer(Modifier.height(8.dp))
                        OutlinedTextField(s.wifiPort.toString(), { v -> v.filter { it.isDigit() }.take(5).toIntOrNull()?.let { p -> upd { it.copy(wifiPort = p) } } },
                            label = { Text("Port") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.fillMaxWidth())
                        Hint("Telefon və printer eyni Wi-Fi şəbəkəsində olmalıdır. Əksər printerlər RAW port 9100 istifadə edir. Məlumat yalnız lokal şəbəkədə printerə gedir.")
                    }
                    ConnType.USB -> {
                        val devices = remember(usbRefresh) { UsbPrinters.list(context) }
                        if (devices.isEmpty()) Hint("USB printer tapılmadı. Printeri OTG kabeli ilə qoşub \"Yenilə\" basın.")
                        devices.forEach { d ->
                            val key = UsbPrinters.key(d)
                            Row(
                                Modifier.fillMaxWidth().selectable(s.usbDevice == key) { upd { it.copy(usbDevice = key, usbLabel = UsbPrinters.label(d)) } },
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                RadioButton(s.usbDevice == key, { upd { it.copy(usbDevice = key, usbLabel = UsbPrinters.label(d)) } })
                                Icon(Icons.Filled.Usb, null)
                                Spacer(Modifier.width(6.dp))
                                Text(UsbPrinters.label(d))
                            }
                        }
                        TextButton(onClick = { usbRefresh++ }) { Icon(Icons.Filled.Refresh, null); Spacer(Modifier.width(6.dp)); Text("Yenilə") }
                    }
                    ConnType.SYSTEM -> Hint("Android-in daxili çap xidmətindən istifadə olunur (Mopria, HP, Canon, Epson plaginləri və ya PDF-ə saxlamaq). Termal printerlər üçün Bluetooth/Wi-Fi/USB rejimi tövsiyə olunur.")
                    else -> Hint("Printer seçin. Printer olmadan da proqram qiymət axtarışı üçün tam işləyir.")
                }
                if (s.connectionType in listOf(ConnType.BLUETOOTH, ConnType.WIFI, ConnType.USB)) {
                    HorizontalDivider(Modifier.padding(vertical = 8.dp))
                    Text("Printer dili (protokol)", fontWeight = FontWeight.SemiBold)
                    Chips(listOf(ProtocolType.ESCPOS to "ESC/POS (çek)", ProtocolType.TSPL to "TSPL (etiket)"), s.protocol) { v -> upd { it.copy(protocol = v) } }
                    Hint("58/80 mm çek printerləri adətən ESC/POS, 40×30 etiket printerləri (Xprinter XP-365B, TSC, Gprinter) adətən TSPL istifadə edir.")
                    Text("Printer ölçüsü (DPI)", fontWeight = FontWeight.SemiBold)
                    Chips(listOf("203" to "203 dpi (8 nöqtə/mm)", "300" to "300 dpi"), s.dpi.toString()) { v -> upd { it.copy(dpi = v.toInt()) } }
                    if (s.protocol == ProtocolType.ESCPOS) {
                        SwitchRow("Çapdan sonra kağızı kəs (çek)", s.cutPaper) { v -> upd { it.copy(cutPaper = v) } }
                    } else {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            NumberField("Etiketlər arası boşluq (mm)", s.gapMm, Modifier.weight(1f)) { v -> upd { it.copy(gapMm = v) } }
                            NumberField("Tündlük (0-15)", s.darkness.toFloat(), Modifier.weight(1f)) { v -> upd { it.copy(darkness = v.toInt().coerceIn(0, 15)) } }
                        }
                    }
                }
                if (s.connectionType != ConnType.NONE) {
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(onClick = {
                        testPrint(Product(barcode = "4760012345678", name = "Test məhsul 1L", price = 2.50, code = "T-01", category = "Test"), 1)
                    }, modifier = Modifier.fillMaxWidth().height(52.dp)) {
                        Icon(Icons.Filled.Print, null); Spacer(Modifier.width(8.dp)); Text("Test çapı", fontWeight = FontWeight.Bold)
                    }
                }
            }

            // ---------- Excel ----------
            Section("Excel import parametrləri", Icons.Filled.TableChart) {
                SwitchRow("Sütunları başlığa görə avtomatik tanı", s.importAutoDetect) { v -> upd { it.copy(importAutoDetect = v) } }
                SwitchRow("İlk sətir başlıqdır", s.importHasHeader) { v -> upd { it.copy(importHasHeader = v) } }
                SwitchRow("Barkodun itmiş öndəki sıfırını bərpa et", s.importFixLeadingZeros) { v -> upd { it.copy(importFixLeadingZeros = v) } }
                Hint("Avtomatik tanınmadıqda istifadə olunan sütun nömrələri (A=1, B=2, ...; 0 = yoxdur):")
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    ColField("Ad", s.colName) { v -> upd { it.copy(colName = v) } }
                    ColField("Barkod", s.colBarcode) { v -> upd { it.copy(colBarcode = v) } }
                    ColField("Qiymət", s.colPrice) { v -> upd { it.copy(colPrice = v) } }
                    ColField("Kod", s.colCode) { v -> upd { it.copy(colCode = v) } }
                    ColField("Kateqoriya", s.colCategory) { v -> upd { it.copy(colCategory = v) } }
                }
            }

            // ---------- Məlumatlar ----------
            Section("Məlumatlar və backup", Icons.Filled.Backup) {
                AppCard(Modifier.fillMaxWidth(), containerColor = Orange.copy(alpha = 0.12f)) {
                    Row(Modifier.padding(12.dp)) {
                        Icon(Icons.Filled.WarningAmber, null, tint = Orange)
                        Spacer(Modifier.width(8.dp))
                        Text(
                            "Proqram silinərsə, bütün məhsul bazası telefondan silinəcək və geri qaytarılmayacaq. " +
                                "Mütəmadi backup yaradın və faylı başqa yerdə (kompüter, fləş) saxlayın.",
                            fontSize = 13.sp,
                        )
                    }
                }
                Spacer(Modifier.height(8.dp))
                Text("Son backup: ${if (s.lastBackupAt > 0) Fmt.dateTime(s.lastBackupAt) else "heç vaxt"}", fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(onClick = { backupLauncher.launch("QiymetCap_backup_${Fmt.fileStamp(System.currentTimeMillis())}.json") }, modifier = Modifier.weight(1f).height(52.dp)) {
                        Icon(Icons.Filled.Backup, null); Spacer(Modifier.width(6.dp)); Text("Backup yarat")
                    }
                    OutlinedButton(onClick = { restoreLauncher.launch(arrayOf("application/json", "application/octet-stream", "text/plain", "*/*")) }, modifier = Modifier.weight(1f).height(52.dp)) {
                        Icon(Icons.Filled.Restore, null); Spacer(Modifier.width(6.dp)); Text("Bərpa et")
                    }
                }
                Spacer(Modifier.height(4.dp))
                TextButton(onClick = { confirmClearHistory = true }) { Icon(Icons.Filled.DeleteSweep, null); Spacer(Modifier.width(6.dp)); Text("Skan tarixçəsini təmizlə") }
                TextButton(onClick = { confirmDeleteAll = true }) {
                    Icon(Icons.Filled.DeleteForever, null, tint = MaterialTheme.colorScheme.error); Spacer(Modifier.width(6.dp))
                    Text("Bütün məhsulları sil", color = MaterialTheme.colorScheme.error)
                }
            }

            // ---------- Haqqında ----------
            Section("Haqqında", Icons.Filled.Info) {
                Text("Qiymət Çap v${BuildConfig.VERSION_NAME}", fontWeight = FontWeight.Bold)
                Hint("Tam offline işləyir. Məhsullar yalnız bu telefonun lokal SQLite bazasında saxlanılır, heç bir serverə göndərilmir. Kamera yalnız barkod skan etmək üçün istifadə olunur.")
            }
            Spacer(Modifier.height(24.dp))
        }
    }

    busy?.let { BusyDialog(it) }

    btDevices?.let { list ->
        AlertDialog(
            onDismissRequest = { btDevices = null },
            title = { Text("Cütləşdirilmiş cihazlar") },
            text = {
                Column {
                    if (!container.printerManager.isBluetoothEnabled()) Text("Bluetooth söndürülüb. Bluetooth-u yandırın.", color = MaterialTheme.colorScheme.error)
                    if (list.isEmpty()) Text("Cütləşdirilmiş cihaz yoxdur. Əvvəlcə printeri telefonun Bluetooth parametrlərində cütləşdirin.")
                    list.forEach { d ->
                        Row(
                            Modifier.fillMaxWidth().selectable(s.btAddress == d.address) {
                                upd { it.copy(btAddress = d.address, btName = d.name) }; btDevices = null
                            }.padding(vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(Icons.Filled.Bluetooth, null, tint = MaterialTheme.colorScheme.primary)
                            Spacer(Modifier.width(10.dp))
                            Column {
                                Text(d.name, fontWeight = FontWeight.Bold)
                                Text(d.address, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { btDevices = null }) { Text("Bağla") } },
        )
    }

    confirmRestore?.let { parsed ->
        ConfirmDialog(
            title = "Backup-dan bərpa",
            text = "Faylda ${parsed.products.size} məhsul və ${parsed.history.size} skan qeydi var" +
                (if (parsed.createdAt > 0) " (${Fmt.dateTime(parsed.createdAt)})" else "") +
                ".\nHazırkı bütün məhsullar bu backup ilə ƏVƏZ ediləcək. Davam edilsin?",
            confirmText = "Bərpa et",
            destructive = true,
            onConfirm = {
                confirmRestore = null
                scope.launch {
                    busy = "Bərpa edilir…"
                    val msg = try { container.backupManager.restore(parsed); "Bərpa edildi ✓ (${parsed.products.size} məhsul)" } catch (e: Exception) { "Bərpa alınmadı: ${e.message}" }
                    busy = null
                    snackbar.showSnackbar(msg)
                }
            },
            onDismiss = { confirmRestore = null },
        )
    }
    if (confirmDeleteAll) {
        ConfirmDialog(
            title = "Bütün məhsulları sil",
            text = "Bazadakı bütün məhsullar silinəcək. Bu əməliyyat geri qaytarılmır!",
            confirmText = "Hamısını sil", destructive = true,
            onConfirm = { confirmDeleteAll = false; scope.launch { container.repository.deleteAllProducts(); snackbar.showSnackbar("Bütün məhsullar silindi") } },
            onDismiss = { confirmDeleteAll = false },
        )
    }
    if (confirmClearHistory) {
        ConfirmDialog(
            title = "Tarixçəni təmizlə", text = "Bütün skan tarixçəsi silinsin?",
            confirmText = "Təmizlə", destructive = true,
            onConfirm = { confirmClearHistory = false; scope.launch { container.repository.clearHistory(); snackbar.showSnackbar("Tarixçə təmizləndi") } },
            onDismiss = { confirmClearHistory = false },
        )
    }
}

@Composable
private fun Section(title: String, icon: ImageVector, content: @Composable () -> Unit) {
    AppCard(Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconBubble(icon, MaterialTheme.colorScheme.primary, 36)
                Spacer(Modifier.width(10.dp))
                Text(title, style = MaterialTheme.typography.titleMedium)
            }
            Spacer(Modifier.height(12.dp))
            content()
        }
    }
}

@Composable
private fun SwitchRow(title: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier.fillMaxWidth().selectable(checked) { onChange(!checked) }.padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(title, Modifier.weight(1f))
        Switch(checked, onChange)
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Chips(options: List<Pair<String, String>>, selected: String, onSelect: (String) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        options.forEach { (id, label) ->
            FilterChip(selected = selected == id, onClick = { onSelect(id) }, label = { Text(label) })
        }
    }
}

@Composable
private fun Hint(text: String) {
    Text(text, fontSize = 13.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 6.dp))
}

@Composable
private fun NumberField(label: String, value: Float, modifier: Modifier, onValue: (Float) -> Unit) {
    var text by remember { mutableStateOf(if (value % 1f == 0f) value.toInt().toString() else value.toString()) }
    OutlinedTextField(
        value = text,
        onValueChange = { v ->
            text = v.filter { it.isDigit() || it == '.' || it == ',' }
            text.replace(',', '.').toFloatOrNull()?.let(onValue)
        },
        label = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        modifier = modifier,
    )
}

@Composable
private fun ColField(label: String, value: Int, onValue: (Int) -> Unit) {
    var text by remember { mutableStateOf(value.toString()) }
    OutlinedTextField(
        value = text,
        onValueChange = { v ->
            text = v.filter { it.isDigit() }.take(2)
            text.toIntOrNull()?.let(onValue)
        },
        label = { Text(label) },
        singleLine = true,
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
        modifier = Modifier.width(96.dp),
    )
}
