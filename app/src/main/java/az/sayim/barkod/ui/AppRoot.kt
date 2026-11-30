package az.sayim.barkod.ui

import androidx.compose.runtime.Composable
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import az.sayim.barkod.ui.screens.CountScreen
import az.sayim.barkod.ui.screens.HomeScreen
import az.sayim.barkod.ui.screens.ImportScreen
import az.sayim.barkod.ui.screens.PrintScreen
import az.sayim.barkod.ui.screens.ProductsScreen
import az.sayim.barkod.ui.screens.SessionListMode
import az.sayim.barkod.ui.screens.SessionResultScreen
import az.sayim.barkod.ui.screens.SessionsScreen
import az.sayim.barkod.ui.screens.SettingsScreen

object Routes {
    const val HOME = "home"
    const val PRODUCTS = "products"
    const val IMPORT = "import"
    const val SESSIONS = "sessions"
    const val HISTORY = "history"
    const val EXPORT = "export"
    const val SETTINGS = "settings"
    const val PRINT = "print"
    fun count(id: Long) = "count/$id"
    fun result(id: Long) = "result/$id"
}

@Composable
fun AppRoot() {
    val nav = rememberNavController()
    val back: () -> Unit = { if (!nav.popBackStack()) nav.navigate(Routes.HOME) }
    NavHost(nav, startDestination = Routes.HOME) {
        composable(Routes.HOME) { HomeScreen(onNavigate = { nav.navigate(it) { launchSingleTop = true } }) }
        composable(Routes.PRODUCTS) { ProductsScreen(onBack = back, onImport = { nav.navigate(Routes.IMPORT) }) }
        composable(Routes.IMPORT) { ImportScreen(onBack = back, onProducts = { nav.navigate(Routes.PRODUCTS) { popUpTo(Routes.HOME) } }) }
        composable(Routes.SESSIONS) {
            SessionsScreen(SessionListMode.ALL, onBack = back,
                onOpenCount = { nav.navigate(Routes.count(it)) }, onOpenResult = { nav.navigate(Routes.result(it)) })
        }
        composable(Routes.HISTORY) {
            SessionsScreen(SessionListMode.HISTORY, onBack = back,
                onOpenCount = { nav.navigate(Routes.count(it)) }, onOpenResult = { nav.navigate(Routes.result(it)) })
        }
        composable(Routes.EXPORT) {
            SessionsScreen(SessionListMode.EXPORT, onBack = back,
                onOpenCount = { nav.navigate(Routes.count(it)) }, onOpenResult = { nav.navigate(Routes.result(it)) })
        }
        composable(Routes.SETTINGS) { SettingsScreen(onBack = back) }
        composable(Routes.PRINT) { PrintScreen(onBack = back) }
        composable("count/{id}", arguments = listOf(navArgument("id") { type = NavType.LongType })) { e ->
            val id = e.arguments!!.getLong("id")
            CountScreen(id, onBack = back, onResult = { nav.navigate(Routes.result(id)) }, onPrint = { nav.navigate(Routes.PRINT) })
        }
        composable("result/{id}", arguments = listOf(navArgument("id") { type = NavType.LongType })) { e ->
            val id = e.arguments!!.getLong("id")
            SessionResultScreen(id, onBack = back, onContinue = {
                nav.navigate(Routes.count(id)) { popUpTo("result/{id}") { inclusive = true } }
            })
        }
    }
}
