package az.sayim.barkod.excel

import java.io.OutputStream
import java.io.Writer
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Minimal, axın əsaslı .xlsx yazıcı (Excel, LibreOffice, Google Sheets, WPS ilə uyğundur).
 * Mətnlər inline string kimi yazılır — barkodların baş sıfırları heç vaxt itmir.
 */
class XlsxWriter(out: OutputStream) : AutoCloseable {
    enum class Style(val id: Int) { NORMAL(0), HEADER(1), MONEY(2), TEXT(3), BOLD_MONEY(4), BOLD(5), QTY(6), BOLD_QTY(7), TITLE(8) }

    sealed interface V {
        data class Str(val s: String, val style: Style = Style.TEXT) : V
        data class Num(val n: Double, val style: Style = Style.NORMAL) : V
        data object Empty : V
    }

    private val zip = ZipOutputStream(out.buffered(64 * 1024))
    private val w: Writer = zip.writer(Charsets.UTF_8)
    private val sheets = ArrayList<String>()
    private var rowNum = 0
    private var inSheet = false

    fun beginSheet(name: String, columnWidths: List<Double>, freezeRows: Int = 1) {
        check(!inSheet)
        sheets += name.take(31).replace(Regex("[\\[\\]:*?/\\\\]"), "_")
        zip.putNextEntry(ZipEntry("xl/worksheets/sheet${sheets.size}.xml"))
        w.write("""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>""")
        w.write("""<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">""")
        if (freezeRows > 0) {
            w.write("""<sheetViews><sheetView workbookViewId="0"><pane ySplit="$freezeRows" topLeftCell="A${freezeRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>""")
        }
        w.write("<cols>")
        columnWidths.forEachIndexed { i, wd -> w.write("""<col min="${i + 1}" max="${i + 1}" width="$wd" customWidth="1"/>""") }
        w.write("</cols><sheetData>")
        rowNum = 0
        inSheet = true
    }

    fun row(values: List<V>) {
        rowNum++
        w.write("""<row r="$rowNum">""")
        values.forEachIndexed { i, v ->
            val ref = colName(i) + rowNum
            when (v) {
                is V.Str -> {
                    w.write("""<c r="$ref" t="inlineStr" s="${v.style.id}"><is><t xml:space="preserve">""")
                    escape(v.s)
                    w.write("</t></is></c>")
                }
                is V.Num -> {
                    val n = if (v.n.isNaN() || v.n.isInfinite()) 0.0 else v.n
                    val txt = if (n == Math.rint(n) && Math.abs(n) < 1e15) n.toLong().toString() else n.toString()
                    w.write("""<c r="$ref" s="${v.style.id}"><v>$txt</v></c>""")
                }
                V.Empty -> {}
            }
        }
        w.write("</row>")
    }

    fun endSheet() {
        check(inSheet)
        w.write("</sheetData></worksheet>")
        w.flush()
        zip.closeEntry()
        inSheet = false
    }

    private fun entry(name: String, content: String) {
        zip.putNextEntry(ZipEntry(name))
        w.write(content)
        w.flush()
        zip.closeEntry()
    }

    override fun close() {
        if (inSheet) endSheet()
        if (sheets.isEmpty()) { beginSheet("Sheet1", emptyList(), 0); endSheet() }
        val ct = StringBuilder()
        ct.append("""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">""")
        ct.append("""<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>""")
        ct.append("""<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>""")
        ct.append("""<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>""")
        sheets.indices.forEach { ct.append("""<Override PartName="/xl/worksheets/sheet${it + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>""") }
        ct.append("</Types>")
        entry("[Content_Types].xml", ct.toString())
        entry("_rels/.rels", """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>""")
        val wb = StringBuilder("""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>""")
        sheets.forEachIndexed { i, n -> wb.append("""<sheet name="${xml(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>""") }
        wb.append("</sheets></workbook>")
        entry("xl/workbook.xml", wb.toString())
        val rels = StringBuilder("""<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">""")
        sheets.indices.forEach { rels.append("""<Relationship Id="rId${it + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${it + 1}.xml"/>""") }
        rels.append("""<Relationship Id="rId${sheets.size + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>""")
        entry("xl/_rels/workbook.xml.rels", rels.toString())
        entry("xl/styles.xml", STYLES)
        w.flush()
        zip.finish()
        zip.close()
    }

    private fun escape(s: String) {
        for (ch in s) {
            when (ch) {
                '&' -> w.write("&amp;")
                '<' -> w.write("&lt;")
                '>' -> w.write("&gt;")
                '"' -> w.write("&quot;")
                else -> if (ch == '\t' || ch == '\n' || ch == '\r' || ch >= ' ') w.write(ch.code)
            }
        }
    }

    private fun xml(s: String) = s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;")

    companion object {
        fun colName(index: Int): String {
            var i = index + 1
            val sb = StringBuilder()
            while (i > 0) { val m = (i - 1) % 26; sb.insert(0, ('A' + m)); i = (i - 1) / 26 }
            return sb.toString()
        }

        private const val STYLES = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.###"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0D47A1"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFBDBDBD"/></left><right style="thin"><color rgb="FFBDBDBD"/></right><top style="thin"><color rgb="FFBDBDBD"/></top><bottom style="thin"><color rgb="FFBDBDBD"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="49" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="4" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="4" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="49" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"/><xf numFmtId="164" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"/><xf numFmtId="49" fontId="2" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>"""
    }
}
