package az.qiymetcap.ui.home

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AddBox
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.LocalOffer
import androidx.compose.material.icons.filled.Print
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.UploadFile
import androidx.compose.material.icons.filled.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.qiymetcap.Routes
import az.qiymetcap.appContainer
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.ScanRecord
import az.qiymetcap.ui.components.AppCard
import az.qiymetcap.ui.components.IconBubble
import az.qiymetcap.ui.theme.Blue
import az.qiymetcap.ui.theme.Orange
import az.qiymetcap.ui.theme.Purple
import az.qiymetcap.ui.theme.RedSoft
import az.qiymetcap.ui.theme.headerBrush
import az.qiymetcap.util.Fmt

@Composable
fun HomeScreen(onNavigate: (String) -> Unit) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    val settings by container.settings.flow.collectAsState()
    val count by container.repository.productCount.collectAsState(initial = 0)
    val recent by remember { container.repository.recentScans(8) }.collectAsState(initial = emptyList())
    val printerState by container.printerManager.state.collectAsState()
    val queueCount by container.repository.queueLabelCount.collectAsState(initial = 0)

    if (!settings.warningShown) {
        AlertDialog(
            onDismissRequest = {},
            icon = { Icon(Icons.Filled.WarningAmber, null, tint = Orange) },
            title = { Text("Xoş gəlmisiniz!") },
            text = {
                Text(
                    "Qiymət Çap tam OFFLINE işləyir: məhsullar yalnız bu telefonda saxlanılır və heç bir serverə göndərilmir.\n\n" +
                        "⚠ Diqqət: proqram silinərsə və ya telefon sıfırlanarsa bütün məhsul bazası itəcək. " +
                        "Parametrlər → \"Backup yarat\" ilə mütəmadi ehtiyat nüsxə saxlayın."
                )
            },
            confirmButton = {
                Button(onClick = { container.settings.update { it.copy(warningShown = true) } }) { Text("Başa düşdüm") }
            },
        )
    }

    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        Column(
            Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(bottom = 110.dp),
        ) {
            // ---- Yaşıl başlıq ----
            Box(
                Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(bottomStart = 32.dp, bottomEnd = 32.dp))
                    .background(headerBrush())
                    .statusBarsPadding()
                    .padding(start = 20.dp, end = 20.dp, top = 12.dp, bottom = 22.dp),
            ) {
                Column {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Box(
                            Modifier.size(42.dp).background(Color.White.copy(alpha = 0.25f), CircleShape),
                            contentAlignment = Alignment.Center,
                        ) { Icon(Icons.Filled.LocalOffer, null, tint = Color.White) }
                        Spacer(Modifier.width(12.dp))
                        Column(Modifier.weight(1f)) {
                            Text("Qiymət Çap", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 22.sp)
                            Text(settings.storeName, color = Color.White.copy(alpha = 0.85f), fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        Box(
                            Modifier
                                .clip(RoundedCornerShape(50))
                                .background(Color.White.copy(alpha = 0.22f))
                                .padding(horizontal = 12.dp, vertical = 6.dp),
                        ) {
                            Text("● OFFLINE", color = Color.White, fontSize = 12.sp, fontWeight = FontWeight.Bold)
                        }
                    }
                    Spacer(Modifier.height(20.dp))
                    Text("Bugünkü vəziyyət", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 18.sp)
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        StatCard("Məhsul sayı", count.toString(), Modifier.weight(1f), progress = null)
                        StatCard(
                            "Son import",
                            if (settings.lastImportAt > 0) Fmt.date(settings.lastImportAt) else "—",
                            Modifier.weight(1f),
                            sub = if (settings.lastImportAt > 0) Fmt.time(settings.lastImportAt) else "edilməyib",
                        )
                        val configured = container.printerManager.isConfigured(settings)
                        val pColor = when {
                            !configured -> RedSoft
                            printerState.lastOk == false -> Orange
                            else -> MaterialTheme.colorScheme.primary
                        }
                        StatCard(
                            "Printer",
                            when (settings.connectionType) {
                                ConnType.BLUETOOTH -> "Bluetooth"
                                ConnType.WIFI -> "Wi-Fi"
                                ConnType.USB -> "USB"
                                ConnType.SYSTEM -> "Sistem"
                                else -> "Yoxdur"
                            },
                            Modifier.weight(1f).clickable { onNavigate(Routes.SETTINGS) },
                            sub = when {
                                !configured -> "qoşulmayıb"
                                printerState.lastOk == true -> "hazırdır ✓"
                                printerState.lastOk == false -> "xəta"
                                else -> "seçilib"
                            },
                            dotColor = pColor,
                        )
                    }
                }
            }

            // ---- Böyük skan düyməsi ----
            Surface(
                onClick = { onNavigate(Routes.scan()) },
                shape = RoundedCornerShape(24.dp),
                color = MaterialTheme.colorScheme.primary,
                modifier = Modifier
                    .padding(horizontal = 16.dp, vertical = 16.dp)
                    .fillMaxWidth()
                    .height(96.dp),
                shadowElevation = 4.dp,
            ) {
                Row(Modifier.padding(horizontal = 20.dp), verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier.size(60.dp).background(Color.White.copy(alpha = 0.22f), RoundedCornerShape(18.dp)),
                        contentAlignment = Alignment.Center,
                    ) { Icon(Icons.Filled.QrCodeScanner, null, tint = Color.White, modifier = Modifier.size(36.dp)) }
                    Spacer(Modifier.width(16.dp))
                    Column(Modifier.weight(1f)) {
                        Text("BARKOD SKAN ET", color = Color.White, fontWeight = FontWeight.ExtraBold, fontSize = 20.sp)
                        Text("Kamera ilə qiyməti dərhal tap", color = Color.White.copy(alpha = 0.9f), fontSize = 14.sp)
                    }
                    Icon(Icons.Filled.ChevronRight, null, tint = Color.White, modifier = Modifier.size(32.dp))
                }
            }

            // ---- Menyu ----
            val items = listOf(
                MenuItem("EXCEL İMPORT", "Məhsulları yüklə", Icons.Filled.UploadFile, Color(0xFF1D9E5B), Routes.IMPORT),
                MenuItem("MƏHSULLAR", "$count məhsul", Icons.Filled.Inventory2, Blue, Routes.PRODUCTS),
                MenuItem("SON SKANLAR", "Tarixçə", Icons.Filled.History, Purple, Routes.HISTORY),
                MenuItem("QİYMƏT ÇAP", if (queueCount > 0) "$queueCount etiket siyahıda" else "Çap siyahısı", Icons.Filled.Print, Orange, Routes.QUEUE),
                MenuItem("YENİ MƏHSUL", "Əl ilə əlavə et", Icons.Filled.AddBox, Color(0xFF00A3A3), Routes.edit()),
                MenuItem("PARAMETRLƏR", "Printer, etiket", Icons.Filled.Settings, Color(0xFF6B7A72), Routes.SETTINGS),
            )
            Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                items.chunked(2).forEach { pair ->
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        pair.forEach { MenuCard(it, Modifier.weight(1f)) { onNavigate(it.route) } }
                    }
                }
            }

            // ---- Son skanlar ----
            if (recent.isNotEmpty()) {
                Row(Modifier.padding(start = 20.dp, end = 12.dp, top = 22.dp, bottom = 8.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text("Son skanlar", style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                    Text(
                        "Hamısı",
                        color = MaterialTheme.colorScheme.primary,
                        fontWeight = FontWeight.Bold,
                        modifier = Modifier.clip(RoundedCornerShape(8.dp)).clickable { onNavigate(Routes.HISTORY) }.padding(8.dp),
                    )
                }
                LazyRow(contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(recent, key = { it.id }) { r -> RecentCard(r, settings.currency) { onNavigate(Routes.result(r.barcode)) } }
                }
            }
        }

        // ---- Alt panel (şəkildəki kimi ortada skan düyməsi) ----
        BottomBar(
            modifier = Modifier.align(Alignment.BottomCenter),
            onScan = { onNavigate(Routes.scan()) },
            onSettings = { onNavigate(Routes.SETTINGS) },
        )
    }
}

private data class MenuItem(val title: String, val subtitle: String, val icon: ImageVector, val color: Color, val route: String)

@Composable
private fun MenuCard(item: MenuItem, modifier: Modifier, onClick: () -> Unit) {
    AppCard(modifier = modifier.height(118.dp), onClick = onClick) {
        Column(Modifier.padding(16.dp).fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
            IconBubble(item.icon, item.color, 44)
            Column {
                Text(item.title, fontWeight = FontWeight.ExtraBold, fontSize = 15.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(item.subtitle, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            }
        }
    }
}

@Composable
private fun StatCard(title: String, value: String, modifier: Modifier, sub: String? = null, progress: Float? = null, dotColor: Color? = null) {
    Surface(modifier = modifier.height(92.dp), shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.surface) {
        Column(Modifier.padding(horizontal = 10.dp, vertical = 10.dp), verticalArrangement = Arrangement.SpaceBetween) {
            Text(title, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (dotColor != null) {
                    Box(Modifier.size(8.dp).background(dotColor, CircleShape))
                    Spacer(Modifier.width(5.dp))
                }
                Text(value, fontWeight = FontWeight.ExtraBold, fontSize = 16.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            if (sub != null) Text(sub, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            else Box(
                Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(2.dp)).background(Orange.copy(alpha = 0.25f))
            ) { Box(Modifier.fillMaxWidth(progress ?: 0.6f).height(4.dp).background(Orange)) }
        }
    }
}

@Composable
private fun RecentCard(r: ScanRecord, currency: String, onClick: () -> Unit) {
    AppCard(modifier = Modifier.width(170.dp), onClick = onClick) {
        Column(Modifier.padding(14.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    if (r.found) Icons.Filled.CheckCircle else Icons.Filled.WarningAmber, null,
                    tint = if (r.found) MaterialTheme.colorScheme.primary else RedSoft, modifier = Modifier.size(18.dp),
                )
                Spacer(Modifier.width(6.dp))
                Text(Fmt.time(r.scannedAt), fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Spacer(Modifier.height(6.dp))
            Text(r.name ?: "Tapılmadı", fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
            Text(r.barcode, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant, maxLines = 1)
            if (r.price != null) {
                Spacer(Modifier.height(4.dp))
                Text(Fmt.priceWithCurrency(r.price, currency), fontWeight = FontWeight.ExtraBold, color = MaterialTheme.colorScheme.primary, fontSize = 18.sp)
            }
        }
    }
}

@Composable
private fun BottomBar(modifier: Modifier, onScan: () -> Unit, onSettings: () -> Unit) {
    Box(modifier.fillMaxWidth()) {
        Surface(
            modifier = Modifier.fillMaxWidth().align(Alignment.BottomCenter),
            color = MaterialTheme.colorScheme.surface,
            shadowElevation = 12.dp,
            shape = RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp),
        ) {
            Row(
                Modifier.navigationBarsPadding().height(72.dp).padding(horizontal = 24.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                    Icon(Icons.Filled.Home, null, tint = MaterialTheme.colorScheme.primary)
                    Text("Ana səhifə", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                    Box(Modifier.padding(top = 2.dp).size(5.dp).background(MaterialTheme.colorScheme.primary, CircleShape))
                }
                Spacer(Modifier.width(80.dp))
                Column(
                    Modifier.weight(1f).clip(RoundedCornerShape(12.dp)).clickable(onClick = onSettings).padding(vertical = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(Icons.Filled.Settings, null, tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Parametrlər", fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        Surface(
            onClick = onScan,
            shape = CircleShape,
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier
                .align(Alignment.TopCenter)
                .offset(y = (-26).dp)
                .size(72.dp),
            shadowElevation = 10.dp,
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(Icons.Filled.QrCodeScanner, "Skan et", tint = Color.White, modifier = Modifier.size(34.dp))
            }
        }
    }
}
