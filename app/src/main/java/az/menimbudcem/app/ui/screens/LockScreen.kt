package az.menimbudcem.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Backspace
import androidx.compose.material.icons.rounded.Fingerprint
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Rəqəm klaviaturası ilə PIN daxiletmə (həm kilid, həm PIN qurulması üçün). */
@Composable
fun PinPad(
    title: String,
    subtitle: String?,
    error: String?,
    length: Int = 4,
    variableLength: Boolean = false,
    onBiometric: (() -> Unit)? = null,
    onComplete: (String) -> Unit,
) {
    var pin by remember(title) { mutableStateOf("") }
    LaunchedEffect(error) { if (error != null) pin = "" }
    val maxLen = if (variableLength) 6 else length

    Column(
        Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background).systemBarsPadding().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(Modifier.size(72.dp).clip(CircleShape).background(MaterialTheme.colorScheme.primaryContainer), contentAlignment = Alignment.Center) {
            Icon(Icons.Rounded.Lock, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(34.dp))
        }
        Spacer(Modifier.height(20.dp))
        Text(title, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
        if (subtitle != null) {
            Spacer(Modifier.height(6.dp))
            Text(subtitle, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant, textAlign = TextAlign.Center)
        }
        Spacer(Modifier.height(28.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            repeat(if (variableLength) maxOf(4, pin.length) else length) { i ->
                val filled = i < pin.length
                Box(
                    Modifier.size(16.dp).clip(CircleShape)
                        .background(if (filled) MaterialTheme.colorScheme.primary else Color.Transparent)
                        .border(2.dp, MaterialTheme.colorScheme.primary, CircleShape)
                )
            }
        }
        Spacer(Modifier.height(16.dp))
        Text(error ?: " ", color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center)
        Spacer(Modifier.height(24.dp))

        val keys = listOf("1", "2", "3", "4", "5", "6", "7", "8", "9", "bio", "0", "del")
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            keys.chunked(3).forEach { row ->
                Row(horizontalArrangement = Arrangement.spacedBy(22.dp)) {
                    row.forEach { k ->
                        when (k) {
                            "bio" -> Box(Modifier.size(72.dp), contentAlignment = Alignment.Center) {
                                if (onBiometric != null) IconButton(onClick = onBiometric, modifier = Modifier.size(64.dp)) {
                                    Icon(Icons.Rounded.Fingerprint, "Barmaq izi", Modifier.size(36.dp), tint = MaterialTheme.colorScheme.primary)
                                } else if (variableLength && pin.length >= 4) {
                                    TextButton(onClick = { onComplete(pin) }) { Text("OK") }
                                }
                            }
                            "del" -> Box(Modifier.size(72.dp), contentAlignment = Alignment.Center) {
                                IconButton(onClick = { pin = pin.dropLast(1) }, modifier = Modifier.size(64.dp)) {
                                    Icon(Icons.AutoMirrored.Rounded.Backspace, "Sil")
                                }
                            }
                            else -> FilledTonalButton(
                                onClick = {
                                    if (pin.length < maxLen) {
                                        pin += k
                                        if (!variableLength && pin.length == length) onComplete(pin)
                                        else if (variableLength && pin.length == maxLen) onComplete(pin)
                                    }
                                },
                                modifier = Modifier.size(72.dp).testTag("pin_$k"),
                                shape = CircleShape,
                                contentPadding = PaddingValues(0.dp),
                            ) { Text(k, fontSize = 26.sp) }
                        }
                    }
                }
            }
        }
    }
}

/** Tətbiq açılanda göstərilən kilid ekranı. */
@Composable
fun LockScreen(
    pinLength: Int,
    biometricAvailable: Boolean,
    onBiometric: () -> Unit,
    onPin: (String) -> String?,
) {
    var error by remember { mutableStateOf<String?>(null) }
    LaunchedEffect(Unit) { if (biometricAvailable) onBiometric() }
    PinPad(
        title = "Mənim Büdcəm",
        subtitle = "Davam etmək üçün PIN kodu daxil edin",
        error = error,
        length = pinLength,
        variableLength = pinLength == 0,
        onBiometric = if (biometricAvailable) onBiometric else null,
        onComplete = { error = onPin(it) },
    )
}
