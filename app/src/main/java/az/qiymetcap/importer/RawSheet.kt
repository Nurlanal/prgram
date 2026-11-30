package az.qiymetcap.importer

import java.io.BufferedInputStream
import java.io.InputStream

/** Cədvəldən oxunmuş xana. Rəqəm xanalarında [number] doludur. */
data class RawCell(val text: String, val number: Double? = null) {
    companion object { val EMPTY = RawCell("") }
}

/** [index] — Excel sətir nömrəsi (0-dan). */
data class RawRow(val index: Int, val cells: List<RawCell>) {
    fun cell(col: Int): RawCell = if (col in cells.indices) cells[col] else RawCell.EMPTY
    fun isBlank() = cells.all { it.text.isBlank() }
}

data class RawSheet(val name: String, val rows: List<RawRow>, val format: String)

class ImportException(message: String) : Exception(message)

object SpreadsheetReader {
    /** Faylın formatını məzmunundan (magic bytes) müəyyən edir və oxuyur. */
    fun read(input: InputStream, fileName: String = ""): RawSheet {
        val bis = BufferedInputStream(input, 64 * 1024)
        bis.mark(16)
        val head = ByteArray(8)
        val n = bis.read(head)
        bis.reset()
        if (n <= 0) throw ImportException("Fayl boşdur")
        return when {
            head[0] == 'P'.code.toByte() && head[1] == 'K'.code.toByte() -> XlsxReader.read(bis)
            n >= 4 && head[0] == 0xD0.toByte() && head[1] == 0xCF.toByte() &&
                head[2] == 0x11.toByte() && head[3] == 0xE0.toByte() -> XlsReader.read(bis)
            else -> {
                val lower = fileName.lowercase()
                if (lower.endsWith(".xls") || lower.endsWith(".xlsx")) {
                    // Bəzi proqramlar HTML/CSV faylını .xls adı ilə saxlayır
                    CsvReader.read(bis)
                } else CsvReader.read(bis)
            }
        }
    }
}
