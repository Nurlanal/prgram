package az.qiymetcap.ui.print

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import az.qiymetcap.appContainer
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.Product
import az.qiymetcap.print.PrintResult
import az.qiymetcap.ui.components.BusyDialog
import az.qiymetcap.ui.components.findActivity
import kotlinx.coroutines.launch

/** Tək məhsul çapı: (məhsul, nüsxə sayı). */
@Composable
fun rememberPrintAction(
    snackbar: SnackbarHostState,
    onNeedSetup: () -> Unit,
): (Product, Int) -> Unit {
    val batch = rememberBatchPrintAction(snackbar, onNeedSetup)
    return { p, copies -> batch(listOf(p to copies)) }
}

/**
 * Çoxlu etiket çapı: Bluetooth icazəsini soruşur, "Çap edilir..." pəncərəsini göstərir,
 * nəticəni snackbar ilə bildirir. Uğurlu çapdan sonra [onPrinted] çağırılır.
 */
@Composable
fun rememberBatchPrintAction(
    snackbar: SnackbarHostState,
    onNeedSetup: () -> Unit,
    onPrinted: (() -> Unit)? = null,
): (List<Pair<Product, Int>>) -> Unit {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf<String?>(null) }
    var pending by remember { mutableStateOf<List<Pair<Product, Int>>?>(null) }
    val printed by rememberUpdatedState(onPrinted)

    val doPrint: (List<Pair<Product, Int>>) -> Unit = { items ->
        val s = container.settings.current
        val total = items.sumOf { it.second }
        when {
            s.connectionType == ConnType.SYSTEM -> {
                val act = context.findActivity()
                if (act != null) scope.launch {
                    busy = "PDF hazırlanır…"
                    try { container.printerManager.printWithSystem(act, items) } catch (e: Exception) {
                        snackbar.showSnackbar("Çap xətası: ${e.message}")
                    }
                    busy = null
                }
            }
            !container.printerManager.isConfigured(s) -> {
                scope.launch { snackbar.showSnackbar("Printer seçilməyib. Parametrlərdə printeri qurun.") }
                onNeedSetup()
            }
            else -> scope.launch {
                busy = if (total > 1) "$total etiket çap edilir…" else "Çap edilir…"
                val r = if (items.size == 1) container.printerManager.print(items[0].first, items[0].second)
                else container.printerManager.printBatch(items)
                busy = null
                if (r is PrintResult.Ok) printed?.invoke()
                snackbar.showSnackbar(r.message, withDismissAction = r is PrintResult.Fail)
            }
        }
    }

    val btPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        val p = pending
        pending = null
        if (p != null) {
            if (granted) doPrint(p)
            else scope.launch { snackbar.showSnackbar("Bluetooth icazəsi verilmədi") }
        }
    }

    busy?.let { BusyDialog(it) }

    return { items ->
        val s = container.settings.current
        val needBt = s.connectionType == ConnType.BLUETOOTH && Build.VERSION.SDK_INT >= 31 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        if (needBt) {
            pending = items
            btPermission.launch(Manifest.permission.BLUETOOTH_CONNECT)
        } else doPrint(items)
    }
}
