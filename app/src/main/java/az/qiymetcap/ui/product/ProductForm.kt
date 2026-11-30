package az.qiymetcap.ui.product

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import az.qiymetcap.data.Product
import az.qiymetcap.util.Fmt

class ProductFormState(
    val name: MutableState<String>,
    val barcode: MutableState<String>,
    val price: MutableState<String>,
    val code: MutableState<String>,
    val category: MutableState<String>,
    val error: MutableState<String?>,
) {
    fun fill(p: Product) {
        name.value = p.name
        barcode.value = p.barcode
        price.value = Fmt.price(p.price)
        code.value = p.code
        category.value = p.category
    }

    /** Doğrulama: uğurlu olarsa Product qaytarır, əks halda [error] doldurulur. */
    fun toProduct(id: Long = 0): Product? {
        val n = name.value.trim()
        val b = barcode.value.trim()
        val pr = Fmt.parsePrice(price.value)
        error.value = when {
            n.isEmpty() -> "Məhsul adını daxil edin"
            b.isEmpty() -> "Barkodu daxil edin"
            b.any { it.isWhitespace() } -> "Barkodda boşluq ola bilməz"
            pr == null -> "Qiyməti düzgün daxil edin (məs: 2.50)"
            pr < 0 -> "Qiymət mənfi ola bilməz"
            else -> null
        }
        if (error.value != null) return null
        return Product(id = id, barcode = b, name = n, price = pr!!, code = code.value.trim(), category = category.value.trim())
    }
}

@Composable
fun rememberProductFormState(initialBarcode: String = ""): ProductFormState = ProductFormState(
    name = rememberSaveable { mutableStateOf("") },
    barcode = rememberSaveable { mutableStateOf(initialBarcode) },
    price = rememberSaveable { mutableStateOf("") },
    code = rememberSaveable { mutableStateOf("") },
    category = rememberSaveable { mutableStateOf("") },
    error = rememberSaveable { mutableStateOf<String?>(null) },
)

@Composable
fun ProductFormFields(
    form: ProductFormState,
    currency: String,
    barcodeEditable: Boolean = true,
    onScanBarcode: (() -> Unit)? = null,
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        OutlinedTextField(
            value = form.name.value,
            onValueChange = { form.name.value = it; form.error.value = null },
            label = { Text("Məhsul adı *") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = form.barcode.value,
            onValueChange = { form.barcode.value = it.trim(); form.error.value = null },
            label = { Text("Barkod *") },
            singleLine = true,
            enabled = barcodeEditable,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Ascii, imeAction = ImeAction.Next),
            trailingIcon = if (onScanBarcode != null && barcodeEditable) {
                { IconButton(onClick = onScanBarcode) { Icon(Icons.Filled.QrCodeScanner, "Barkodu skan et") } }
            } else null,
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = form.price.value,
            onValueChange = { v -> form.price.value = v.filter { it.isDigit() || it == '.' || it == ',' }; form.error.value = null },
            label = { Text("Satış qiyməti *") },
            suffix = { Text(currency) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal, imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = form.code.value,
            onValueChange = { form.code.value = it },
            label = { Text("Məhsul kodu (istəyə görə)") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )
        OutlinedTextField(
            value = form.category.value,
            onValueChange = { form.category.value = it },
            label = { Text("Kateqoriya (istəyə görə)") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}
