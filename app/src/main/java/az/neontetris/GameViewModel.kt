package az.neontetris

import android.app.Application
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import az.neontetris.audio.Haptics
import az.neontetris.audio.Sfx
import az.neontetris.audio.SoundFx
import az.neontetris.data.AppSettings
import az.neontetris.data.GameRepository
import az.neontetris.data.GameResult
import az.neontetris.data.GameStats
import az.neontetris.data.ScoreEntry
import az.neontetris.game.GameEvent
import az.neontetris.game.GameStatus
import az.neontetris.game.PieceType
import az.neontetris.game.TetrisEngine
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

enum class Screen { MENU, GAME, SCORES, SETTINGS, ABOUT }

class GameViewModel(app: Application) : AndroidViewModel(app) {

    private val repo = GameRepository(app)
    private val sound = SoundFx(app)
    private val haptics = Haptics(app)

    val engine = TetrisEngine()

    val settings: StateFlow<AppSettings> =
        repo.settings.stateIn(viewModelScope, SharingStarted.Eagerly, AppSettings())
    val highScores: StateFlow<List<ScoreEntry>> =
        repo.highScores.stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())
    val stats: StateFlow<GameStats> =
        repo.stats.stateIn(viewModelScope, SharingStarted.Eagerly, GameStats())

    // ---- Compose üçün müşahidə olunan vəziyyət
    var screen by mutableStateOf(Screen.MENU)
        private set

    /** Hər kadrda artır — oyun sahəsinin yenidən çəkilməsi üçün. */
    var frame by mutableLongStateOf(0L)
        private set
    var score by mutableIntStateOf(0)
        private set
    var level by mutableIntStateOf(1)
        private set
    var lines by mutableIntStateOf(0)
        private set
    var status by mutableStateOf(GameStatus.IDLE)
        private set
    var hold by mutableStateOf<PieceType?>(null)
        private set
    var holdUsed by mutableStateOf(false)
        private set
    var next by mutableStateOf<List<PieceType>>(emptyList())
        private set
    var popupText by mutableStateOf("")
        private set
    var popupKey by mutableIntStateOf(0)
        private set
    var isNewHighScore by mutableStateOf(false)
        private set
    var lastResultRecorded = false
        private set

    private var playTimeMs = 0f
    private var recorded = false

    init {
        engine.listener = ::onEvent
    }

    // ---------------------------------------------------------------- naviqasiya

    fun navigate(to: Screen) {
        if (screen == Screen.GAME && to != Screen.GAME) abandonGame()
        screen = to
    }

    fun startGame() {
        if (screen == Screen.GAME) abandonGame()
        isNewHighScore = false
        recorded = false
        playTimeMs = 0f
        engine.start(settings.value.startLevel)
        screen = Screen.GAME
        sync()
    }

    fun quitToMenu() {
        abandonGame()
        engine.reset()
        screen = Screen.MENU
        sync()
    }

    // ---------------------------------------------------------------- oyun dövrü

    fun tick(dtMs: Float) {
        if (engine.status == GameStatus.PLAYING || engine.status == GameStatus.CLEARING) {
            playTimeMs += dtMs
        }
        engine.update(dtMs)
        sync()
    }

    fun moveLeft() = act { engine.moveLeft() }
    fun moveRight() = act { engine.moveRight() }
    fun rotate() = act { engine.rotate() }
    fun hardDrop() = act { engine.hardDrop() }
    fun holdPiece() = act { engine.holdPiece() }
    fun softDrop(on: Boolean) = act { engine.setSoftDrop(on) }

    fun pauseGame() {
        engine.pause()
        sync()
    }

    fun resumeGame() {
        engine.resume()
        sync()
    }

    fun togglePause() {
        if (engine.status == GameStatus.PAUSED) resumeGame() else pauseGame()
    }

    // ---------------------------------------------------------------- tənzimləmələr

    fun setSound(v: Boolean) = viewModelScope.launch { repo.setSound(v) }
    fun setVibration(v: Boolean) = viewModelScope.launch { repo.setVibration(v) }
    fun setGhost(v: Boolean) = viewModelScope.launch { repo.setGhost(v) }
    fun setStartLevel(v: Int) = viewModelScope.launch { repo.setStartLevel(v) }
    fun resetRecords() = viewModelScope.launch { repo.resetScoresAndStats() }

    // ---------------------------------------------------------------- daxili

    private inline fun act(block: () -> Unit) {
        block()
        sync()
    }

    private fun sync() {
        frame++
        score = engine.score
        level = engine.level
        lines = engine.lines
        status = engine.status
        hold = engine.hold
        holdUsed = engine.holdUsed
        next = engine.nextPieces(3)
    }

    private fun onEvent(e: GameEvent) {
        val s = settings.value
        when (e) {
            GameEvent.Move -> if (s.sound) sound.play(Sfx.MOVE)
            GameEvent.Rotate -> if (s.sound) sound.play(Sfx.ROTATE)
            GameEvent.Hold -> if (s.sound) sound.play(Sfx.HOLD)
            GameEvent.Lock -> {
                if (s.sound) sound.play(Sfx.LOCK)
                if (s.vibration) haptics.vibrate(12, 80)
            }
            is GameEvent.HardDrop -> {
                if (s.sound) sound.play(Sfx.HARD_DROP)
                if (s.vibration) haptics.vibrate(28, 180)
            }
            is GameEvent.LinesCleared -> {
                if (s.sound) sound.play(if (e.count >= 4) Sfx.TETRIS else Sfx.CLEAR)
                if (s.vibration) haptics.vibrate(if (e.count >= 4) 90L else 40L + e.count * 10L, 220)
                popupText = e.label
                popupKey++
            }
            is GameEvent.LevelUp -> {
                if (s.sound) sound.play(Sfx.LEVEL_UP)
                popupText = "LEVEL ${e.level}"
                popupKey++
            }
            GameEvent.GameOver -> {
                if (s.sound) sound.play(Sfx.GAME_OVER)
                if (s.vibration) haptics.vibrate(220, 255)
                recordResult()
            }
        }
    }

    /** Oyun yarımçıq tərk edildikdə də statistika saxlanılır. */
    private fun abandonGame() {
        val st = engine.status
        if ((st == GameStatus.PLAYING || st == GameStatus.PAUSED || st == GameStatus.CLEARING) &&
            engine.piecesPlaced > 0
        ) {
            recordResult()
        }
    }

    private fun recordResult() {
        if (recorded) return
        recorded = true
        val best = maxOf(highScores.value.firstOrNull()?.score ?: 0, stats.value.bestScore)
        isNewHighScore = engine.score > 0 && engine.score > best
        val result = GameResult(
            score = engine.score,
            lines = engine.lines,
            level = engine.level,
            tetrises = engine.tetrisCount,
            pieces = engine.piecesPlaced,
            playTimeMs = playTimeMs.toLong(),
            maxCombo = engine.maxCombo,
        )
        lastResultRecorded = true
        viewModelScope.launch { repo.recordGame(result) }
    }

    override fun onCleared() {
        engine.listener = null
        sound.release()
        super.onCleared()
    }
}
