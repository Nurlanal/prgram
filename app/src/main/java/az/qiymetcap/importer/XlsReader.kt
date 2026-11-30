package az.qiymetcap.importer

import jxl.CellType
import jxl.NumberCell
import jxl.NumberFormulaCell
import jxl.Workbook
import jxl.WorkbookSettings
import java.io.InputStream
import java.math.BigDecimal

/** Köhnə .xls (Excel 97-2003) faylları JExcelApi ilə oxunur. */
object XlsReader {
    fun read(input: InputStream): RawSheet {
        val ws = WorkbookSettings().apply {
            setSuppressWarnings(true)
            setGCDisabled(true)
            setEncoding("Cp1252")
        }
        val wb = try {
            Workbook.getWorkbook(input, ws)
        } catch (e: Exception) {
            throw ImportException("Köhnə Excel (.xls) faylı oxunmadı: ${e.message ?: e.javaClass.simpleName}")
        }
        try {
            var first: RawSheet? = null
            for (sheet in wb.sheets) {
                val rows = ArrayList<RawRow>()
                for (r in 0 until sheet.rows) {
                    val cells = sheet.getRow(r)
                    val list = ArrayList<RawCell>(cells.size)
                    for (c in cells) {
                        val cell = when (c.type) {
                            CellType.NUMBER -> num((c as NumberCell).value)
                            CellType.NUMBER_FORMULA -> num((c as NumberFormulaCell).value)
                            CellType.EMPTY -> RawCell.EMPTY
                            else -> RawCell(c.contents ?: "")
                        }
                        list.add(cell)
                    }
                    val row = RawRow(r, list)
                    if (!row.isBlank()) rows.add(row)
                }
                val rs = RawSheet(sheet.name, rows, "XLS")
                if (first == null) first = rs
                if (rows.isNotEmpty()) return rs
            }
            return first ?: throw ImportException("Excel faylında vərəq tapılmadı")
        } finally {
            wb.close()
        }
    }

    private fun num(d: Double): RawCell {
        if (d.isNaN() || d.isInfinite()) return RawCell.EMPTY
        val plain = BigDecimal.valueOf(d).stripTrailingZeros().toPlainString()
        return RawCell(plain, d)
    }
}
