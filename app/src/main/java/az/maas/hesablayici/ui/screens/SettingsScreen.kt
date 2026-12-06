package az.maas.hesablayici.ui.screens

import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import az.maas.hesablayici.BuildConfig
import az.maas.hesablayici.domain.ThemeMode
import az.maas.hesablayici.ui.AppViewModel
import az.maas.hesablayici.ui.UiState
import az.maas.hesablayici.ui.components.ConfirmDialog
import az.maas.hesablayici.ui.components.SectionCard
import java.time.LocalDate

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(state: UiState, vm: AppViewModel) {
    val context = LocalContext.current
    var confirmDelete by remember { mutableStateOf(false) }
    var pendingImport by remember { mutableStateOf<String?>(null) }

    val exportLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/json")
    ) { uri ->
        if (uri != null) {
            val ok = runCatching {
                context.contentResolver.openOutputStream(uri, "wt")?.use {
                    it.write(vm.exportJson().toByteArray(Charsets.UTF_8))
                } ?: error("no stream")
            }.isSuccess
            Toast.makeText(
                context,
                if (ok) "Ehtiyat nüsxəsi saxlanıldı" else "Saxlamaq alınmadı",
                Toast.LENGTH_SHORT,
            ).show()
        }
    }

    val importLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            val text = runCatching {
                context.contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) }
            }.getOrNull()
            if (text == null) {
                Toast.makeText(context, "Fayl oxuna bilmədi", Toast.LENGTH_SHORT).show()
            } else {
                pendingImport = text
            }
        }
    }

    Column(
        Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp)
            .padding(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        SectionCard(title = "Görünüş") {
            val options = listOf(ThemeMode.SYSTEM to "Sistem", ThemeMode.LIGHT to "Açıq", ThemeMode.DARK to "Tünd")
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                options.forEachIndexed { index, (mode, label) ->
                    SegmentedButton(
                        selected = state.data.themeMode == mode,
                        onClick = { vm.setTheme(mode) },
                        shape = SegmentedButtonDefaults.itemShape(index = index, count = options.size),
                    ) { Text(label) }
                }
            }
        }

        SectionCard(title = "Məlumatlar") {
            Text(
                "Saxlanılmış aylar: ${state.data.records.size}",
                style = MaterialTheme.typography.bodyLarge,
            )
            Spacer(Modifier.height(12.dp))
            FilledTonalButton(
                onClick = { exportLauncher.launch("maas-ehtiyat-${LocalDate.now()}.json") },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(14.dp),
            ) {
                Icon(Icons.Filled.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Ehtiyat nüsxəsini çıxar")
            }
            Spacer(Modifier.height(8.dp))
            OutlinedButton(
                onClick = { importLauncher.launch(arrayOf("application/json", "text/plain", "application/octet-stream")) },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(14.dp),
            ) {
                Icon(Icons.Filled.Refresh, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Ehtiyat nüsxəsini bərpa et")
            }
            Spacer(Modifier.height(8.dp))
            OutlinedButton(
                onClick = { confirmDelete = true },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(50.dp),
                shape = RoundedCornerShape(14.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) {
                Icon(Icons.Filled.Delete, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("Bütün məlumatları sil")
            }
        }

        SectionCard(title = "Haqqında") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    Icons.Filled.Lock,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(20.dp),
                )
                Spacer(Modifier.width(10.dp))
                Text(
                    "Tam offline: internet icazəsi yoxdur, bütün hesablamalar və məlumatlar yalnız bu telefondadır.",
                    style = MaterialTheme.typography.bodyMedium,
                )
            }
            Spacer(Modifier.height(10.dp))
            Text(
                "Maaş Hesablayıcı · versiya ${BuildConfig.VERSION_NAME}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }

    if (confirmDelete) {
        ConfirmDialog(
            title = "Hamısı silinsin?",
            message = "Bütün ayların hesablamaları və təqvim qeydləri birdəfəlik silinəcək. " +
                "Əvvəlcə ehtiyat nüsxəsi çıxarmağınız tövsiyə olunur.",
            confirmText = "Sil",
            destructive = true,
            onConfirm = {
                vm.deleteAll()
                confirmDelete = false
                Toast.makeText(context, "Bütün məlumatlar silindi", Toast.LENGTH_SHORT).show()
            },
            onDismiss = { confirmDelete = false },
        )
    }

    pendingImport?.let { json ->
        ConfirmDialog(
            title = "Bərpa edilsin?",
            message = "Hazırkı məlumatlar ehtiyat nüsxəsindəki məlumatlarla əvəz olunacaq.",
            confirmText = "Bərpa et",
            onConfirm = {
                val error = vm.importJson(json)
                pendingImport = null
                Toast.makeText(context, error ?: "Məlumatlar bərpa olundu", Toast.LENGTH_LONG).show()
            },
            onDismiss = { pendingImport = null },
        )
    }
}
