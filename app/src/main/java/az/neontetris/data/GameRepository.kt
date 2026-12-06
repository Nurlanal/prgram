package az.neontetris.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.emptyPreferences
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "neon_tetris")

data class AppSettings(
    val sound: Boolean = true,
    val vibration: Boolean = true,
    val ghost: Boolean = true,
    val startLevel: Int = 1,
)

data class ScoreEntry(
    val score: Int,
    val lines: Int,
    val level: Int,
    val timestamp: Long,
)

data class GameStats(
    val gamesPlayed: Int = 0,
    val totalLines: Long = 0,
    val totalScore: Long = 0,
    val bestScore: Int = 0,
    val bestLevel: Int = 0,
    val bestLines: Int = 0,
    val tetrises: Int = 0,
    val piecesPlaced: Long = 0,
    val playTimeMs: Long = 0,
    val maxCombo: Int = 0,
)

data class GameResult(
    val score: Int,
    val lines: Int,
    val level: Int,
    val tetrises: Int,
    val pieces: Int,
    val playTimeMs: Long,
    val maxCombo: Int,
)

/** Bütün məlumatlar telefonda, DataStore vasitəsilə saxlanılır. Heç bir şəbəkə istifadə edilmir. */
class GameRepository(context: Context) {

    private val store = context.applicationContext.dataStore

    private object Keys {
        val SOUND = booleanPreferencesKey("sound")
        val VIBRATION = booleanPreferencesKey("vibration")
        val GHOST = booleanPreferencesKey("ghost")
        val START_LEVEL = intPreferencesKey("start_level")
        val SCORES = stringPreferencesKey("high_scores")
        val GAMES = intPreferencesKey("stat_games")
        val TOTAL_LINES = longPreferencesKey("stat_total_lines")
        val TOTAL_SCORE = longPreferencesKey("stat_total_score")
        val BEST_SCORE = intPreferencesKey("stat_best_score")
        val BEST_LEVEL = intPreferencesKey("stat_best_level")
        val BEST_LINES = intPreferencesKey("stat_best_lines")
        val TETRISES = intPreferencesKey("stat_tetrises")
        val PIECES = longPreferencesKey("stat_pieces")
        val PLAY_TIME = longPreferencesKey("stat_play_time")
        val MAX_COMBO = intPreferencesKey("stat_max_combo")
    }

    private val prefs: Flow<Preferences> = store.data.catch { e ->
        if (e is IOException) emit(emptyPreferences()) else throw e
    }

    val settings: Flow<AppSettings> = prefs.map { p ->
        AppSettings(
            sound = p[Keys.SOUND] ?: true,
            vibration = p[Keys.VIBRATION] ?: true,
            ghost = p[Keys.GHOST] ?: true,
            startLevel = (p[Keys.START_LEVEL] ?: 1).coerceIn(1, 15),
        )
    }

    val highScores: Flow<List<ScoreEntry>> = prefs.map { decode(it[Keys.SCORES]) }

    val stats: Flow<GameStats> = prefs.map { p ->
        GameStats(
            gamesPlayed = p[Keys.GAMES] ?: 0,
            totalLines = p[Keys.TOTAL_LINES] ?: 0L,
            totalScore = p[Keys.TOTAL_SCORE] ?: 0L,
            bestScore = p[Keys.BEST_SCORE] ?: 0,
            bestLevel = p[Keys.BEST_LEVEL] ?: 0,
            bestLines = p[Keys.BEST_LINES] ?: 0,
            tetrises = p[Keys.TETRISES] ?: 0,
            piecesPlaced = p[Keys.PIECES] ?: 0L,
            playTimeMs = p[Keys.PLAY_TIME] ?: 0L,
            maxCombo = p[Keys.MAX_COMBO] ?: 0,
        )
    }

    suspend fun setSound(v: Boolean) = safeEdit { it[Keys.SOUND] = v }
    suspend fun setVibration(v: Boolean) = safeEdit { it[Keys.VIBRATION] = v }
    suspend fun setGhost(v: Boolean) = safeEdit { it[Keys.GHOST] = v }
    suspend fun setStartLevel(v: Int) = safeEdit { it[Keys.START_LEVEL] = v.coerceIn(1, 15) }

    suspend fun recordGame(r: GameResult) = safeEdit { p ->
        if (r.score > 0) {
            val list = (decode(p[Keys.SCORES]) + ScoreEntry(r.score, r.lines, r.level, System.currentTimeMillis()))
                .sortedByDescending { it.score }
                .take(10)
            p[Keys.SCORES] = encode(list)
        }
        p[Keys.GAMES] = (p[Keys.GAMES] ?: 0) + 1
        p[Keys.TOTAL_LINES] = (p[Keys.TOTAL_LINES] ?: 0L) + r.lines
        p[Keys.TOTAL_SCORE] = (p[Keys.TOTAL_SCORE] ?: 0L) + r.score
        p[Keys.BEST_SCORE] = maxOf(p[Keys.BEST_SCORE] ?: 0, r.score)
        p[Keys.BEST_LEVEL] = maxOf(p[Keys.BEST_LEVEL] ?: 0, r.level)
        p[Keys.BEST_LINES] = maxOf(p[Keys.BEST_LINES] ?: 0, r.lines)
        p[Keys.TETRISES] = (p[Keys.TETRISES] ?: 0) + r.tetrises
        p[Keys.PIECES] = (p[Keys.PIECES] ?: 0L) + r.pieces
        p[Keys.PLAY_TIME] = (p[Keys.PLAY_TIME] ?: 0L) + r.playTimeMs
        p[Keys.MAX_COMBO] = maxOf(p[Keys.MAX_COMBO] ?: 0, r.maxCombo)
    }

    suspend fun resetScoresAndStats() = safeEdit { p ->
        p.remove(Keys.SCORES)
        p.remove(Keys.GAMES)
        p.remove(Keys.TOTAL_LINES)
        p.remove(Keys.TOTAL_SCORE)
        p.remove(Keys.BEST_SCORE)
        p.remove(Keys.BEST_LEVEL)
        p.remove(Keys.BEST_LINES)
        p.remove(Keys.TETRISES)
        p.remove(Keys.PIECES)
        p.remove(Keys.PLAY_TIME)
        p.remove(Keys.MAX_COMBO)
    }

    private suspend fun safeEdit(block: (androidx.datastore.preferences.core.MutablePreferences) -> Unit) {
        try {
            store.edit { block(it) }
        } catch (_: IOException) {
            // Yaddaşa yazmaq mümkün olmadı — oyun davam edir, xəta göstərilmir.
        }
    }

    private fun encode(list: List<ScoreEntry>): String =
        list.joinToString(";") { "${it.score},${it.lines},${it.level},${it.timestamp}" }

    private fun decode(raw: String?): List<ScoreEntry> {
        if (raw.isNullOrBlank()) return emptyList()
        return raw.split(";").mapNotNull { item ->
            val parts = item.split(",")
            if (parts.size != 4) return@mapNotNull null
            val score = parts[0].toIntOrNull() ?: return@mapNotNull null
            ScoreEntry(
                score = score,
                lines = parts[1].toIntOrNull() ?: 0,
                level = parts[2].toIntOrNull() ?: 1,
                timestamp = parts[3].toLongOrNull() ?: 0L,
            )
        }.sortedByDescending { it.score }
    }
}
