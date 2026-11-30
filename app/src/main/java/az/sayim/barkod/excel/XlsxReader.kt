package az.sayim.barkod.excel

import android.util.Xml
import org.xmlpull.v1.XmlPullParser
import java.io.File
import java.io.InputStream
import java.util.zip.ZipFile

/**
 * Yüngül, axın (streaming) əsaslı .xlsx oxuyucu. 100.000+ sətri az yaddaşla oxuyur.
 * Barkodlar mətn kimi qaytarılır; "0000000000000" kimi xüsusi formatlı rəqəm xanalarında
 * baş sıfırlar bərpa olunur.
 */
class XlsxReader(private val file: File) : SpreadsheetReader {

    private fun parser(input: InputStream): XmlPullParser =
        Xml.newPullParser().apply {
            setFeature(XmlPullParser.FEATURE_PROCESS_NAMESPACES, false)
            setInput(input, null)
        }

    private val XmlPullParser.local: String get() = name.substringAfter(':')

    private fun XmlPullParser.attr(localName: String): String? {
        for (i in 0 until attributeCount) {
            val n = getAttributeName(i)
            if (n == localName || n.substringAfter(':') == localName) return getAttributeValue(i)
        }
        return null
    }

    override fun read(onRow: (rowIndex: Int, cells: List<Cell>) -> Boolean) {
        ZipFile(file).use { zip ->
            fun entry(path: String) = zip.getEntry(path) ?: zip.entries().asSequence().firstOrNull { it.name.equals(path, true) }
            val shared = entry("xl/sharedStrings.xml")?.let { e -> zip.getInputStream(e).use { readSharedStrings(it) } } ?: emptyList()
            val padByStyle = entry("xl/styles.xml")?.let { e -> zip.getInputStream(e).use { readStyles(it) } } ?: IntArray(0)
            val sheetPath = findFirstSheet(zip)
            val sheet = entry(sheetPath) ?: zip.entries().asSequence().firstOrNull {
                it.name.startsWith("xl/worksheets/") && it.name.endsWith(".xml")
            } ?: throw IllegalStateException("Excel faylında vərəq tapılmadı")
            zip.getInputStream(sheet).use { readSheet(it, shared, padByStyle, onRow) }
        }
    }

    private fun findFirstSheet(zip: ZipFile): String {
        try {
            val wb = zip.getEntry("xl/workbook.xml") ?: return "xl/worksheets/sheet1.xml"
            var rid: String? = null
            zip.getInputStream(wb).use { s ->
                val p = parser(s)
                while (p.next() != XmlPullParser.END_DOCUMENT) {
                    if (p.eventType == XmlPullParser.START_TAG && p.local == "sheet") {
                        rid = p.attr("id"); break
                    }
                }
            }
            val rels = zip.getEntry("xl/_rels/workbook.xml.rels") ?: return "xl/worksheets/sheet1.xml"
            zip.getInputStream(rels).use { s ->
                val p = parser(s)
                while (p.next() != XmlPullParser.END_DOCUMENT) {
                    if (p.eventType == XmlPullParser.START_TAG && p.local == "Relationship" && p.attr("Id") == rid) {
                        val t = p.attr("Target") ?: break
                        return if (t.startsWith("/")) t.removePrefix("/") else "xl/" + t.removePrefix("./")
                    }
                }
            }
        } catch (_: Exception) { }
        return "xl/worksheets/sheet1.xml"
    }

    private fun readSharedStrings(input: InputStream): List<String> {
        val list = ArrayList<String>(4096)
        val p = parser(input)
        val sb = StringBuilder()
        var inSi = false
        var inT = false
        var skipDepth = 0 // rPh (fonetik) daxilində mətni ötür
        while (true) {
            when (p.next()) {
                XmlPullParser.END_DOCUMENT -> break
                XmlPullParser.START_TAG -> when (p.local) {
                    "si" -> { inSi = true; sb.setLength(0) }
                    "t" -> inT = true
                    "rPh" -> skipDepth++
                }
                XmlPullParser.TEXT -> if (inSi && inT && skipDepth == 0) sb.append(p.text)
                XmlPullParser.END_TAG -> when (p.local) {
                    "si" -> { inSi = false; list.add(sb.toString()) }
                    "t" -> inT = false
                    "rPh" -> skipDepth--
                }
            }
        }
        return list
    }

    /** cellXfs indeksinə görə "baş sıfır" uzunluğu (format "000..0" olduqda), əks halda 0. */
    private fun readStyles(input: InputStream): IntArray {
        val customPad = HashMap<Int, Int>()
        val xfFmt = ArrayList<Int>()
        val p = parser(input)
        var inCellXfs = false
        while (true) {
            when (p.next()) {
                XmlPullParser.END_DOCUMENT -> break
                XmlPullParser.START_TAG -> when (p.local) {
                    "numFmt" -> {
                        val id = p.attr("numFmtId")?.toIntOrNull()
                        val code = p.attr("formatCode")?.replace("\"", "")?.replace("\\", "") ?: ""
                        if (id != null && code.length > 1 && code.all { it == '0' }) customPad[id] = code.length
                    }
                    "cellXfs" -> inCellXfs = true
                    "xf" -> if (inCellXfs) xfFmt.add(p.attr("numFmtId")?.toIntOrNull() ?: 0)
                }
                XmlPullParser.END_TAG -> if (p.local == "cellXfs") inCellXfs = false
            }
        }
        return IntArray(xfFmt.size) { customPad[xfFmt[it]] ?: 0 }
    }

    private fun colIndex(ref: String?): Int {
        if (ref == null) return -1
        var n = 0
        var any = false
        for (ch in ref) {
            if (ch in 'A'..'Z') { n = n * 26 + (ch - 'A' + 1); any = true }
            else if (ch in 'a'..'z') { n = n * 26 + (ch - 'a' + 1); any = true }
            else break
        }
        return if (any) n - 1 else -1
    }

    private fun readSheet(
        input: InputStream, shared: List<String>, padByStyle: IntArray,
        onRow: (Int, List<Cell>) -> Boolean,
    ) {
        val p = parser(input)
        var row = ArrayList<Cell>()
        var rowIndex = -1
        var col = -1
        var type: String? = null
        var style = 0
        val value = StringBuilder()
        var inV = false
        var inIsT = false
        var inIs = false
        while (true) {
            when (p.next()) {
                XmlPullParser.END_DOCUMENT -> return
                XmlPullParser.START_TAG -> when (p.local) {
                    "row" -> {
                        row = ArrayList(8)
                        val r = p.attr("r")?.toIntOrNull()
                        rowIndex = if (r != null) r - 1 else rowIndex + 1
                        col = -1
                    }
                    "c" -> {
                        val c = colIndex(p.attr("r"))
                        col = if (c >= 0) c else col + 1
                        type = p.attr("t")
                        style = p.attr("s")?.toIntOrNull() ?: 0
                        value.setLength(0)
                    }
                    "v" -> inV = true
                    "is" -> inIs = true
                    "t" -> if (inIs) inIsT = true
                }
                XmlPullParser.TEXT -> if (inV || inIsT) value.append(p.text)
                XmlPullParser.END_TAG -> when (p.local) {
                    "v" -> inV = false
                    "t" -> inIsT = false
                    "is" -> inIs = false
                    "c" -> {
                        val raw = value.toString()
                        val cell = when (type) {
                            "s" -> Cell(raw.trim().toIntOrNull()?.let { shared.getOrNull(it) } ?: "")
                            "inlineStr", "str" -> Cell(raw)
                            "b" -> Cell(if (raw == "1") "TRUE" else "FALSE")
                            "e" -> Cell("")
                            else -> {
                                val num = raw.trim().toDoubleOrNull()
                                if (num == null) Cell(raw) else {
                                    var text = plainNumber(raw)
                                    val pad = padByStyle.getOrNull(style) ?: 0
                                    if (pad > 0 && text.all { it.isDigit() } && text.length < pad) text = text.padStart(pad, '0')
                                    Cell(text, num)
                                }
                            }
                        }
                        if (col >= 0) {
                            while (row.size < col) row.add(Cell.EMPTY)
                            if (row.size == col) row.add(cell) else row[col] = cell
                        }
                    }
                    "row" -> {
                        if (row.any { it.text.isNotBlank() }) {
                            if (!onRow(rowIndex, row)) return
                        }
                    }
                }
            }
        }
    }
}
