package az.neontetris.game

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class TetrisEngineTest {

    private val w = TetrisEngine.WIDTH
    private val h = TetrisEngine.HEIGHT

    private fun newEngine(): TetrisEngine = TetrisEngine(Random(42)).also { it.start(1) }

    /** update() bir kadrı 100 ms ilə məhdudlaşdırır — animasiyanı kadr-kadr bitiririk. */
    private fun finishAnim(e: TetrisEngine) = repeat(8) { e.update(50f) }

    private fun cellsInBounds(p: ActivePiece): Boolean =
        p.cells.all { c -> p.x + c.x in 0 until w && p.y + c.y in 0 until h }

    @Test
    fun everyPieceHasFourCellsInAllRotations() {
        for (t in PieceType.entries) {
            assertEquals(4, t.rotations.size)
            t.rotations.forEach { r -> assertEquals(4, r.toSet().size) }
        }
    }

    @Test
    fun pieceNeverLeavesWalls() {
        val e = newEngine()
        repeat(20) { e.moveLeft() }
        assertTrue(cellsInBounds(e.active!!))
        assertEquals(0, e.active!!.let { p -> p.cells.minOf { p.x + it.x } })
        repeat(20) { e.moveRight() }
        assertTrue(cellsInBounds(e.active!!))
        assertEquals(w - 1, e.active!!.let { p -> p.cells.maxOf { p.x + it.x } })
    }

    @Test
    fun rotationNearWallUsesKicks() {
        val e = newEngine()
        // Şaquli I fiquru sol divara söykənib (rotation 1 -> sütun x+2)
        e.debugSetActive(ActivePiece(PieceType.I, 1, -2, 5))
        assertTrue(cellsInBounds(e.active!!))
        assertTrue(e.rotate())
        val p = e.active!!
        assertEquals(2, p.rotation)
        assertTrue(cellsInBounds(p))
        assertFalse(e.collides(p))
    }

    @Test
    fun singleLineIsCleared() {
        val e = newEngine()
        val bottom = h - 1
        for (c in 0 until 6) e.board[bottom * w + c] = 3
        // Üfüqi I fiquru 6..9 sütunlarını dolduracaq
        e.debugSetActive(ActivePiece(PieceType.I, 0, 6, bottom - 1))
        e.hardDrop()
        assertEquals(GameStatus.CLEARING, e.status)
        assertEquals(listOf(bottom), e.clearingRows)
        finishAnim(e)
        assertEquals(GameStatus.PLAYING, e.status)
        assertEquals(1, e.lines)
        assertEquals(100, e.score)
        for (c in 0 until w) assertEquals(0, e.board[bottom * w + c])
    }

    @Test
    fun fourLinesAtOnceIsTetris() {
        val e = newEngine()
        for (r in h - 4 until h) for (c in 0 until w - 1) e.board[r * w + c] = 2
        // Şaquli I fiquru sonuncu sütunda (rotation 1 -> sütun x+2)
        e.debugSetActive(ActivePiece(PieceType.I, 1, w - 3, 2))
        e.hardDrop()
        assertEquals(4, e.clearingRows.size)
        finishAnim(e)
        assertEquals(4, e.lines)
        assertEquals(1, e.tetrisCount)
        for (i in w * (h - 4) until w * h) assertEquals(0, e.board[i])
    }

    @Test
    fun rowsAboveFallAfterClear() {
        val e = newEngine()
        val bottom = h - 1
        for (c in 0 until 6) e.board[bottom * w + c] = 3
        e.board[(bottom - 1) * w + 0] = 5   // üstdəki tək blok
        e.debugSetActive(ActivePiece(PieceType.I, 0, 6, bottom - 1))
        e.hardDrop()
        finishAnim(e)
        assertEquals(5, e.board[bottom * w + 0])
        assertEquals(0, e.board[(bottom - 1) * w + 0])
    }

    @Test
    fun holdOnlyOncePerPiece() {
        val e = newEngine()
        val first = e.active!!.type
        e.holdPiece()
        assertEquals(first, e.hold)
        val second = e.active!!.type
        e.holdPiece()
        assertEquals(first, e.hold)
        assertEquals(second, e.active!!.type)
    }

    @Test
    fun pauseStopsGravity() {
        val e = newEngine()
        val y = e.active!!.y
        e.pause()
        e.update(100f)
        e.update(100f)
        assertEquals(y, e.active!!.y)
        assertEquals(GameStatus.PAUSED, e.status)
        e.resume()
        assertEquals(GameStatus.PLAYING, e.status)
    }

    @Test
    fun gravityMovesPieceDown() {
        val e = newEngine()
        val y = e.active!!.y
        repeat(20) { e.update(60f) }
        assertTrue(e.active!!.y > y)
    }

    @Test
    fun hardDropLocksAndSpawnsNext() {
        val e = newEngine()
        e.hardDrop()
        assertNotNull(e.active)
        assertEquals(1, e.piecesPlaced)
        assertTrue(e.board.any { it != 0 })
    }

    @Test
    fun noOverlapAfterManyDrops() {
        val e = newEngine()
        var guard = 0
        while (e.status != GameStatus.GAME_OVER && guard < 500) {
            if (guard % 3 == 0) e.rotate()
            if (guard % 2 == 0) e.moveLeft() else e.moveRight()
            e.hardDrop()
            finishAnim(e)
            e.active?.let { assertFalse(e.collides(it)) }
            guard++
        }
        assertEquals(GameStatus.GAME_OVER, e.status)
    }

    @Test
    fun gameOverWhenStackReachesTop() {
        val e = newEngine()
        for (r in TetrisEngine.HIDDEN_ROWS until h) for (c in 0 until w - 1) e.board[r * w + c] = 1
        e.debugSetActive(ActivePiece(PieceType.O, 0, 4, 0))
        var guard = 0
        while (e.status != GameStatus.GAME_OVER && guard < 20) {
            e.hardDrop()
            finishAnim(e)
            guard++
        }
        assertEquals(GameStatus.GAME_OVER, e.status)
    }

    @Test
    fun levelIncreasesEveryTenLines() {
        assertTrue(TetrisEngine.gravityMs(1) > TetrisEngine.gravityMs(5))
        assertTrue(TetrisEngine.gravityMs(5) > TetrisEngine.gravityMs(10))
    }
}
