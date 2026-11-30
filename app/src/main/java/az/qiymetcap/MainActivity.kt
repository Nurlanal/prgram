package az.qiymetcap

import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import az.qiymetcap.ui.history.HistoryScreen
import az.qiymetcap.ui.home.HomeScreen
import az.qiymetcap.ui.importer.ImportScreen
import az.qiymetcap.ui.print.PrintScreen
import az.qiymetcap.ui.product.ProductEditScreen
import az.qiymetcap.ui.product.ProductResultScreen
import az.qiymetcap.ui.product.ProductsScreen
import az.qiymetcap.ui.scanner.ScannerScreen
import az.qiymetcap.ui.settings.SettingsScreen
import az.qiymetcap.ui.theme.QiymetCapTheme

object Routes {
    const val HOME = "home"
    const val SCAN = "scan"
    const val PRODUCTS = "products"
    const val HISTORY = "history"
    const val IMPORT = "import"
    const val SETTINGS = "settings"
    const val PRINT = "print"
    const val QUEUE = "queue"
    const val SCAN_QUEUE = "scan?queue=true"
    fun scan(pick: Boolean = false) = if (pick) "scan?pick=true" else "scan"
    fun result(barcode: String) = "result/${Uri.encode(barcode)}"
    fun edit(id: Long? = null, barcode: String? = null): String {
        val parts = buildList {
            if (id != null) add("id=$id")
            if (barcode != null) add("barcode=${Uri.encode(barcode)}")
        }
        return if (parts.isEmpty()) "edit" else "edit?" + parts.joinToString("&")
    }
    fun print(productId: Long? = null) = if (productId != null) "print?productId=$productId" else "print"
}

/** Testlər üçün naviqasiya girişi. */
@androidx.annotation.VisibleForTesting
internal object NavHook {
    var controller: NavHostController? = null
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val container = appContainer()
        setContent {
            val settings by container.settings.flow.collectAsStateWithLifecycle()
            QiymetCapTheme(themeMode = settings.themeMode) {
                val nav = rememberNavController()
                NavHook.controller = nav
                AppNavHost(nav)
            }
        }
    }
}

@Composable
fun AppNavHost(nav: NavHostController) {
    NavHost(
        navController = nav,
        startDestination = Routes.HOME,
        enterTransition = { fadeIn() },
        exitTransition = { fadeOut() },
    ) {
        composable(Routes.HOME) {
            HomeScreen(onNavigate = { nav.navigate(it) })
        }
        composable(
            "scan?pick={pick}&queue={queue}",
            arguments = listOf(
                navArgument("pick") { type = NavType.BoolType; defaultValue = false },
                navArgument("queue") { type = NavType.BoolType; defaultValue = false },
            ),
        ) { entry ->
            val pick = entry.arguments?.getBoolean("pick") ?: false
            ScannerScreen(
                pickMode = pick,
                queueMode = entry.arguments?.getBoolean("queue") ?: false,
                onAddNew = { code -> nav.navigate(Routes.edit(barcode = code)) },
                onBack = { nav.popBackStack() },
                onResult = { code ->
                    if (pick) {
                        nav.previousBackStackEntry?.savedStateHandle?.set("picked_barcode", code)
                        nav.popBackStack()
                    } else {
                        nav.navigate(Routes.result(code))
                    }
                },
            )
        }
        composable(
            "result/{barcode}",
            arguments = listOf(navArgument("barcode") { type = NavType.StringType }),
        ) { entry ->
            val barcode = entry.arguments?.getString("barcode").orEmpty()
            ProductResultScreen(
                barcode = barcode,
                onBack = { nav.popBackStack() },
                onNewScan = {
                    // Skanerə qayıt (əgər skanerdən gəlmişiksə) və ya yenisini aç
                    if (!nav.popBackStack("scan?pick={pick}&queue={queue}", inclusive = false)) {
                        nav.navigate(Routes.scan()) { popUpTo(Routes.HOME) }
                    }
                },
                onEdit = { id -> nav.navigate(Routes.edit(id = id)) },
                onOpenPrint = { id -> nav.navigate(Routes.print(id)) },
                onOpenSettings = { nav.navigate(Routes.SETTINGS) },
                onOpenQueue = { nav.navigate(Routes.QUEUE) },
            )
        }
        composable(Routes.QUEUE) {
            az.qiymetcap.ui.print.QueueScreen(
                onBack = { nav.popBackStack() },
                onScan = { nav.navigate(Routes.SCAN_QUEUE) },
                onOpenSettings = { nav.navigate(Routes.SETTINGS) },
                onOpenProduct = { id -> nav.navigate(Routes.print(id)) },
            )
        }
        composable(Routes.PRODUCTS) {
            ProductsScreen(
                onBack = { nav.popBackStack() },
                onEdit = { id -> nav.navigate(Routes.edit(id = id)) },
                onAdd = { nav.navigate(Routes.edit()) },
                onImport = { nav.navigate(Routes.IMPORT) },
                onPrint = { id -> nav.navigate(Routes.print(id)) },
                onOpenQueue = { nav.navigate(Routes.QUEUE) },
            )
        }
        composable(
            "edit?id={id}&barcode={barcode}",
            arguments = listOf(
                navArgument("id") { type = NavType.LongType; defaultValue = -1L },
                navArgument("barcode") { type = NavType.StringType; nullable = true; defaultValue = null },
            ),
        ) { entry ->
            val id = entry.arguments?.getLong("id") ?: -1L
            val barcode = entry.arguments?.getString("barcode")
            val picked = entry.savedStateHandle.getStateFlow<String?>("picked_barcode", null)
            ProductEditScreen(
                productId = id.takeIf { it > 0 },
                initialBarcode = barcode,
                pickedBarcode = picked,
                onPickConsumed = { entry.savedStateHandle["picked_barcode"] = null },
                onScanBarcode = { nav.navigate(Routes.scan(pick = true)) },
                onBack = { nav.popBackStack() },
            )
        }
        composable(Routes.HISTORY) {
            HistoryScreen(
                onBack = { nav.popBackStack() },
                onOpen = { code -> nav.navigate(Routes.result(code)) },
            )
        }
        composable(
            "print?productId={productId}",
            arguments = listOf(navArgument("productId") { type = NavType.LongType; defaultValue = -1L }),
        ) { entry ->
            val id = entry.arguments?.getLong("productId") ?: -1L
            PrintScreen(
                productId = id.takeIf { it > 0 },
                onBack = { nav.popBackStack() },
                onOpenSettings = { nav.navigate(Routes.SETTINGS) },
            )
        }
        composable(Routes.IMPORT) {
            ImportScreen(
                onBack = { nav.popBackStack() },
                onOpenProducts = { nav.navigate(Routes.PRODUCTS) { popUpTo(Routes.HOME) } },
                onOpenSettings = { nav.navigate(Routes.SETTINGS) },
            )
        }
        composable(Routes.SETTINGS) {
            SettingsScreen(onBack = { nav.popBackStack() })
        }
    }
}
