package az.neontetris.game

/** Fiqurun lokal koordinatlarında bir xana (y aşağıya doğru artır). */
data class Cell(val x: Int, val y: Int)

/**
 * 7 klassik fiqur. Hər fiqur SRS (Super Rotation System) qaydasına uyğun
 * kvadrat qutuda (size x size) təyin olunur, 4 dönmə vəziyyəti avtomatik hesablanır.
 */
enum class PieceType(val size: Int, base: List<Cell>) {
    I(4, listOf(Cell(0, 1), Cell(1, 1), Cell(2, 1), Cell(3, 1))),
    O(2, listOf(Cell(0, 0), Cell(1, 0), Cell(0, 1), Cell(1, 1))),
    T(3, listOf(Cell(1, 0), Cell(0, 1), Cell(1, 1), Cell(2, 1))),
    S(3, listOf(Cell(1, 0), Cell(2, 0), Cell(0, 1), Cell(1, 1))),
    Z(3, listOf(Cell(0, 0), Cell(1, 0), Cell(1, 1), Cell(2, 1))),
    J(3, listOf(Cell(0, 0), Cell(0, 1), Cell(1, 1), Cell(2, 1))),
    L(3, listOf(Cell(2, 0), Cell(0, 1), Cell(1, 1), Cell(2, 1)));

    /** rotations[r] — r = 0 (spawn), 1 (R), 2 (180), 3 (L). Saat əqrəbi istiqamətində. */
    val rotations: List<List<Cell>>

    init {
        val list = ArrayList<List<Cell>>(4)
        var current = base
        repeat(4) {
            list.add(current)
            current = current.map { Cell(size - 1 - it.y, it.x) }
        }
        rotations = list
    }
}

/** Sahədə hərəkət edən aktiv fiqur. x, y — qutunun sol-yuxarı küncü (sahə koordinatı). */
data class ActivePiece(val type: PieceType, val rotation: Int, val x: Int, val y: Int) {
    val cells: List<Cell> get() = type.rotations[rotation]
}

/**
 * SRS wall-kick cədvəlləri (yalnız saat əqrəbi istiqamətində dönmə üçün).
 * Standart cədvəllər y-yuxarı sistemdədir; burada y işarəsi tərsinə çevrilib (y-aşağı).
 * İndeks = başlanğıc vəziyyət: 0->R, R->2, 2->L, L->0.
 */
object Kicks {
    val JLSTZ: Array<Array<Cell>> = arrayOf(
        arrayOf(Cell(0, 0), Cell(-1, 0), Cell(-1, -1), Cell(0, 2), Cell(-1, 2)),
        arrayOf(Cell(0, 0), Cell(1, 0), Cell(1, 1), Cell(0, -2), Cell(1, -2)),
        arrayOf(Cell(0, 0), Cell(1, 0), Cell(1, -1), Cell(0, 2), Cell(1, 2)),
        arrayOf(Cell(0, 0), Cell(-1, 0), Cell(-1, 1), Cell(0, -2), Cell(-1, -2)),
    )

    val I: Array<Array<Cell>> = arrayOf(
        arrayOf(Cell(0, 0), Cell(-2, 0), Cell(1, 0), Cell(-2, 1), Cell(1, -2)),
        arrayOf(Cell(0, 0), Cell(-1, 0), Cell(2, 0), Cell(-1, -2), Cell(2, 1)),
        arrayOf(Cell(0, 0), Cell(2, 0), Cell(-1, 0), Cell(2, -1), Cell(-1, 2)),
        arrayOf(Cell(0, 0), Cell(1, 0), Cell(-2, 0), Cell(1, 2), Cell(-2, -1)),
    )
}
