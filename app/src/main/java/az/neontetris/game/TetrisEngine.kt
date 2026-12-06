package az.neontetris.game

import kotlin.math.pow
import kotlin.random.Random

enum class GameStatus { IDLE, PLAYING, CLEARING, PAUSED, GAME_OVER }

sealed interface GameEvent {
    data object Move : GameEvent
    data object Rotate : GameEvent
    data object Lock : GameEvent
    data object Hold : GameEvent
    data class HardDrop(val distance: Int) : GameEvent
    data class LinesCleared(val count: Int, val label: String) : GameEvent
    data class LevelUp(val level: Int) : GameEvent
    data object GameOver : GameEvent
}

/** Hard drop zamanı qalan iz effekti üçün sütun məlumatı (sahə sətirləri ilə). */
data class Trail(val col: Int, val fromRow: Int, val toRow: Int, val type: PieceType)

/**
 * Tetris oyun mühərriki — Android-dən asılı deyil, tam lokal işləyir.
 *
 * Sahə: 10 sütun x 22 sətir (yuxarıdakı 2 sətir gizli "spawn" zonasıdır, 20 sətir görünür).
 * Xana dəyəri: 0 = boş, 1..7 = PieceType.ordinal + 1.
 */
class TetrisEngine(private val random: Random = Random.Default) {

    companion object {
        const val WIDTH = 10
        const val VISIBLE_HEIGHT = 20
        const val HIDDEN_ROWS = 2
        const val HEIGHT = VISIBLE_HEIGHT + HIDDEN_ROWS

        const val LOCK_DELAY_MS = 500f
        const val MAX_LOCK_RESETS = 15
        const val CLEAR_ANIM_MS = 320f
        const val SOFT_DROP_MS = 35f
        const val TRAIL_MS = 200f
        const val LABEL_MS = 1100f
        const val MAX_STEPS_PER_UPDATE = 25

        /** Tetris Guideline sürət formulu: saniyə/sətir = (0.8 - (L-1)*0.007)^(L-1) */
        fun gravityMs(level: Int): Float {
            val l = (level.coerceIn(1, 20) - 1).toDouble()
            return ((0.8 - l * 0.007).pow(l) * 1000.0).toFloat().coerceAtLeast(1f)
        }

        private val LINE_SCORES = intArrayOf(0, 100, 300, 500, 800)
        private val LINE_LABELS = arrayOf("", "SINGLE", "DOUBLE", "TRIPLE", "TETRIS!")
    }

    val board = IntArray(WIDTH * HEIGHT)

    var active: ActivePiece? = null
        private set
    var hold: PieceType? = null
        private set
    var holdUsed = false
        private set
    var status = GameStatus.IDLE
        private set

    var score = 0
        private set
    var lines = 0
        private set
    var level = 1
        private set
    var startLevel = 1
        private set

    // Statistika
    var piecesPlaced = 0
        private set
    var tetrisCount = 0
        private set
    var maxCombo = 0
        private set

    var clearingRows: List<Int> = emptyList()
        private set
    val clearProgress: Float get() = (clearTimer / CLEAR_ANIM_MS).coerceIn(0f, 1f)

    var trail: List<Trail> = emptyList()
        private set
    val trailAlpha: Float get() = (trailTimer / TRAIL_MS).coerceIn(0f, 1f)

    var listener: ((GameEvent) -> Unit)? = null

    private val queue = ArrayDeque<PieceType>()
    private var statusBeforePause = GameStatus.PLAYING
    private var softDrop = false
    private var gravityAcc = 0f
    private var lockTimer = 0f
    private var lockResets = 0
    private var lowestY = 0
    private var clearTimer = 0f
    private var trailTimer = 0f
    private var combo = -1
    private var backToBack = false

    // ---------------------------------------------------------------- həyat dövrü

    fun start(startLevel: Int = 1) {
        board.fill(0)
        queue.clear()
        refillQueue()
        active = null
        hold = null
        holdUsed = false
        score = 0
        lines = 0
        this.startLevel = startLevel.coerceIn(1, 15)
        level = this.startLevel
        piecesPlaced = 0
        tetrisCount = 0
        maxCombo = 0
        combo = -1
        backToBack = false
        clearingRows = emptyList()
        clearTimer = 0f
        trail = emptyList()
        trailTimer = 0f
        softDrop = false
        status = GameStatus.PLAYING
        spawn(nextFromQueue())
    }

    fun reset() {
        board.fill(0)
        active = null
        hold = null
        clearingRows = emptyList()
        trail = emptyList()
        softDrop = false
        status = GameStatus.IDLE
    }

    fun pause() {
        if (status == GameStatus.PLAYING || status == GameStatus.CLEARING) {
            statusBeforePause = status
            status = GameStatus.PAUSED
            softDrop = false
        }
    }

    fun resume() {
        if (status == GameStatus.PAUSED) {
            status = statusBeforePause
            gravityAcc = 0f
        }
    }

    fun nextPieces(count: Int): List<PieceType> = queue.take(count)

    // ---------------------------------------------------------------- əsas dövr

    /** Hər kadrda çağırılır. dtMs — keçən vaxt (millisaniyə). */
    fun update(dtMs: Float) {
        if (status == GameStatus.PAUSED || status == GameStatus.IDLE || status == GameStatus.GAME_OVER) return
        val dt = dtMs.coerceIn(0f, 100f)
        if (trailTimer > 0f) {
            trailTimer -= dt
            if (trailTimer <= 0f) trail = emptyList()
        }

        if (status == GameStatus.CLEARING) {
            clearTimer += dt
            if (clearTimer >= CLEAR_ANIM_MS) finishClear()
            return
        }

        // PLAYING
        if (active == null) return
        val normal = gravityMs(level)
        val interval = if (softDrop) minOf(normal, SOFT_DROP_MS) else normal
        gravityAcc += dt
        var steps = 0
        while (gravityAcc >= interval && steps < MAX_STEPS_PER_UPDATE) {
            gravityAcc -= interval
            steps++
            if (!stepDown(softDrop)) {
                gravityAcc = 0f
                break
            }
        }
        if (steps >= MAX_STEPS_PER_UPDATE) gravityAcc = 0f

        if (status != GameStatus.PLAYING || active == null) return
        if (isGrounded()) {
            if (lockResets >= MAX_LOCK_RESETS) {
                lockPiece()
            } else {
                lockTimer += dt
                if (lockTimer >= LOCK_DELAY_MS) lockPiece()
            }
        } else {
            lockTimer = 0f
        }
    }

    // ---------------------------------------------------------------- idarəetmə

    fun moveLeft(): Boolean = shift(-1)

    fun moveRight(): Boolean = shift(1)

    fun rotate(): Boolean {
        if (status != GameStatus.PLAYING) return false
        val p = active ?: return false
        if (p.type == PieceType.O) return false
        val from = p.rotation
        val to = (from + 1) % 4
        val kicks = if (p.type == PieceType.I) Kicks.I[from] else Kicks.JLSTZ[from]
        for (k in kicks) {
            val candidate = ActivePiece(p.type, to, p.x + k.x, p.y + k.y)
            if (!collides(candidate)) {
                active = candidate
                onPieceMoved()
                emit(GameEvent.Rotate)
                return true
            }
        }
        return false
    }

    fun setSoftDrop(enabled: Boolean) {
        if (enabled && status == GameStatus.PLAYING && !softDrop) {
            softDrop = true
            if (stepDown(true)) gravityAcc = 0f
        } else if (!enabled) {
            softDrop = false
        }
    }

    fun hardDrop() {
        if (status != GameStatus.PLAYING) return
        val p = active ?: return
        val d = dropDistance(p)
        if (d > 0) {
            val cols = HashMap<Int, Int>()
            for (c in p.cells) {
                val col = p.x + c.x
                val row = p.y + c.y
                val prev = cols[col]
                if (prev == null || row < prev) cols[col] = row
            }
            trail = cols.map { (col, top) -> Trail(col, top, top + d, p.type) }
            trailTimer = TRAIL_MS
        }
        active = p.copy(y = p.y + d)
        score += d * 2
        emit(GameEvent.HardDrop(d))
        lockPiece()
    }

    fun holdPiece() {
        if (status != GameStatus.PLAYING || holdUsed) return
        val current = active ?: return
        val held = hold
        hold = current.type
        holdUsed = true
        emit(GameEvent.Hold)
        spawn(held ?: nextFromQueue())
    }

    /** Kölgə fiqurun y koordinatı. */
    fun ghostY(): Int {
        val p = active ?: return 0
        return p.y + dropDistance(p)
    }

    // ---------------------------------------------------------------- daxili məntiq

    private fun shift(dx: Int): Boolean {
        if (status != GameStatus.PLAYING) return false
        val p = active ?: return false
        val candidate = p.copy(x = p.x + dx)
        if (collides(candidate)) return false
        active = candidate
        onPieceMoved()
        emit(GameEvent.Move)
        return true
    }

    /** Move/rotate uğurlu olduqda lock delay sıfırlanır (maksimum MAX_LOCK_RESETS dəfə). */
    private fun onPieceMoved() {
        val p = active ?: return
        if (p.y > lowestY) {
            lowestY = p.y
            lockResets = 0
        }
        if (lockTimer > 0f || isGrounded()) {
            if (lockResets < MAX_LOCK_RESETS) {
                lockTimer = 0f
                lockResets++
            }
        }
    }

    private fun stepDown(soft: Boolean): Boolean {
        val p = active ?: return false
        val candidate = p.copy(y = p.y + 1)
        if (collides(candidate)) return false
        active = candidate
        if (candidate.y > lowestY) {
            lowestY = candidate.y
            lockResets = 0
            lockTimer = 0f
        }
        if (soft) score += 1
        return true
    }

    private fun isGrounded(): Boolean {
        val p = active ?: return false
        return collides(p.copy(y = p.y + 1))
    }

    private fun dropDistance(p: ActivePiece): Int {
        var d = 0
        while (!collides(p.copy(y = p.y + d + 1))) d++
        return d
    }

    internal fun collides(p: ActivePiece): Boolean {
        for (c in p.cells) {
            val x = p.x + c.x
            val y = p.y + c.y
            if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) return true
            if (board[y * WIDTH + x] != 0) return true
        }
        return false
    }

    private fun refillQueue() {
        while (queue.size < 7) queue.addAll(PieceType.entries.shuffled(random))
    }

    private fun nextFromQueue(): PieceType {
        val t = queue.removeFirst()
        refillQueue()
        return t
    }

    private fun spawn(type: PieceType) {
        val x = if (type == PieceType.O) 4 else 3
        var piece = ActivePiece(type, 0, x, 0)
        if (collides(piece)) {
            active = null
            gameOver()
            return
        }
        // Görünən sahəyə bir sətir endir (mümkündürsə)
        val lower = piece.copy(y = 1)
        if (!collides(lower)) piece = lower
        active = piece
        lockTimer = 0f
        lockResets = 0
        lowestY = piece.y
        gravityAcc = 0f
    }

    private fun lockPiece() {
        val p = active ?: return
        var allHidden = true
        for (c in p.cells) {
            val x = p.x + c.x
            val y = p.y + c.y
            board[y * WIDTH + x] = p.type.ordinal + 1
            if (y >= HIDDEN_ROWS) allHidden = false
        }
        active = null
        holdUsed = false
        piecesPlaced++
        emit(GameEvent.Lock)

        if (allHidden) {
            gameOver()
            return
        }

        val full = (0 until HEIGHT).filter { r ->
            (0 until WIDTH).all { c -> board[r * WIDTH + c] != 0 }
        }

        if (full.isEmpty()) {
            combo = -1
            spawn(nextFromQueue())
            return
        }

        val n = full.size.coerceAtMost(4)
        combo++
        if (combo > maxCombo) maxCombo = combo
        var gained = LINE_SCORES[n] * level
        if (n == 4) {
            if (backToBack) gained = gained * 3 / 2
            backToBack = true
            tetrisCount++
        } else {
            backToBack = false
        }
        if (combo > 0) gained += 50 * combo * level
        score += gained
        lines += full.size

        val oldLevel = level
        level = startLevel + lines / 10
        clearingRows = full
        clearTimer = 0f
        status = GameStatus.CLEARING
        emit(GameEvent.LinesCleared(n, LINE_LABELS[n]))
        if (level > oldLevel) emit(GameEvent.LevelUp(level))
    }

    private fun finishClear() {
        val rows = clearingRows
        val newBoard = IntArray(WIDTH * HEIGHT)
        var dst = HEIGHT - 1
        for (r in HEIGHT - 1 downTo 0) {
            if (r in rows) continue
            System.arraycopy(board, r * WIDTH, newBoard, dst * WIDTH, WIDTH)
            dst--
        }
        newBoard.copyInto(board)
        clearingRows = emptyList()
        clearTimer = 0f
        status = GameStatus.PLAYING
        spawn(nextFromQueue())
    }

    private fun gameOver() {
        status = GameStatus.GAME_OVER
        softDrop = false
        emit(GameEvent.GameOver)
    }

    private fun emit(e: GameEvent) {
        listener?.invoke(e)
    }

    // ---------------------------------------------------------------- testlər üçün

    internal fun debugSetActive(p: ActivePiece) {
        active = p
        lockTimer = 0f
        lockResets = 0
        lowestY = p.y
    }
}
