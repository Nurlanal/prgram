package az.neontetris.ui

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import az.neontetris.GameViewModel
import az.neontetris.Screen
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@Composable
private fun SubScreen(title: String, vm: GameViewModel, content: @Composable () -> Unit) {
    BackHandler { vm.navigate(Screen.MENU) }
    Box(
        Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Neon.bg2, Neon.bg)))
    ) {
        Column(
            Modifier
                .fillMaxSize()
                .systemBarsPadding()
                .padding(horizontal = 18.dp)
        ) {
            ScreenHeader(title) { vm.navigate(Screen.MENU) }
            Spacer(Modifier.height(8.dp))
            Column(
                Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
            ) {
                content()
                Spacer(Modifier.height(24.dp))
            }
        }
    }
}

@Composable
private fun SectionTitle(text: String, color: Color = Neon.cyan) {
    Text(
        text,
        color = color,
        fontSize = 13.sp,
        fontWeight = FontWeight.Bold,
        letterSpacing = 3.sp,
        modifier = Modifier.padding(top = 14.dp, bottom = 8.dp),
    )
}

@Composable
private fun Card(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    val shape = RoundedCornerShape(14.dp)
    Column(
        modifier
            .fillMaxWidth()
            .clip(shape)
            .background(Neon.panel, shape)
            .border(1.dp, Neon.border, shape)
            .padding(horizontal = 16.dp, vertical = 6.dp)
    ) { content() }
}

// ======================================================================= HIGH SCORES

@Composable
fun HighScoresScreen(vm: GameViewModel) {
    val scores by vm.highScores.collectAsState()
    val stats by vm.stats.collectAsState()
    val df = remember { SimpleDateFormat("dd.MM.yyyy", Locale.getDefault()) }

    SubScreen("HIGH SCORES", vm) {
        SectionTitle("TOP 10", Neon.yellow)
        Card {
            if (scores.isEmpty()) {
                Text(
                    "Hələ nəticə yoxdur. İlk oyununu oyna!",
                    color = Neon.dim,
                    fontSize = 14.sp,
                    modifier = Modifier.padding(vertical = 14.dp),
                )
            } else {
                scores.forEachIndexed { i, s ->
                    val medal = when (i) {
                        0 -> Neon.yellow
                        1 -> Color(0xFFC9D1E8)
                        2 -> Neon.orange
                        else -> Neon.dim
                    }
                    Row(
                        Modifier
                            .fillMaxWidth()
                            .padding(vertical = 9.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            "${i + 1}",
                            color = medal,
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Black,
                            modifier = Modifier.width(32.dp),
                        )
                        Column(Modifier.weight(1f)) {
                            Text(s.score.toString(), color = Neon.text, fontSize = 18.sp, fontWeight = FontWeight.Bold)
                            Text(
                                "LV ${s.level} • ${s.lines} xətt • ${df.format(Date(s.timestamp))}",
                                color = Neon.dim,
                                fontSize = 12.sp,
                            )
                        }
                    }
                }
            }
        }

        SectionTitle("STATİSTİKA", Neon.green)
        Card {
            StatRow("Oynanılan oyunlar", stats.gamesPlayed.toString())
            StatRow("Ən yüksək xal", stats.bestScore.toString())
            StatRow("Ən yüksək səviyyə", stats.bestLevel.toString())
            StatRow("Bir oyunda ən çox xətt", stats.bestLines.toString())
            StatRow("Ümumi silinən xətlər", stats.totalLines.toString())
            StatRow("Ümumi xal", stats.totalScore.toString())
            StatRow("TETRIS sayı (4 xətt)", stats.tetrises.toString())
            StatRow("Ən uzun combo", stats.maxCombo.toString())
            StatRow("Yerləşdirilən fiqurlar", stats.piecesPlaced.toString())
            StatRow("Oyun vaxtı", formatDuration(stats.playTimeMs))
            val avg = if (stats.gamesPlayed > 0) stats.totalScore / stats.gamesPlayed else 0L
            StatRow("Orta xal", avg.toString(), last = true)
        }
    }
}

@Composable
private fun StatRow(label: String, value: String, last: Boolean = false) {
    Column {
        Row(
            Modifier
                .fillMaxWidth()
                .padding(vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(label, color = Neon.dim, fontSize = 14.sp, modifier = Modifier.weight(1f))
            Text(value, color = Neon.text, fontSize = 15.sp, fontWeight = FontWeight.Bold)
        }
        if (!last) Box(
            Modifier
                .fillMaxWidth()
                .height(1.dp)
                .background(Neon.border)
        )
    }
}

private fun formatDuration(ms: Long): String {
    val totalSec = ms / 1000
    val h = totalSec / 3600
    val m = (totalSec % 3600) / 60
    val s = totalSec % 60
    return when {
        h > 0 -> "${h} saat ${m} dəq"
        m > 0 -> "${m} dəq ${s} san"
        else -> "${s} san"
    }
}

// ======================================================================= SETTINGS

@Composable
fun SettingsScreen(vm: GameViewModel) {
    val settings by vm.settings.collectAsState()
    var confirmReset by remember { mutableStateOf(false) }

    SubScreen("SETTINGS", vm) {
        SectionTitle("SƏS VƏ VİBRASİYA", Neon.purple)
        Card {
            ToggleRow("Səs effektləri", "Döndərmə, xətt silinməsi və s.", settings.sound) { vm.setSound(it) }
            Divider()
            ToggleRow("Vibrasiya", "Fiqur yerləşəndə və xətt silinəndə", settings.vibration) { vm.setVibration(it) }
        }

        SectionTitle("OYUN", Neon.cyan)
        Card {
            ToggleRow("Kölgə fiqur", "Fiqurun düşəcəyi yeri göstər", settings.ghost) { vm.setGhost(it) }
            Divider()
            Row(
                Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("Başlanğıc səviyyə", color = Neon.text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Text("Yeni oyun bu səviyyədən başlayır", color = Neon.dim, fontSize = 12.sp)
                }
                IconSquareButton(size = 40.dp, icon = { iconLeft(it) }) {
                    vm.setStartLevel(settings.startLevel - 1)
                }
                Text(
                    settings.startLevel.toString(),
                    color = Neon.cyan,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Black,
                    modifier = Modifier.padding(horizontal = 14.dp),
                )
                IconSquareButton(size = 40.dp, icon = { iconRight(it) }) {
                    vm.setStartLevel(settings.startLevel + 1)
                }
            }
        }

        SectionTitle("MƏLUMATLAR", Neon.red)
        Card {
            Row(
                Modifier
                    .fillMaxWidth()
                    .padding(vertical = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Column(Modifier.weight(1f)) {
                    Text("Rekordları sıfırla", color = Neon.text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
                    Text("High score və statistikanı silir", color = Neon.dim, fontSize = 12.sp)
                }
                TextButton(onClick = { confirmReset = true }) {
                    Text("SIFIRLA", color = Neon.red, fontWeight = FontWeight.Bold, letterSpacing = 1.sp)
                }
            }
        }
    }

    if (confirmReset) {
        AlertDialog(
            onDismissRequest = { confirmReset = false },
            containerColor = Neon.panel2,
            title = { Text("Əminsiniz?", color = Neon.text, fontWeight = FontWeight.Bold) },
            text = { Text("Bütün rekordlar və statistika silinəcək. Bu əməliyyatı geri qaytarmaq olmaz.", color = Neon.dim) },
            confirmButton = {
                TextButton(onClick = {
                    vm.resetRecords()
                    confirmReset = false
                }) { Text("SİL", color = Neon.red, fontWeight = FontWeight.Bold) }
            },
            dismissButton = {
                TextButton(onClick = { confirmReset = false }) { Text("LƏĞV ET", color = Neon.cyan) }
            },
        )
    }
}

@Composable
private fun ToggleRow(title: String, subtitle: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(title, color = Neon.text, fontSize = 16.sp, fontWeight = FontWeight.SemiBold)
            Text(subtitle, color = Neon.dim, fontSize = 12.sp)
        }
        Switch(
            checked = checked,
            onCheckedChange = onChange,
            colors = SwitchDefaults.colors(
                checkedThumbColor = Neon.bg,
                checkedTrackColor = Neon.cyan,
                checkedBorderColor = Neon.cyan,
                uncheckedThumbColor = Neon.dim,
                uncheckedTrackColor = Neon.panel2,
                uncheckedBorderColor = Neon.border,
            ),
        )
    }
}

@Composable
private fun Divider() {
    Box(
        Modifier
            .fillMaxWidth()
            .height(1.dp)
            .background(Neon.border)
    )
}

// ======================================================================= ABOUT

@Composable
fun AboutScreen(vm: GameViewModel) {
    SubScreen("ABOUT", vm) {
        Column(
            Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(12.dp))
            Box(Modifier.size(90.dp)) {
                PiecePreview(az.neontetris.game.PieceType.T, Modifier.fillMaxSize())
            }
            Text("NEON TETRIS", color = Neon.text, fontSize = 26.sp, fontWeight = FontWeight.Black, letterSpacing = 3.sp)
            Text("Versiya 1.0.0", color = Neon.dim, fontSize = 13.sp)
            Spacer(Modifier.height(8.dp))
        }

        SectionTitle("HAQQINDA", Neon.cyan)
        Card {
            Text(
                "Klassik Tetris qaydaları ilə müasir neon dizaynlı oyun. Tətbiq tam internetsiz işləyir: " +
                    "reklam, server, izləmə və ya onlayn xidmət yoxdur. Bütün nəticələr yalnız sizin telefonunuzda saxlanılır.",
                color = Neon.text,
                fontSize = 14.sp,
                lineHeight = 21.sp,
                modifier = Modifier.padding(vertical = 10.dp),
            )
        }

        SectionTitle("İDARƏETMƏ", Neon.purple)
        Card {
            HelpRow("SOL / SAĞ", "Fiquru hərəkət etdir (basılı saxla — sürətli hərəkət)")
            HelpRow("DÖNDƏR", "Fiquru saat əqrəbi istiqamətində döndər")
            HelpRow("AŞAĞI", "Basılı saxla — sürətli endirmə (+1 xal/sətir)")
            HelpRow("HARD DROP", "Fiquru dərhal aşağı sal (+2 xal/sətir)")
            HelpRow("HOLD", "Fiquru saxla və sonra istifadə et")
        }

        SectionTitle("XAL SİSTEMİ", Neon.yellow)
        Card {
            HelpRow("1 xətt", "100 × səviyyə")
            HelpRow("2 xətt", "300 × səviyyə")
            HelpRow("3 xətt", "500 × səviyyə")
            HelpRow("4 xətt (TETRIS)", "800 × səviyyə, ardıcıl TETRIS ×1.5")
            HelpRow("Combo", "+50 × combo × səviyyə")
            HelpRow("Səviyyə", "Hər 10 xətdən sonra səviyyə və sürət artır")
        }
    }
}

@Composable
private fun HelpRow(title: String, desc: String) {
    Column(Modifier.padding(vertical = 8.dp)) {
        Text(title, color = Neon.text, fontSize = 14.sp, fontWeight = FontWeight.Bold)
        Text(desc, color = Neon.dim, fontSize = 13.sp)
    }
}
