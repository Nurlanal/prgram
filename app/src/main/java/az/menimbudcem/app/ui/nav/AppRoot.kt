package az.menimbudcem.app.ui.nav

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.ui.AppStage
import az.menimbudcem.app.ui.AppViewModel
import az.menimbudcem.app.ui.PinResult
import az.menimbudcem.app.ui.components.IconBadge
import az.menimbudcem.app.ui.screens.*
import az.menimbudcem.app.ui.theme.Fin
import java.time.LocalDate
import java.time.format.DateTimeFormatter

object Routes {
    const val HOME = "home"
    const val HISTORY = "history"
    const val STATS = "stats"
    const val ACCOUNT = "account"
    const val TX = "tx?type={type}&id={id}"
    const val DAILY = "daily?date={date}"
    const val DEBTS = "debts"
    const val DEBT_EDIT = "debt_edit?id={id}"
    const val DEBT = "debt/{id}"
    const val WALLETS = "wallets"
    const val CATEGORIES = "categories"
    const val SECURITY = "security"
    const val SET_PIN = "set_pin"
    const val BACKUP = "backup"

    fun tx(type: TxType, id: Long = 0) = "tx?type=${type.name}&id=$id"
    fun daily(date: LocalDate) = "daily?date=$date"
    fun debtEdit(id: Long = 0) = "debt_edit?id=$id"
    fun debt(id: Long) = "debt/$id"
}

private data class Tab(val route: String, val label: String, val icon: ImageVector)

private val tabs = listOf(
    Tab(Routes.HOME, "Ana səhifə", Icons.Rounded.Home),
    Tab(Routes.HISTORY, "Tarixçə", Icons.AutoMirrored.Rounded.ReceiptLong),
    Tab(Routes.STATS, "Statistika", Icons.Rounded.BarChart),
    Tab(Routes.ACCOUNT, "Hesabım", Icons.Rounded.Person),
)

/** Biometrik autentifikasiya üçün Activity tərəfindən verilən interfeys. */
interface BiometricBridge {
    fun isAvailable(): Boolean
    fun authenticate(onSuccess: () -> Unit)
    /** Fayl seçicisi açılarkən tətbiqin yenidən kilidlənməməsi üçün. */
    fun suppressNextLock()
}

@Composable
fun AppRoot(vm: AppViewModel, bio: BiometricBridge) {
    val stage by vm.stage.collectAsStateWithLifecycle()
    val locked by vm.locked.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val ledger by vm.ledger.collectAsStateWithLifecycle()
    val busy by vm.busy.collectAsStateWithLifecycle()

    when {
        locked && settings.pinEnabled -> {
            val bioOk = settings.biometricEnabled && bio.isAvailable()
            LockScreen(
                pinLength = settings.pinLength,
                biometricAvailable = bioOk,
                onBiometric = { bio.authenticate { vm.unlock() } },
                onPin = { pin ->
                    when (val r = vm.tryPin(pin)) {
                        PinResult.Ok -> null
                        is PinResult.Wrong -> "PIN səhvdir. Qalan cəhd: ${r.attemptsLeft}"
                        is PinResult.Blocked -> "Çox səhv cəhd. ${r.seconds} saniyə gözləyin."
                    }
                },
            )
        }
        stage == AppStage.LOADING || ledger == null -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        stage == AppStage.ONBOARDING -> OnboardingScreen(busy) { cash, card -> vm.finishOnboarding(cash, card) }
        else -> MainNav(vm, ledger!!, bio)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MainNav(vm: AppViewModel, ledger: Ledger, bio: BiometricBridge) {
    val nav = rememberNavController()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val busy by vm.busy.collectAsStateWithLifecycle()
    val snackbar = remember { SnackbarHostState() }
    var addSheet by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) { vm.messages.collect { snackbar.showSnackbar(it) } }

    val stamp = remember { LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE) }
    val exportJson = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { it?.let(vm::exportJson) }
    val importJson = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { it?.let(vm::importJson) }
    val exportCsv = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { it?.let(vm::exportCsv) }

    val backStack by nav.currentBackStackEntryAsState()
    val route = backStack?.destination?.route
    val isTab = tabs.any { it.route == route } || route == null

    Scaffold(
        snackbarHost = { SnackbarHost(snackbar) },
        topBar = {
            if (isTab) {
                CenterAlignedTopAppBar(
                    title = { Text(tabs.firstOrNull { it.route == route }?.label?.let { if (it == "Ana səhifə") "Mənim Büdcəm" else it } ?: "Mənim Büdcəm") },
                    colors = TopAppBarDefaults.centerAlignedTopAppBarColors(containerColor = MaterialTheme.colorScheme.background),
                )
            }
        },
        bottomBar = { if (isTab) BottomBar(nav, route) { addSheet = true } },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        NavHost(
            nav, startDestination = Routes.HOME,
            modifier = Modifier.padding(if (isTab) pad else PaddingValues(0.dp)),
        ) {
            composable(Routes.HOME) {
                HomeScreen(
                    ledger,
                    onAddExpense = { nav.navigate(Routes.tx(TxType.EXPENSE)) },
                    onAddIncome = { nav.navigate(Routes.tx(TxType.INCOME)) },
                    onOpenTx = { nav.navigate(editRoute(ledger, it)) },
                    onOpenDaily = { nav.navigate(Routes.daily(LocalDate.now(Dates.zone))) },
                    onOpenHistory = { nav.switchTab(Routes.HISTORY) },
                    onOpenDebts = { nav.navigate(Routes.DEBTS) },
                    onOpenWallets = { nav.navigate(Routes.WALLETS) },
                )
            }
            composable(Routes.HISTORY) { HistoryScreen(ledger) { nav.navigate(editRoute(ledger, it)) } }
            composable(Routes.STATS) { StatsScreen(ledger) }
            composable(Routes.ACCOUNT) {
                AccountScreen(
                    ledger, settings, vm::setTheme,
                    onWallets = { nav.navigate(Routes.WALLETS) },
                    onDebts = { nav.navigate(Routes.DEBTS) },
                    onCategories = { nav.navigate(Routes.CATEGORIES) },
                    onDaily = { nav.navigate(Routes.daily(LocalDate.now(Dates.zone))) },
                    onSecurity = { nav.navigate(Routes.SECURITY) },
                    onBackup = { nav.navigate(Routes.BACKUP) },
                )
            }
            composable(
                Routes.TX,
                arguments = listOf(
                    navArgument("type") { type = NavType.StringType; defaultValue = TxType.EXPENSE.name },
                    navArgument("id") { type = NavType.LongType; defaultValue = 0L },
                ),
            ) { e ->
                TransactionEditorScreen(
                    ledger,
                    initialType = TxType.valueOf(e.arguments?.getString("type") ?: TxType.EXPENSE.name),
                    txId = e.arguments?.getLong("id") ?: 0L,
                    busy = busy,
                    onSave = vm::saveTransaction,
                    onDelete = { vm.deleteTransaction(it) },
                    onManageCategories = { nav.navigate(Routes.CATEGORIES) },
                    onBack = { nav.popBackStack() },
                )
            }
            composable(Routes.DAILY, arguments = listOf(navArgument("date") { type = NavType.StringType; nullable = true })) { e ->
                val date = e.arguments?.getString("date")?.let { runCatching { LocalDate.parse(it) }.getOrNull() } ?: LocalDate.now(Dates.zone)
                DailyReportScreen(ledger, date, onOpenTx = { nav.navigate(editRoute(ledger, it)) }, onBack = { nav.popBackStack() })
            }
            composable(Routes.DEBTS) {
                DebtsScreen(ledger, onAdd = { nav.navigate(Routes.debtEdit()) }, onOpen = { nav.navigate(Routes.debt(it)) }, onBack = { nav.popBackStack() })
            }
            composable(Routes.DEBT_EDIT, arguments = listOf(navArgument("id") { type = NavType.LongType; defaultValue = 0L })) { e ->
                DebtEditorScreen(ledger, e.arguments?.getLong("id") ?: 0L, busy, vm::saveDebt) { nav.popBackStack() }
            }
            composable(Routes.DEBT, arguments = listOf(navArgument("id") { type = NavType.LongType })) { e ->
                val id = e.arguments?.getLong("id") ?: 0L
                DebtDetailScreen(
                    ledger, id, busy,
                    onEdit = { nav.navigate(Routes.debtEdit(id)) },
                    onDelete = { vm.deleteDebt(id) { nav.popBackStack() } },
                    onAddPayment = vm::addDebtPayment,
                    onDeletePayment = vm::deleteDebtPayment,
                    onBack = { nav.popBackStack() },
                )
            }
            composable(Routes.WALLETS) {
                WalletsScreen(ledger, busy, vm::saveWallet, vm::deleteWallet,
                    onTransfer = { nav.navigate(Routes.tx(TxType.TRANSFER)) }, onBack = { nav.popBackStack() })
            }
            composable(Routes.CATEGORIES) {
                CategoriesScreen(ledger, busy, vm::saveCategory, vm::deleteCategory) { nav.popBackStack() }
            }
            composable(Routes.SECURITY) {
                SecurityScreen(
                    settings, bio.isAvailable(),
                    onSetPin = { nav.navigate(Routes.SET_PIN) },
                    onDisablePin = vm::clearPin,
                    onBiometric = { enable ->
                        if (enable) bio.authenticate { vm.setBiometric(true) } else vm.setBiometric(false)
                    },
                    onBack = { nav.popBackStack() },
                )
            }
            composable(Routes.SET_PIN) {
                SetPinScreen(onDone = { vm.setPin(it); nav.popBackStack() }, onBack = { nav.popBackStack() })
            }
            composable(Routes.BACKUP) {
                BackupScreen(
                    onExportJson = { bio.suppressNextLock(); exportJson.launch("menim-budcem-backup-$stamp.json") },
                    onImportJson = { bio.suppressNextLock(); importJson.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) },
                    onExportCsv = { bio.suppressNextLock(); exportCsv.launch("menim-budcem-emeliyyatlar-$stamp.csv") },
                    onWipe = vm::wipeAll,
                    onBack = { nav.popBackStack() },
                )
            }
        }
    }

    if (addSheet) {
        ModalBottomSheet(onDismissRequest = { addSheet = false }, sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)) {
            Column(Modifier.padding(start = 16.dp, end = 16.dp, bottom = 32.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("Nə əlavə edirsiniz?", style = MaterialTheme.typography.titleLarge, modifier = Modifier.padding(bottom = 6.dp))
                SheetAction(Icons.Rounded.Remove, "Xərc", "Alış-veriş, yemək, ödənişlər", Fin.colors.expense, "sheet_expense") {
                    addSheet = false; nav.navigate(Routes.tx(TxType.EXPENSE))
                }
                SheetAction(Icons.Rounded.Add, "Gəlir", "Maaş, əlavə iş, digər gəlir", Fin.colors.income, "sheet_income") {
                    addSheet = false; nav.navigate(Routes.tx(TxType.INCOME))
                }
                if (ledger.wallets.size > 1) SheetAction(Icons.Rounded.SwapHoriz, "Köçürmə", "Hesablar arasında pul köçür", Fin.colors.transfer, "sheet_transfer") {
                    addSheet = false; nav.navigate(Routes.tx(TxType.TRANSFER))
                }
                SheetAction(Icons.Rounded.Handshake, "Borc", "Borc verdim / borc aldım", MaterialTheme.colorScheme.primary, "sheet_debt") {
                    addSheet = false; nav.navigate(Routes.debtEdit())
                }
            }
        }
    }
}

private fun editRoute(ledger: Ledger, id: Long): String {
    val t = ledger.transactions.firstOrNull { it.id == id }
    return Routes.tx(t?.type ?: TxType.EXPENSE, id)
}

private fun NavHostController.switchTab(route: String) = navigate(route) {
    popUpTo(Routes.HOME) { saveState = true }
    launchSingleTop = true
    restoreState = true
}

@Composable
private fun SheetAction(icon: ImageVector, title: String, subtitle: String, color: Color, tag: String, onClick: () -> Unit) {
    Surface(onClick = onClick, shape = MaterialTheme.shapes.large, color = MaterialTheme.colorScheme.surfaceContainerHigh, modifier = Modifier.fillMaxWidth().testTag(tag)) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            IconBadge(icon, color)
            Spacer(Modifier.width(14.dp))
            Column {
                Text(title, style = MaterialTheme.typography.titleMedium)
                Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@Composable
private fun BottomBar(nav: NavHostController, route: String?, onAdd: () -> Unit) {
    NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer, tonalElevation = 0.dp) {
        tabs.take(2).forEach { t -> TabItem(t, route == t.route) { nav.switchTab(t.route) } }
        // Ortada böyük "+" düyməsi
        Box(Modifier.weight(1f), contentAlignment = Alignment.Center) {
            LargeFloatingActionButton(
                onClick = onAdd,
                modifier = Modifier.size(60.dp).testTag("fab_add"),
                shape = MaterialTheme.shapes.large,
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                elevation = FloatingActionButtonDefaults.elevation(4.dp),
            ) { Icon(Icons.Rounded.Add, "Əlavə et", Modifier.size(34.dp)) }
        }
        tabs.drop(2).forEach { t -> TabItem(t, route == t.route) { nav.switchTab(t.route) } }
    }
}

@Composable
private fun RowScope.TabItem(t: Tab, selected: Boolean, onClick: () -> Unit) {
    NavigationBarItem(
        selected = selected,
        onClick = onClick,
        icon = { Icon(t.icon, null) },
        label = { Text(t.label, maxLines = 1, style = MaterialTheme.typography.labelSmall) },
        modifier = Modifier.testTag("tab_${t.route}"),
    )
}
