package az.maas.hesablayici

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.List
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material3.CenterAlignedTopAppBar
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import az.maas.hesablayici.ui.AppViewModel
import az.maas.hesablayici.ui.screens.CalendarScreen
import az.maas.hesablayici.ui.screens.HistoryScreen
import az.maas.hesablayici.ui.screens.HomeScreen
import az.maas.hesablayici.ui.screens.SettingsScreen
import az.maas.hesablayici.ui.theme.MaasTheme
import az.maas.hesablayici.ui.theme.isDarkTheme

private enum class Tab(val title: String, val label: String, val icon: ImageVector) {
    HOME("Maaş Hesablayıcı", "Hesabla", Icons.Filled.Home),
    CALENDAR("İş günləri təqvimi", "Təqvim", Icons.Filled.DateRange),
    HISTORY("Maaş tarixçəsi", "Tarixçə", Icons.AutoMirrored.Filled.List),
    SETTINGS("Ayarlar", "Ayarlar", Icons.Filled.Settings),
}

class MainActivity : ComponentActivity() {

    private val vm: AppViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val state by vm.state.collectAsStateWithLifecycle()
            val dark = isDarkTheme(state.data.themeMode)
            MaasTheme(mode = state.data.themeMode) {
                val bg = MaterialTheme.colorScheme.surface.toArgb()
                LaunchedEffect(dark) {
                    enableEdgeToEdge(
                        statusBarStyle = if (dark) SystemBarStyle.dark(bg) else SystemBarStyle.light(bg, bg),
                        navigationBarStyle = if (dark) SystemBarStyle.dark(bg) else SystemBarStyle.light(bg, bg),
                    )
                }
                AppContent(vm)
            }
        }
    }

    override fun onStop() {
        // Tətbiq arxa plana keçəndə məlumatı dərhal yadda saxla.
        vm.saveNow()
        super.onStop()
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AppContent(vm: AppViewModel) {
    val state by vm.state.collectAsStateWithLifecycle()
    var tab by rememberSaveable { mutableStateOf(Tab.HOME) }

    BackHandler(enabled = tab != Tab.HOME) { tab = Tab.HOME }

    Scaffold(
        topBar = {
            CenterAlignedTopAppBar(
                title = { Text(tab.title, fontWeight = FontWeight.Bold) },
                colors = TopAppBarDefaults.centerAlignedTopAppBarColors(
                    containerColor = MaterialTheme.colorScheme.surface,
                ),
            )
        },
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                Tab.entries.forEach { t ->
                    NavigationBarItem(
                        selected = tab == t,
                        onClick = { tab = t },
                        icon = { Icon(t.icon, contentDescription = t.label) },
                        label = { Text(t.label) },
                    )
                }
            }
        },
        containerColor = MaterialTheme.colorScheme.surface,
    ) { padding ->
        Box(
            Modifier
                .fillMaxSize()
                .padding(padding)
        ) {
            AnimatedContent(
                targetState = tab,
                transitionSpec = { fadeIn() togetherWith fadeOut() },
                label = "tab",
            ) { current ->
                when (current) {
                    Tab.HOME -> HomeScreen(state, vm, onOpenCalendar = { tab = Tab.CALENDAR })
                    Tab.CALENDAR -> CalendarScreen(state, vm)
                    Tab.HISTORY -> HistoryScreen(state, vm, onOpen = { tab = Tab.HOME })
                    Tab.SETTINGS -> SettingsScreen(state, vm)
                }
            }
        }
    }
}
