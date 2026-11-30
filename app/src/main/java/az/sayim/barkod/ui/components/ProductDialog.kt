package az.sayim.barkod.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.launch

/**
 * Məhsul yaratma / redaktə dialoqu. [onSave] xəta mətni (və ya uğurda null) qaytarır.
 * Barkod sahəsinə Bluetooth/USB scanner birbaşa yaza bilər və ya kamera ilə oxumaq olar.
 */
@Composable
fun ProductDialog(
    initial: ProductEntity?,
    presetBarcode: String? = null,
    title: String = if (initial == null) "Yeni məhsul" else "Məhsulu redaktə et",
    lockBarcode: Boolean = false,
    onSave: suspend (ProductEntity) -> String?,
    onDelete: (() -> Unit)? = null,
    onDismiss: () -> Unit,
) {
    var barcode by remember { mutableStateOf(initial?.barcode ?: presetBarcode ?: "") }
    var name by remember { mutableStateOf(initial?.name ?: "") }
    var code by remember { mutableStateOf(initial?.code ?: "") }
    var price by remember { mutableStateOf(initial?.price?.takeIf { it != 0.0 }?.let { Fmt.qty(it).replace(",", "") } ?: "") }
    var sys by remember { mutableStateOf(initial?.systemQty?.let { Fmt.qty(it).replace(",", "") } ?: "") }
    var error by remember { mutableStateOf<String?>(null) }
    var scanning by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    if (scanning) ScanOnceDialog(onResult = { barcode = it; scanning = false }, onDismiss = { scanning = false })

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(
                    value = barcode, onValueChange = { barcode = it.trim() }, label = { Text("Barkod") },
                    singleLine = true, modifier = Modifier.fillMaxWidth(), enabled = !lockBarcode,
                    supportingText = { if (!lockBarcode) Text("Scanner ilə oxudun, kamera ilə skan edin və ya yazın") },
                    trailingIcon = {
                        if (!lockBarcode) IconButton(onClick = { scanning = true }) { Icon(Icons.Default.QrCodeScanner, "Kamera ilə oxu") }
                    },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Next),
                )
                if (barcode.isNotBlank()) BarcodeImage(barcode.trim(), Modifier.fillMaxWidth(), barHeight = 64.dp)
                OutlinedTextField(value = name, onValueChange = { name = it }, label = { Text("Məhsul adı *") },
                    modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next))
                OutlinedTextField(value = code, onValueChange = { code = it }, label = { Text("Məhsul kodu") },
                    singleLine = true, modifier = Modifier.fillMaxWidth(), keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next))
                OutlinedTextField(value = price, onValueChange = { price = it }, label = { Text("Qiymət") },
                    singleLine = true, modifier = Modifier.fillMaxWidth(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Next))
                OutlinedTextField(value = sys, onValueChange = { sys = it }, label = { Text("Sistem üzrə miqdar") },
                    singleLine = true, modifier = Modifier.fillMaxWidth(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Done))
                error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                if (onDelete != null) TextButton(onClick = { onDelete(); onDismiss() }) {
                    Text("Məhsulu sil", color = MaterialTheme.colorScheme.error)
                }
            }
        },
        confirmButton = {
            TextButton(onClick = {
                if (name.isBlank()) { error = "Məhsul adı boş ola bilməz"; return@TextButton }
                val p = (initial ?: ProductEntity(barcode = null, name = "")).copy(
                    barcode = barcode.ifBlank { null }, name = name, code = code,
                    price = Fmt.parseNumber(price) ?: 0.0, systemQty = Fmt.parseNumber(sys),
                )
                scope.launch {
                    val err = onSave(p)
                    if (err == null) onDismiss() else error = err
                }
            }) { Text("Yadda saxla") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Ləğv et") } },
    )
}
