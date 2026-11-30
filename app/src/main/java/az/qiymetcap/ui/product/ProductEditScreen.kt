package az.qiymetcap.ui.product

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Save
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import az.qiymetcap.appContainer
import az.qiymetcap.data.DuplicateBarcodeException
import az.qiymetcap.data.Product
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.AppTopBar
import az.qiymetcap.ui.components.BigButton
import az.qiymetcap.ui.components.ConfirmDialog
import az.qiymetcap.util.Fmt
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch

@Composable
fun ProductEditScreen(
    productId: Long?,
    initialBarcode: String?,
    pickedBarcode: StateFlow<String?>,
    onPickConsumed: () -> Unit,
    onScanBarcode: () -> Unit,
    onBack: () -> Unit,
) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    val snackbar = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val form = rememberProductFormState(initialBarcode.orEmpty())
    var loaded by rememberSaveable { mutableStateOf(false) }
    var original by remember { mutableStateOf<Product?>(null) }
    var confirmDelete by remember { mutableStateOf(false) }

    LaunchedEffect(productId) {
        if (productId != null) {
            val p = container.repository.getById(productId)
            original = p
            if (p != null && !loaded) form.fill(p)
        }
        loaded = true
    }
    LaunchedEffect(Unit) {
        pickedBarcode.collect { code ->
            if (code != null) {
                form.barcode.value = code
                onPickConsumed()
            }
        }
    }

    val isEdit = productId != null
    Scaffold(
        topBar = {
            AppTopBar(
                title = if (isEdit) "Məhsulu redaktə et" else "Yeni məhsul",
                onBack = onBack,
                actions = {
                    if (isEdit && original != null) {
                        IconButton(onClick = { confirmDelete = true }) {
                            Icon(Icons.Filled.Delete, "Sil", tint = MaterialTheme.colorScheme.error)
                        }
                    }
                },
            )
        },
        snackbarHost = { SnackbarHost(snackbar) },
        containerColor = MaterialTheme.colorScheme.background,
    ) { pad ->
        Column(
            Modifier.padding(pad).fillMaxSize().verticalScroll(rememberScrollState()).imePadding().padding(16.dp),
        ) {
            AppCard(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp)) {
                    ProductFormFields(form, settings.currency, barcodeEditable = true, onScanBarcode = onScanBarcode)
                    original?.let {
                        Spacer(Modifier.height(10.dp))
                        Text(
                            "Köhnə qiymət: ${Fmt.priceWithCurrency(it.price, settings.currency)}  •  Yenilənib: ${Fmt.dateTime(it.updatedAt)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    form.error.value?.let {
                        Spacer(Modifier.height(8.dp))
                        Text(it, color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
            BigButton("YADDA SAXLA", Icons.Filled.Save, {
                val p = form.toProduct(id = original?.id ?: 0) ?: return@BigButton
                scope.launch {
                    try {
                        container.repository.save(p)
                        onBack()
                    } catch (e: DuplicateBarcodeException) {
                        form.error.value = e.message
                    } catch (e: Exception) {
                        snackbar.showSnackbar("Xəta: ${e.message}")
                    }
                }
            })
        }
    }

    if (confirmDelete && original != null) {
        ConfirmDialog(
            title = "Məhsulu sil",
            text = "\"${original!!.name}\" bazadan silinsin?",
            confirmText = "Sil",
            destructive = true,
            onConfirm = {
                confirmDelete = false
                scope.launch {
                    container.repository.delete(original!!)
                    onBack()
                }
            },
            onDismiss = { confirmDelete = false },
        )
    }
}
