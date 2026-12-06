package az.neontetris.ui

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import az.neontetris.GameViewModel
import az.neontetris.Screen

@Composable
fun NeonTetrisApp(vm: GameViewModel) {
    NeonTheme {
        Box(
            Modifier
                .fillMaxSize()
                .background(Neon.bg)
        ) {
            AnimatedContent(
                targetState = vm.screen,
                transitionSpec = { fadeIn(tween(260)) togetherWith fadeOut(tween(180)) },
                label = "screen",
            ) { screen ->
                when (screen) {
                    Screen.MENU -> MenuScreen(vm)
                    Screen.GAME -> GameScreen(vm)
                    Screen.SCORES -> HighScoresScreen(vm)
                    Screen.SETTINGS -> SettingsScreen(vm)
                    Screen.ABOUT -> AboutScreen(vm)
                }
            }
        }
    }
}
