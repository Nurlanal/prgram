package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.BuildConfig
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.CategoryType
import az.menimbudcem.app.data.model.Wallet
import az.menimbudcem.app.data.model.WalletType
import az.menimbudcem.app.data.prefs.AppSettings
import az.menimbudcem.app.data.prefs.ThemeMode
import az.menimbudcem.app.domain.BalanceCalculator
import az.menimbudcem.app.domain.DefaultData
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Validation
import az.menimbudcem.app.ui.components.*

/** "Hesabım" bölməsi: hesablar, borclar, kateqoriyalar, təhlükəsizlik, ehtiyat nüsxə, görünüş. */
@Composable
fun AccountScreen(
    ledger: Ledger,
    settings: AppSettings,
    onTheme: (ThemeMode) -> Unit,
    onWallets: () -> Unit,
    onDebts: () -> Unit,
    onCategories: () -> Unit,
    onDaily: () -> Unit,
    onSecurity: () -> Unit,
    onBackup: () -> Unit,
) {
    val total = remember(ledger) { BalanceCalculator.totalBalance(ledger) }
    LazyColumn(
        Modifier.fillMaxSize(),
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 8.dp, bottom = 120.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            AppCard {
                Text("Ümumi balans", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(Money.format(total), style = MaterialTheme.typography.headlineMedium)
                Text("${ledger.wallets.size} hesab · ${ledger.transactions.size} əməliyyat", style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        item { SectionTitle("Maliyyə") }
        item { MenuRow(Icons.Rounded.AccountBalanceWallet, "Pul kisələri (hesablar)", "Nağd, kart, digər · köçürmə", onWallets) }
        item { MenuRow(Icons.Rounded.Handshake, "Borclar", "Verdiyim və aldığım borclar", onDebts) }
        item { MenuRow(Icons.Rounded.Category, "Kateqoriyalar", "Öz kateqoriyanızı yaradın", onCategories) }
        item { MenuRow(Icons.Rounded.Today, "Günlük hesabat", "Əvvəlki günlərə baxın", onDaily) }
        item { SectionTitle("Təhlükəsizlik və məlumatlar") }
        item {
            MenuRow(Icons.Rounded.Lock, "PIN kod və barmaq izi",
                if (settings.pinEnabled) "Aktivdir" + (if (settings.biometricEnabled) " · barmaq izi ilə" else "") else "Söndürülüb", onSecurity)
        }
        item { MenuRow(Icons.Rounded.Backup, "Ehtiyat nüsxə və ixrac", "JSON backup, bərpa, CSV", onBackup) }
        item { SectionTitle("Görünüş") }
        item {
            AppCard {
                Text("Tema", style = MaterialTheme.typography.titleSmall)
                Spacer(Modifier.height(10.dp))
                SegmentedChoice(
                    listOf(ThemeMode.SYSTEM to "Sistem", ThemeMode.LIGHT to "İşıqlı", ThemeMode.DARK to "Qaranlıq"),
                    settings.themeMode, onTheme,
                )
            }
        }
        item {
            Column(Modifier.fillMaxWidth().padding(top = 16.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.CloudOff, null, Modifier.size(16.dp), tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Spacer(Modifier.width(6.dp))
                    Text("Tamamilə offline · məlumatlar yalnız bu telefonda", style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text("Mənim Büdcəm v${BuildConfig.VERSION_NAME}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
fun MenuRow(icon: ImageVector, title: String, subtitle: String?, onClick: () -> Unit, tint: Color = MaterialTheme.colorScheme.primary) {
    AppCard(onClick = onClick) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            IconBadge(icon, tint, size = 40.dp)
            Spacer(Modifier.width(14.dp))
            Column(Modifier.weight(1f)) {
                Text(title, style = MaterialTheme.typography.titleSmall)
                if (subtitle != null) Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

// ======================= Pul kisələri =======================

@Composable
fun WalletsScreen(
    ledger: Ledger,
    busy: Boolean,
    onSave: (Wallet, () -> Unit) -> Unit,
    onDelete: (Long) -> Unit,
    onTransfer: () -> Unit,
    onBack: () -> Unit,
) {
    val balances = remember(ledger) { BalanceCalculator.walletBalances(ledger) }
    var editing by remember { mutableStateOf<Wallet?>(null) }
    var deleting by remember { mutableStateOf<Wallet?>(null) }
    Scaffold(
        topBar = { AppTopBar("Pul kisələri", onBack) },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { editing = Wallet(name = "", type = WalletType.CARD) },
                icon = { Icon(Icons.Rounded.Add, null) }, text = { Text("Yeni hesab") },
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 100.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            item {
                AppCard {
                    Text("Bütün hesablar üzrə", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(Money.format(balances.values.sum()), style = MaterialTheme.typography.headlineSmall)
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(onClick = onTransfer, enabled = ledger.wallets.size > 1, modifier = Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.medium) {
                        Icon(Icons.Rounded.SwapHoriz, null); Spacer(Modifier.width(8.dp)); Text("Hesablar arasında köçürmə")
                    }
                    if (ledger.wallets.size < 2) Text("Köçürmə üçün ən azı iki hesab lazımdır.", style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            items(ledger.wallets, key = { it.id }) { w ->
                AppCard(onClick = { editing = w }) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconBadge(walletIcon(w.type), MaterialTheme.colorScheme.primary)
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text(w.name, style = MaterialTheme.typography.titleMedium)
                            Text("${walletTypeLabel(w.type)} · başlanğıc ${Money.format(w.initialBalance)}", style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Text(Money.format(balances[w.id] ?: 0), style = MaterialTheme.typography.titleMedium)
                        IconButton(onClick = { deleting = w }) { Icon(Icons.Rounded.Delete, "Sil", tint = MaterialTheme.colorScheme.onSurfaceVariant) }
                    }
                }
            }
        }
    }
    editing?.let { w -> WalletDialog(w, busy, onDismiss = { editing = null }) { onSave(it) { editing = null } } }
    deleting?.let { w ->
        ConfirmDialog("Hesab silinsin?", "\"${w.name}\" hesabı silinəcək. Əməliyyatları olan hesab silinə bilməz.",
            onConfirm = { onDelete(w.id) }, onDismiss = { deleting = null })
    }
}

@Composable
private fun WalletDialog(initial: Wallet, busy: Boolean, onDismiss: () -> Unit, onSave: (Wallet) -> Unit) {
    var name by remember { mutableStateOf(initial.name) }
    var type by remember { mutableStateOf(initial.type) }
    var amount by remember { mutableStateOf(if (initial.initialBalance == 0L) "" else Money.toInput(initial.initialBalance)) }
    var err by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (initial.id == 0L) "Yeni hesab" else "Hesabı redaktə et") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(name, { if (it.length <= 40) name = it }, label = { Text("Ad (məs: Kapital Bank kartı)") }, singleLine = true,
                    modifier = Modifier.fillMaxWidth())
                SegmentedChoice(listOf(WalletType.CASH to "Nağd", WalletType.CARD to "Kart", WalletType.OTHER to "Digər"), type, { type = it })
                AmountField(amount, { amount = it; err = null }, label = "Başlanğıc balans (boş = 0)", error = err)
            }
        },
        confirmButton = {
            TextButton(enabled = !busy, onClick = {
                val minor = if (amount.isBlank()) 0L else Money.parse(amount)
                when {
                    name.isBlank() -> err = "Hesabın adını daxil edin"
                    minor == null -> err = "Məbləğ düzgün deyil"
                    else -> onSave(initial.copy(name = name.trim(), type = type, initialBalance = minor))
                }
            }) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

// ======================= Kateqoriyalar =======================

@Composable
fun CategoriesScreen(
    ledger: Ledger,
    busy: Boolean,
    onSave: (Category, () -> Unit) -> Unit,
    onDelete: (Long) -> Unit,
    onBack: () -> Unit,
) {
    var tab by rememberSaveable { mutableStateOf(CategoryType.EXPENSE) }
    var editing by remember { mutableStateOf<Category?>(null) }
    var deleting by remember { mutableStateOf<Category?>(null) }
    val list = remember(ledger, tab) { ledger.categories.filter { it.type == tab } }
    Scaffold(
        topBar = { AppTopBar("Kateqoriyalar", onBack) },
        floatingActionButton = {
            ExtendedFloatingActionButton(
                onClick = { editing = Category(name = "", type = tab, iconKey = "cart", color = CategoryIcons.palette[6]) },
                icon = { Icon(Icons.Rounded.Add, null) }, text = { Text("Yeni kateqoriya") },
            )
        },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        LazyColumn(
            Modifier.padding(pad).fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, bottom = 100.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            item { SegmentedChoice(listOf(CategoryType.EXPENSE to "Xərc", CategoryType.INCOME to "Gəlir"), tab, { tab = it }) }
            item { Spacer(Modifier.height(6.dp)) }
            items(list, key = { it.id }) { c ->
                val protected = c.isDefault && c.name == DefaultData.otherNameFor(c.type)
                Row(
                    Modifier.fillMaxWidth().clip(MaterialTheme.shapes.medium).clickable { editing = c }.padding(vertical = 8.dp, horizontal = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    CategoryBadge(c, size = 40.dp)
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(c.name, style = MaterialTheme.typography.bodyLarge)
                        if (!c.isDefault) Text("Öz kateqoriyam", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    }
                    if (!protected) IconButton(onClick = { deleting = c }) {
                        Icon(Icons.Rounded.Delete, "Sil", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
    editing?.let { c -> CategoryDialog(c, busy, onDismiss = { editing = null }) { onSave(it) { editing = null } } }
    deleting?.let { c ->
        ConfirmDialog("Kateqoriya silinsin?",
            "\"${c.name}\" silinəcək. Bu kateqoriyadakı əməliyyatlar silinməyəcək, \"${DefaultData.otherNameFor(c.type)}\" kateqoriyasına keçiriləcək.",
            onConfirm = { onDelete(c.id) }, onDismiss = { deleting = null })
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CategoryDialog(initial: Category, busy: Boolean, onDismiss: () -> Unit, onSave: (Category) -> Unit) {
    var name by remember { mutableStateOf(initial.name) }
    var icon by remember { mutableStateOf(initial.iconKey) }
    var color by remember { mutableStateOf(initial.color) }
    var err by remember { mutableStateOf<String?>(null) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (initial.id == 0L) "Yeni kateqoriya" else "Kateqoriyanı redaktə et") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(name, { if (it.length <= 40) { name = it; err = null } }, label = { Text("Ad") }, singleLine = true,
                    isError = err != null, supportingText = err?.let { { Text(it) } }, modifier = Modifier.fillMaxWidth())
                Text("İkon", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    CategoryIcons.all.forEach { (key, vec) ->
                        val sel = key == icon
                        Box(
                            Modifier.size(40.dp).clip(MaterialTheme.shapes.small)
                                .background(if (sel) Color(color).copy(alpha = 0.2f) else MaterialTheme.colorScheme.surfaceContainerHigh)
                                .border(if (sel) 2.dp else 0.dp, if (sel) Color(color) else Color.Transparent, MaterialTheme.shapes.small)
                                .clickable { icon = key },
                            contentAlignment = Alignment.Center,
                        ) { Icon(vec, null, tint = if (sel) Color(color) else MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(22.dp)) }
                    }
                }
                Text("Rəng", style = MaterialTheme.typography.labelLarge)
                FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    CategoryIcons.palette.forEach { c ->
                        Box(
                            Modifier.size(30.dp).clip(CircleShape).background(Color(c))
                                .border(if (c == color) 3.dp else 0.dp, MaterialTheme.colorScheme.onSurface, CircleShape)
                                .clickable { color = c }
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(enabled = !busy, onClick = {
                if (name.isBlank()) err = "Adı daxil edin" else onSave(initial.copy(name = name.trim(), iconKey = icon, color = color))
            }) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}

// ======================= Təhlükəsizlik =======================

@Composable
fun SecurityScreen(
    settings: AppSettings,
    biometricAvailable: Boolean,
    onSetPin: () -> Unit,
    onDisablePin: () -> Unit,
    onBiometric: (Boolean) -> Unit,
    onBack: () -> Unit,
) {
    var confirmDisable by remember { mutableStateOf(false) }
    Scaffold(topBar = { AppTopBar("PIN kod və barmaq izi", onBack) }, containerColor = MaterialTheme.colorScheme.background) { pad ->
        Column(Modifier.padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            MenuRow(Icons.Rounded.Pin, if (settings.pinEnabled) "PIN kodu dəyiş" else "PIN kod qur",
                "Tətbiq hər açılanda PIN soruşulacaq", onSetPin)
            if (settings.pinEnabled) {
                AppCard {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        IconBadge(Icons.Rounded.Fingerprint, MaterialTheme.colorScheme.primary, size = 40.dp)
                        Spacer(Modifier.width(14.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Barmaq izi ilə açılış", style = MaterialTheme.typography.titleSmall)
                            Text(if (biometricAvailable) "PIN əvəzinə barmaq izi" else "Bu cihazda barmaq izi qeydə alınmayıb",
                                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Switch(settings.biometricEnabled && biometricAvailable, onBiometric, enabled = biometricAvailable)
                    }
                }
                MenuRow(Icons.Rounded.LockOpen, "PIN kodu söndür", "Tətbiq kilidsiz açılacaq", { confirmDisable = true }, MaterialTheme.colorScheme.error)
            }
            Text("PIN kod telefonda şifrələnmiş (heş) formada saxlanılır. 5 səhv cəhddən sonra 30 saniyəlik gözləmə tətbiq olunur.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
    if (confirmDisable) ConfirmDialog("PIN söndürülsün?", "Tətbiq kilidsiz açılacaq.", "Söndür", onConfirm = onDisablePin, onDismiss = { confirmDisable = false })
}

/** Yeni PIN qurulması: iki dəfə daxil edilir. */
@Composable
fun SetPinScreen(onDone: (String) -> Unit, onBack: () -> Unit) {
    var first by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    Scaffold(topBar = { AppTopBar("PIN kod", onBack) }) { pad ->
        Box(Modifier.padding(pad)) {
            if (first == null) {
                PinPad("Yeni PIN kod", "4-6 rəqəm daxil edin və OK basın", error, variableLength = true) { p ->
                    val e = Validation.pin(p)
                    if (e != null) error = e else { first = p; error = null }
                }
            } else {
                PinPad("PIN kodu təkrarlayın", "Eyni PIN kodu yenidən daxil edin", error, length = first!!.length) { p ->
                    if (p == first) onDone(p) else { error = "PIN kodlar uyğun gəlmir"; first = null }
                }
            }
        }
    }
}

// ======================= Ehtiyat nüsxə =======================

@Composable
fun BackupScreen(
    onExportJson: () -> Unit,
    onImportJson: () -> Unit,
    onExportCsv: () -> Unit,
    onWipe: () -> Unit,
    onBack: () -> Unit,
) {
    var confirmImport by remember { mutableStateOf(false) }
    var confirmWipe by remember { mutableStateOf(0) }
    Scaffold(topBar = { AppTopBar("Ehtiyat nüsxə və ixrac", onBack) }, containerColor = MaterialTheme.colorScheme.background) { pad ->
        Column(Modifier.padding(pad).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Bütün fayllar telefonun yaddaşında sizin seçdiyiniz qovluğa yazılır. Heç nə internetə göndərilmir.",
                style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            MenuRow(Icons.Rounded.SaveAlt, "JSON backup yarat", "Bütün məlumatların tam ehtiyat nüsxəsi", onExportJson)
            MenuRow(Icons.Rounded.Restore, "Backup-dan bərpa et", "JSON faylı seçin – mövcud məlumatlar əvəz olunacaq", { confirmImport = true })
            MenuRow(Icons.Rounded.TableChart, "CSV ixrac et", "Əməliyyatları Excel üçün ixrac edin", onExportCsv)
            Spacer(Modifier.height(16.dp))
            MenuRow(Icons.Rounded.DeleteForever, "Bütün məlumatları sil", "Hesablar, əməliyyatlar və borclar silinəcək",
                { confirmWipe = 1 }, MaterialTheme.colorScheme.error)
        }
    }
    if (confirmImport) ConfirmDialog(
        "Məlumatlar bərpa edilsin?",
        "Seçdiyiniz backup faylındakı məlumatlar hazırkı BÜTÜN məlumatları əvəz edəcək. Davam etməzdən əvvəl hazırkı məlumatların backup-ını yaratmağınız tövsiyə olunur.",
        "Fayl seç", destructive = true, onConfirm = onImportJson, onDismiss = { confirmImport = false },
    )
    if (confirmWipe == 1) ConfirmDialog(
        "Bütün məlumatlar silinsin?",
        "Bütün hesablar, əməliyyatlar, borclar və öz kateqoriyalarınız silinəcək. Bu addımı geri qaytarmaq olmaz.",
        "Davam et", onConfirm = { confirmWipe = 2 }, onDismiss = { if (confirmWipe == 1) confirmWipe = 0 },
    )
    if (confirmWipe == 2) ConfirmDialog(
        "Əminsiniz?",
        "Son təsdiq: bütün məlumatlar həmişəlik silinəcək.",
        "Hamısını sil", onConfirm = onWipe, onDismiss = { confirmWipe = 0 },
    )
}
