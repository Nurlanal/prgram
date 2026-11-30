package az.qiymetcap.importer

import org.xmlpull.v1.XmlPullParser
import org.xmlpull.v1.XmlPullParserFactory
import java.io.ByteArrayInputStream
import java.io.InputStream
import java.math.BigDecimal
import java.util.TreeMap
import java.util.zip.ZipInputStream

/**
 * Yüngül .xlsx oxuyucu (Office Open XML). Apache POI-dən fərqli olaraq
 * Android-də sürətli işləyir və əlavə ağır kitabxana tələb etmir.
 */
object XlsxReader {

    fun read(input: InputStream): RawSheet {
        val entries = HashMap<String, ByteArray>()
        ZipInputStream(input).use { zis ->
            var e = zis.nextEntry
            while (e != null) {
                val name = e.name.trimStart('/').lowercase()
                if (!e.isDirectory && (name == "xl/workbook.xml" || name == "xl/_rels/workbook.xml.rels" ||
                        name == "xl/sharedstrings.xml" || (name.startsWith("xl/worksheets/") && name.endsWith(".xml")))
                ) {
                    entries[name] = zis.readBytes()
                }
                e = zis.nextEntry
            }
        }
        if (entries.isEmpty()) throw ImportException("Fayl düzgün Excel (.xlsx) faylı deyil")
        val shared = entries["xl/sharedstrings.xml"]?.let { parseSharedStrings(it) } ?: emptyList()

        val sheets = orderedSheets(entries)
        if (sheets.isEmpty()) throw ImportException("Excel faylında vərəq tapılmadı")
        var first: RawSheet? = null
        for ((title, path) in sheets) {
            val bytes = entries[path] ?: continue
            val rows = parseSheet(bytes, shared)
            val sheet = RawSheet(title, rows, "XLSX")
            if (first == null) first = sheet
            if (rows.any { !it.isBlank() }) return sheet
        }
        return first ?: throw ImportException("Excel faylında vərəq tapılmadı")
    }

    private fun newParser(bytes: ByteArray): XmlPullParser {
        val f = XmlPullParserFactory.newInstance()
        f.isNamespaceAware = true
        val p = f.newPullParser()
        p.setInput(ByteArrayInputStream(bytes), null)
        return p
    }

    /** workbook.xml sırası ilə (vərəq adı, fayl yolu). */
    private fun orderedSheets(entries: Map<String, ByteArray>): List<Pair<String, String>> {
        val rels = HashMap<String, String>()
        entries["xl/_rels/workbook.xml.rels"]?.let { bytes ->
            val p = newParser(bytes)
            while (p.next() != XmlPullParser.END_DOCUMENT) {
                if (p.eventType == XmlPullParser.START_TAG && p.name == "Relationship") {
                    val id = p.getAttributeValue(null, "Id") ?: continue
                    var target = p.getAttributeValue(null, "Target") ?: continue
                    target = if (target.startsWith("/")) target.trimStart('/') else "xl/$target"
                    rels[id] = target.lowercase()
                }
            }
        }
        val out = ArrayList<Pair<String, String>>()
        entries["xl/workbook.xml"]?.let { bytes ->
            val p = newParser(bytes)
            while (p.next() != XmlPullParser.END_DOCUMENT) {
                if (p.eventType == XmlPullParser.START_TAG && p.name == "sheet") {
                    val title = p.getAttributeValue(null, "name") ?: "Sheet"
                    var rid: String? = null
                    for (i in 0 until p.attributeCount) {
                        if (p.getAttributeName(i) == "id") rid = p.getAttributeValue(i)
                    }
                    val path = rid?.let { rels[it] }
                    if (path != null) out.add(title to path)
                }
            }
        }
        if (out.isEmpty()) {
            entries.keys.filter { it.startsWith("xl/worksheets/") }
                .sortedBy { k -> Regex("\\d+").find(k.substringAfterLast('/'))?.value?.toIntOrNull() ?: 0 }
                .forEach { out.add(it.substringAfterLast('/').removeSuffix(".xml") to it) }
        }
        return out
    }

    private fun parseSharedStrings(bytes: ByteArray): List<String> {
        val list = ArrayList<String>()
        val p = newParser(bytes)
        val sb = StringBuilder()
        var inSi = false
        var inT = false
        var phoneticDepth = 0
        while (p.next() != XmlPullParser.END_DOCUMENT) {
            when (p.eventType) {
                XmlPullParser.START_TAG -> when (p.name) {
                    "si" -> { inSi = true; sb.setLength(0) }
                    "rPh" -> phoneticDepth++
                    "t" -> if (inSi && phoneticDepth == 0) inT = true
                }
                XmlPullParser.TEXT -> if (inT) sb.append(p.text)
                XmlPullParser.END_TAG -> when (p.name) {
                    "si" -> { list.add(sb.toString()); inSi = false }
                    "rPh" -> phoneticDepth--
                    "t" -> inT = false
                }
            }
        }
        return list
    }

    /** "AB12" → 27 (0-dan sütun indeksi) */
    fun columnIndex(ref: String): Int {
        var col = 0
        var any = false
        for (ch in ref) {
            if (ch in 'A'..'Z') { col = col * 26 + (ch - 'A' + 1); any = true }
            else if (ch in 'a'..'z') { col = col * 26 + (ch - 'a' + 1); any = true }
            else break
        }
        return if (any) col - 1 else -1
    }

    private fun rowIndexFromRef(ref: String): Int? =
        ref.dropWhile { it.isLetter() }.toIntOrNull()?.minus(1)

    private fun parseSheet(bytes: ByteArray, shared: List<String>): List<RawRow> {
        val rows = TreeMap<Int, TreeMap<Int, RawCell>>()
        val p = newParser(bytes)
        var rowIdx = -1
        var colIdx = -1
        var cellType: String? = null
        var inCell = false
        var inV = false
        var inInlineT = false
        var inIs = false
        val vText = StringBuilder()
        val isText = StringBuilder()

        while (p.next() != XmlPullParser.END_DOCUMENT) {
            when (p.eventType) {
                XmlPullParser.START_TAG -> when (p.name) {
                    "row" -> {
                        val r = p.getAttributeValue(null, "r")?.toIntOrNull()
                        rowIdx = if (r != null) r - 1 else rowIdx + 1
                        colIdx = -1
                    }
                    "c" -> {
                        inCell = true
                        val ref = p.getAttributeValue(null, "r")
                        colIdx = if (ref != null) columnIndex(ref).takeIf { it >= 0 } ?: (colIdx + 1) else colIdx + 1
                        if (ref != null) rowIndexFromRef(ref)?.let { if (it >= 0) rowIdx = it }
                        cellType = p.getAttributeValue(null, "t")
                        vText.setLength(0)
                        isText.setLength(0)
                    }
                    "v" -> if (inCell) inV = true
                    "is" -> if (inCell) inIs = true
                    "t" -> if (inIs) inInlineT = true
                }
                XmlPullParser.TEXT -> {
                    if (inV) vText.append(p.text)
                    else if (inInlineT) isText.append(p.text)
                }
                XmlPullParser.END_TAG -> when (p.name) {
                    "v" -> inV = false
                    "t" -> inInlineT = false
                    "is" -> inIs = false
                    "c" -> {
                        inCell = false
                        val cell = buildCell(cellType, vText.toString(), isText.toString(), shared)
                        if (cell.text.isNotEmpty() && rowIdx >= 0 && colIdx >= 0) {
                            rows.getOrPut(rowIdx) { TreeMap() }[colIdx] = cell
                        }
                    }
                }
            }
        }
        return rows.map { (r, cols) ->
            val max = cols.lastKey()
            val list = ArrayList<RawCell>(max + 1)
            for (c in 0..max) list.add(cols[c] ?: RawCell.EMPTY)
            RawRow(r, list)
        }
    }

    private fun buildCell(type: String?, v: String, inline: String, shared: List<String>): RawCell =
        when (type) {
            "s" -> RawCell(v.trim().toIntOrNull()?.let { shared.getOrNull(it) } ?: "")
            "inlineStr" -> RawCell(inline)
            "str" -> RawCell(v)
            "b" -> RawCell(if (v.trim() == "1") "TRUE" else "FALSE")
            "e" -> RawCell(v)
            else -> numericCell(v.trim())
        }

    fun numericCell(raw: String): RawCell {
        if (raw.isEmpty()) return RawCell.EMPTY
        return try {
            val bd = BigDecimal(raw)
            val plain = bd.stripTrailingZeros().toPlainString()
            RawCell(plain, bd.toDouble())
        } catch (e: NumberFormatException) {
            RawCell(raw)
        }
    }
}
