package az.sayim.barkod.excel

import java.io.File

/**
 * Bir xana. [text] — göstərilən mətn (rəqəmlər elmi formatsız, sıfırlar qorunmuş);
 * [number] — xana rəqəmdirsə onun dəyəri.
 */
data class Cell(val text: String, val number: Double? = null) {
    companion object { val EMPTY = Cell("") }
}

interface SpreadsheetReader {
    /** Sətirləri ardıcıl oxuyur. [onRow] false qaytararsa oxuma dayanır. Boş sətirlər ötürülür. */
    fun read(onRow: (rowIndex: Int, cells: List<Cell>) -> Boolean)

    companion object {
        /** Faylın tipini məzmununa (magic bytes) görə müəyyən edir. */
        fun open(file: File): SpreadsheetReader {
            val head = ByteArray(8)
            val n = file.inputStream().use { it.read(head) }
            return when {
                n >= 4 && head[0] == 'P'.code.toByte() && head[1] == 'K'.code.toByte() -> XlsxReader(file)
                n >= 8 && head[0] == 0xD0.toByte() && head[1] == 0xCF.toByte() && head[2] == 0x11.toByte() && head[3] == 0xE0.toByte() -> XlsReader(file)
                else -> CsvReader(file)
            }
        }
    }
}

internal fun plainNumber(v: Double): String {
    if (v.isNaN() || v.isInfinite()) return ""
    if (v == Math.rint(v) && Math.abs(v) < 1e17) return v.toLong().toString()
    return java.math.BigDecimal(v.toString()).stripTrailingZeros().toPlainString()
}

internal fun plainNumber(raw: String): String {
    val bd = raw.trim().toBigDecimalOrNull() ?: return raw.trim()
    val s = bd.stripTrailingZeros().toPlainString()
    return if (s == "0.0") "0" else s
}
