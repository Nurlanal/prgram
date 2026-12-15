package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.unit.dp
import az.menimbudcem.app.domain.Validation
import az.menimbudcem.app.ui.components.AmountField
import az.menimbudcem.app.ui.theme.Fin

/** İlk açılış: istifadəçi öz başlanğıc balansını daxil edir (demo məlumat yaradılmır). */
@Composable
fun OnboardingScreen(busy: Boolean, onFinish: (cash: Long, card: Long?) -> Unit) {
    var cash by remember { mutableStateOf("") }
    var withCard by remember { mutableStateOf(false) }
    var card by remember { mutableStateOf("") }
    var cashErr by remember { mutableStateOf<String?>(null) }
    var cardErr by remember { mutableStateOf<String?>(null) }

    fun parseOptional(s: String): Pair<Long?, String?> {
        if (s.isBlank()) return 0L to null
        return when (val r = Validation.amount(s)) {
            is Validation.AmountResult.Ok -> r.minor to null
            is Validation.AmountResult.Error ->
                if (s.trim().replace(',', '.').toDoubleOrNull() == 0.0) 0L to null else null to r.message
        }
    }

    Column(
        Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).systemBarsPadding().imePadding()
            .verticalScroll(rememberScrollState()).padding(24.dp),
    ) {
        Spacer(Modifier.height(24.dp))
        Box(
            Modifier.size(80.dp).clip(MaterialTheme.shapes.large)
                .background(Brush.linearGradient(listOf(Fin.colors.heroStart, Fin.colors.heroEnd))),
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.Rounded.AccountBalanceWallet, null, tint = Fin.colors.onHero, modifier = Modifier.size(40.dp)) }
        Spacer(Modifier.height(24.dp))
        Text("Mənim Büdcəm", style = MaterialTheme.typography.headlineMedium)
        Spacer(Modifier.height(8.dp))
        Text(
            "Gəlir və xərclərinizi asanlıqla idarə edin. Başlamaq üçün hazırda əlinizdə olan pulu daxil edin.",
            style = MaterialTheme.typography.bodyLarge, color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.CloudOff, null, Modifier.size(18.dp), tint = MaterialTheme.colorScheme.secondary)
            Spacer(Modifier.width(8.dp))
            Text("İnternet tələb olunmur. Bütün məlumatlar yalnız telefonunuzda saxlanılır.",
                style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.secondary)
        }
        Spacer(Modifier.height(28.dp))
        Text("Nağd pul – başlanğıc balans", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(8.dp))
        AmountField(cash, { cash = it; cashErr = null }, Modifier.testTag("onb_cash"), label = "Məbləğ (boş = 0)", error = cashErr)
        Spacer(Modifier.height(16.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Checkbox(withCard, { withCard = it })
            Text("Bank kartı hesabı da yarat")
        }
        if (withCard) {
            AmountField(card, { card = it; cardErr = null }, label = "Kartdakı məbləğ (boş = 0)", error = cardErr)
        }
        Spacer(Modifier.height(8.dp))
        Text("Sonradan \"Hesabım → Pul kisələri\" bölməsindən başqa hesablar əlavə edə və balansları dəyişə bilərsiniz.",
            style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(28.dp))
        Button(
            onClick = {
                val (c, ce) = parseOptional(cash)
                val (k, ke) = if (withCard) parseOptional(card) else (null to null)
                cashErr = ce; cardErr = ke
                if (ce == null && ke == null && c != null) onFinish(c, if (withCard) (k ?: 0L) else null)
            },
            enabled = !busy,
            modifier = Modifier.fillMaxWidth().height(56.dp).testTag("onb_start"),
            shape = MaterialTheme.shapes.medium,
        ) { Text("Başla") }
    }
}
