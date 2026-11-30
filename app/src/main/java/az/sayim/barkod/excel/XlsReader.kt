package az.sayim.barkod.excel

import jxl.CellType
import jxl.NumberCell
import jxl.Workbook
import jxl.WorkbookSettings
import java.io.File

/** Köhnə .xls (Excel 97-2003) faylları üçün oxuyucu (JExcelAPI). */
class XlsReader(private val file: File) : SpreadsheetReader {
    override fun read(onRow: (rowIndex: Int, cells: List<Cell>) -> Boolean) {
        val settings = WorkbookSettings().apply {
            setSuppressWarnings(true)
            setGCDisabled(true)
        }
        val wb = Workbook.getWorkbook(file, settings)
        try {
            val sheet = wb.getSheet(0)
            for (r in 0 until sheet.rows) {
                val src = sheet.getRow(r)
                val cells = ArrayList<Cell>(src.size)
                for (c in src) {
                    cells += when (c.type) {
                        CellType.NUMBER, CellType.NUMBER_FORMULA -> {
                            val v = (c as NumberCell).value
                            val contents = c.contents?.trim() ?: ""
                            // "0000000000000" kimi formatlı xanada göstərilən mətn sıfırları saxlayır
                            val text = if (contents.isNotEmpty() && contents.all { it.isDigit() }) contents else plainNumber(v)
                            Cell(text, v)
                        }
                        CellType.EMPTY -> Cell.EMPTY
                        else -> Cell(c.contents ?: "")
                    }
                }
                if (cells.any { it.text.isNotBlank() }) if (!onRow(r, cells)) break
            }
        } finally {
            wb.close()
        }
    }
}
