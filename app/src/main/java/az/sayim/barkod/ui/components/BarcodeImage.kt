package az.sayim.barkod.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.google.zxing.BarcodeFormat
import com.google.zxing.EncodeHintType
import com.google.zxing.MultiFormatWriter

/** Barkod rəqəmlərinə görə formatı seçir: düzgün yoxlama rəqəmli EAN-13 / EAN-8 / UPC-A, əks halda Code 128. */
object BarcodeRender {
    private fun checksumOk(d: String): Boolean {
        if (d.isEmpty() || !d.all { it.isDigit() }) return false
        var sum = 0
        val body = d.dropLast(1)
        body.reversed().forEachIndexed { i, ch -> sum += (ch - '0') * if (i % 2 == 0) 3 else 1 }
        return (10 - sum % 10) % 10 == d.last() - '0'
    }

    fun format(code: String): BarcodeFormat = when {
        code.length == 13 && checksumOk(code) -> BarcodeFormat.EAN_13
        code.length == 8 && checksumOk(code) -> BarcodeFormat.EAN_8
        code.length == 12 && checksumOk(code) -> BarcodeFormat.UPC_A
        else -> BarcodeFormat.CODE_128
    }

    /** Barkodun zolaqlarını qaytarır (true = qara modul). Kodlaşdırıla bilməyən dəyər üçün null. */
    fun modules(code: String): BooleanArray? = runCatching {
        if (code.isBlank() || code.any { it.code > 126 || it.code < 32 }) return null
        val m = MultiFormatWriter().encode(code, format(code), 0, 1, mapOf(EncodeHintType.MARGIN to 0))
        BooleanArray(m.width) { m.get(it, 0) }
    }.getOrNull()
}

/**
 * Məhsulun barkoduna uyğun barkod şəkli (cihazda yaradılır, internet tələb etmir).
 * Ağ fonda çəkilir ki, qaranlıq temada da telefon/scanner ilə oxuna bilsin.
 */
@Composable
fun BarcodeImage(code: String, modifier: Modifier = Modifier, barHeight: Dp = 48.dp, showText: Boolean = true) {
    val bars = remember(code) { BarcodeRender.modules(code) } ?: return
    Column(
        modifier.background(Color.White, RoundedCornerShape(6.dp)).padding(horizontal = 8.dp, vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Canvas(Modifier.fillMaxWidth().height(barHeight)) {
            val w = size.width / bars.size
            var i = 0
            while (i < bars.size) {
                if (bars[i]) {
                    var j = i
                    while (j < bars.size && bars[j]) j++
                    drawRect(Color.Black, Offset(i * w, 0f), Size((j - i) * w, size.height))
                    i = j
                } else i++
            }
        }
        if (showText) Text(code, color = Color.Black, fontFamily = FontFamily.Monospace, fontSize = 12.sp, letterSpacing = 2.sp)
    }
}
