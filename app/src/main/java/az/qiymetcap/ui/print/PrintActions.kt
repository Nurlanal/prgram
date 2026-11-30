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

/**
 * Çap əməliyyatı: Bluetooth icazəsini soruşur, "Çap edilir..." pəncərəsini göstərir,
 * nəticəni snackbar ilə bildirir. Qaytarılan funksiya: (məhsul, nüsxə sayı).
 */
@Composable
fun rememberPrintAction(
    snackbar: SnackbarHostState,
    onNeedSetup: () -> Unit,
): (Product, Int) -> Unit {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val scope = rememberCoroutineScope()
    var busy by remember { mutableStateOf(false) }
    var pending by remember { mutableStateOf<Pair<Product, Int>?>(null) }

    val doPrint: (Product, Int) -> Unit = { product, copies ->
        val s = container.settings.current
        when {
            s.connectionType == ConnType.SYSTEM -> {
                val act = context.findActivity()
                if (act != null) container.printerManager.printWithSystem(act, product)
            }
            !container.printerManager.isConfigured(s) -> {
                scope.launch { snackbar.showSnackbar("Printer seçilməyib. Parametrlərdə printeri qurun.") }
                onNeedSetup()
            }
            else -> scope.launch {
                busy = true
                val r = container.printerManager.print(product, copies)
                busy = false
                snackbar.showSnackbar(r.message, withDismissAction = r is PrintResult.Fail)
            }
        }
    }

    val btPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        val p = pending
        pending = null
        if (p != null) {
            if (granted) doPrint(p.first, p.second)
            else scope.launch { snackbar.showSnackbar("Bluetooth icazəsi verilmədi") }
        }
    }

    if (busy) BusyDialog("Çap edilir…")

    return { product, copies ->
        val s = container.settings.current
        val needBt = s.connectionType == ConnType.BLUETOOTH && Build.VERSION.SDK_INT >= 31 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.BLUETOOTH_CONNECT) != PackageManager.PERMISSION_GRANTED
        if (needBt) {
            pending = product to copies
            btPermission.launch(Manifest.permission.BLUETOOTH_CONNECT)
        } else doPrint(product, copies)
    }
}
