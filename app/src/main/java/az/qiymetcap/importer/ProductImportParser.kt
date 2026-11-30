package az.qiymetcap.importer

import az.qiymetcap.barcode.BarcodeUtils
import az.qiymetcap.util.Fmt
import az.qiymetcap.util.TextNorm
import java.math.BigDecimal
import kotlin.math.abs
import kotlin.math.floor

/** Sütun indeksləri (0-dan); -1 = yoxdur. */
data class ColumnMapping(
    val name: Int,
    val barcode: Int,
    val price: Int,
    val code: Int = -1,
    val category: Int = -1,
) {
    fun describe(): String {
        fun c(i: Int) = if (i < 0) "—" else colLetter(i)
        return "Ad: ${c(name)}, Barkod: ${c(barcode)}, Qiymət: ${c(price)}, Kod: ${c(code)}, Kateqoriya: ${c(category)}"
    }

    companion object {
        fun colLetter(i: Int): String {
            var n = i + 1
            val sb = StringBuilder()
            while (n > 0) {
                val r = (n - 1) % 26
                sb.insert(0, ('A' + r))
                n = (n - 1) / 26
            }
            return sb.toString()
        }
    }
}

/** Əl ilə seçilmiş sütunlar. [headerRowIndex] — başlıq sətrinin Excel indeksi (0-dan), null = başlıq yoxdur. */
data class ForcedMapping(val mapping: ColumnMapping, val headerRowIndex: Int?)

data class ImportOptions(
    val hasHeader: Boolean = true,
    val autoDetect: Boolean = true,
    val manual: ColumnMapping = ColumnMapping(0, 1, 2, 3, 4),
    val fixLeadingZeros: Boolean = true,
)

data class ParsedRow(
    val rowNumber: Int,
    val barcode: String,
    val name: String,
    val price: Double,
    val code: String = "",
    val category: String = "",
)

enum class ErrorKind(val title: String) {
    NO_BARCODE("Barkod boşdur"),
    BAD_BARCODE("Barkod düzgün deyil"),
    NO_NAME("Məhsul adı boşdur"),
    NO_PRICE("Qiymət boşdur"),
    BAD_PRICE("Qiymət düzgün deyil"),
    NEGATIVE_PRICE("Qiymət mənfidir"),
}

data class RowError(val rowNumber: Int, val message: String, val preview: String, val kind: ErrorKind = ErrorKind.BAD_BARCODE)
data class DuplicateInfo(val barcode: String, val rows: List<Int>, val keptName: String)

data class ParseOutcome(
    val items: List<ParsedRow>,
    val errors: List<RowError>,
    val duplicates: List<DuplicateInfo>,
    val mapping: ColumnMapping,
    val headerRowNumber: Int?,
    val dataRows: Int,
    val autoDetected: Boolean,
    /** Sütunlar necə təyin olundu: "başlıq", "məzmun", "əl ilə". */
    val detection: String = "",
    /** Önizləmə üçün faylın ilk sətirləri. */
    val sampleRows: List<RawRow> = emptyList(),
    val columnCount: Int = 0,
) {
    /** Xətaların növlərə görə sayı (çoxdan aza). */
    val errorSummary: List<Pair<ErrorKind, Int>>
        get() = errors.groupingBy { it.kind }.eachCount().toList().sortedByDescending { it.second }
}

object ProductImportParser {

    private val barcodeKeys = listOf("barkod", "barcode", "strixkod", "strix", "штрихкод", "штрих", "ean", "upc", "barkodu", "kodbar", "bar")
    private val priceKeys = listOf("satisqiymeti", "satisqiymet", "qiymet", "qiymeti", "price", "цена", "ценапродажи", "стоимость", "satis", "mebleg", "azn", "manat")
    private val codeKeys = listOf("mehsulkodu", "malkodu", "kod", "code", "sku", "artikul", "артикул", "код", "kodu", "id")
    private val categoryKeys = listOf("kateqoriya", "kategoriya", "category", "qrup", "grup", "группа", "категория", "bolme", "nov")
    private val nameKeys = listOf("mehsuladi", "mehsulunadi", "malinadi", "maladi", "ad", "adi", "name", "productname", "mehsul", "mal", "товар", "наименование", "название", "description", "tesvir", "adlar")

    private fun norm(s: String): String = TextNorm.fold(s).filter { it.isLetterOrDigit() }

    /** Başlıq sətrini və sütunları başlıq mətninə görə tapır. */
    fun detectHeader(rows: List<RawRow>): Pair<RawRow, ColumnMapping>? {
        for (row in rows.take(20)) {
            val m = mapHeader(row) ?: continue
            return row to m
        }
        return null
    }

    private fun mapHeader(row: RawRow): ColumnMapping? {
        val headers = row.cells.map { norm(it.text) }
        if (headers.count { it.isNotEmpty() } < 2) return null
        // Başlıq sətrində barkod kimi rəqəmlər olmamalıdır
        if (row.cells.any { isBarcodeLike(it) }) return null
        val used = HashSet<Int>()

        fun find(keys: List<String>): Int {
            for (k in keys) {
                val i = headers.indexOfFirst { it == k }
                if (i >= 0 && i !in used) { used.add(i); return i }
            }
            for (k in keys) {
                if (k.length < 3) continue
                val i = headers.indices.firstOrNull { it !in used && headers[it].contains(k) }
                if (i != null) { used.add(i); return i }
            }
            return -1
        }

        val barcode = find(barcodeKeys)
        if (barcode < 0) return null
        val price = find(priceKeys)
        val code = find(codeKeys)
        val category = find(categoryKeys)
        val name = find(nameKeys)
        if (name < 0 && price < 0) return null
        return ColumnMapping(name, barcode, price, code, category)
    }

    // ---------------- Məzmuna görə sütun tanıma ----------------

    private fun digitsOf(cell: RawCell): String? {
        val n = cell.number
        if (n != null) {
            if (n < 0 || abs(n - floor(n)) > 1e-9) return null
            return try { BigDecimal(cell.text).toBigInteger().toString() } catch (e: Exception) { null }
        }
        val t = cell.text.trim().removePrefix("'").replace(" ", "")
        return if (BarcodeUtils.isDigits(t)) t else null
    }

    private fun isBarcodeLike(cell: RawCell): Boolean {
        val d = digitsOf(cell) ?: return false
        return d.length in 7..14
    }

    private fun isPriceLike(cell: RawCell): Boolean {
        val t = cell.text.trim()
        if (t.isEmpty()) return false
        val d = digitsOf(cell)
        if (d != null && d.length >= 7) return false
        if (cell.number == null && t.count { it.isLetter() } > 4) return false
        val v = parsePriceCell(cell) ?: return false
        return v > 0 && v < 1_000_000
    }

    private fun hasFraction(cell: RawCell): Boolean {
        val v = parsePriceCell(cell) ?: return false
        return abs(v - floor(v)) > 1e-9
    }

    private fun isNameLike(cell: RawCell): Boolean {
        val t = cell.text.trim()
        return cell.number == null && t.count { it.isLetter() } >= 2
    }

    /** Sütunları hüceyrələrin məzmununa görə təyin edir (başlıq tanınmadıqda). */
    fun detectByContent(rows: List<RawRow>): Pair<Int?, ColumnMapping>? {
        val sample = rows.take(300)
        if (sample.isEmpty()) return null
        val cols = sample.maxOf { it.cells.size }
        if (cols < 2) return null

        fun frac(col: Int, pred: (RawCell) -> Boolean): Double {
            val nonEmpty = sample.map { it.cell(col) }.filter { it.text.isNotBlank() }
            if (nonEmpty.size < maxOf(1, sample.size / 4)) return 0.0
            return nonEmpty.count(pred).toDouble() / sample.size
        }

        val barcodeScores = (0 until cols).map { c ->
            val f = frac(c, ::isBarcodeLike)
            val valid = frac(c) { cell -> digitsOf(cell)?.let { BarcodeUtils.gs1CheckOk(BarcodeUtils.restoreLeadingZero(it)) } == true }
            f + valid * 0.5
        }
        val barcode = barcodeScores.indices.maxByOrNull { barcodeScores[it] } ?: return null
        if (barcodeScores[barcode] < 0.3) return null

        val priceScores = (0 until cols).map { c ->
            if (c == barcode) -1.0 else frac(c, ::isPriceLike) + 0.4 * frac(c, ::hasFraction)
        }
        val price = priceScores.indices.maxByOrNull { priceScores[it] } ?: return null
        if (priceScores[price] < 0.3) return null

        val nameScores = (0 until cols).map { c ->
            if (c == barcode || c == price) -1.0 else {
                val f = frac(c, ::isNameLike)
                val avgLen = sample.map { it.cell(c).text.length }.average()
                f + (avgLen / 40.0).coerceAtMost(0.5)
            }
        }
        val name = nameScores.indices.maxByOrNull { nameScores[it] } ?: return null
        if (nameScores[name] < 0.3) return null

        // Başlıq: barkod sütununda barkod olan ilk sətirdən əvvəlki sətir
        val firstData = sample.indexOfFirst { isBarcodeLike(it.cell(barcode)) }
        val header = if (firstData > 0) sample[firstData - 1].index else null
        return header to ColumnMapping(name, barcode, price)
    }

    // ---------------- Əsas parse ----------------

    fun parse(sheet: RawSheet, opt: ImportOptions, forced: ForcedMapping? = null): ParseOutcome {
        val rows = sheet.rows.filter { !it.isBlank() }
        if (rows.isEmpty()) throw ImportException("Faylda məlumat yoxdur")
        val sample = rows.take(8)
        val colCount = rows.take(300).maxOf { it.cells.size }

        if (forced != null) {
            return parseWith(rows, forced.mapping, forced.headerRowIndex, opt, false, "əl ilə")
                .copy(sampleRows = sample, columnCount = colCount)
        }

        val candidates = ArrayList<ParseOutcome>()
        if (opt.autoDetect) {
            detectHeader(rows)?.let { (hdr, m) ->
                candidates.add(parseWith(rows, m, hdr.index, opt, true, "başlıq"))
            }
            detectByContent(rows)?.let { (hdr, m) ->
                candidates.add(parseWith(rows, m, hdr, opt, true, "məzmun"))
            }
        }
        val manualHeader = if (opt.hasHeader) rows.first().index else null
        val m = opt.manual
        if (m.name >= 0 && m.barcode >= 0 && m.price >= 0) {
            candidates.add(parseWith(rows, m, manualHeader, opt, false, "parametrlər"))
        }
        if (candidates.isEmpty()) {
            // Heç nə tanınmadı: önizləmə açılsın ki, istifadəçi sütunları əl ilə seçə bilsin
            candidates.add(parseWith(rows, ColumnMapping(0, 1, 2), manualHeader, opt, false, "tanınmadı"))
        }
        // Ən çox düzgün məhsul verən variant (bərabərlikdə başlığa görə olan)
        val best = candidates.maxWith(compareBy<ParseOutcome> { it.items.size }.thenBy { -candidates.indexOf(it) })
        return best.copy(sampleRows = sample, columnCount = colCount)
    }

    private fun parseWith(
        rows: List<RawRow>,
        mapping: ColumnMapping,
        headerRowIndex: Int?,
        opt: ImportOptions,
        auto: Boolean,
        detection: String,
    ): ParseOutcome {
        val dataRows = if (headerRowIndex != null) rows.filter { it.index > headerRowIndex } else rows
        val errors = ArrayList<RowError>()
        val byBarcode = LinkedHashMap<String, ParsedRow>()
        val dupRows = HashMap<String, MutableList<Int>>()

        for (row in dataRows) {
            val rn = row.index + 1
            val preview = row.cells.take(8).joinToString(" | ") { it.text }.take(140)
            val name = if (mapping.name >= 0) row.cell(mapping.name).text.trim().replace(Regex("\\s+"), " ") else ""
            val barcodeCell = if (mapping.barcode >= 0) row.cell(mapping.barcode) else RawCell.EMPTY
            val priceCell = if (mapping.price >= 0) row.cell(mapping.price) else RawCell.EMPTY

            val bc = normalizeBarcode(barcodeCell, opt.fixLeadingZeros)
            if (bc.error != null) {
                val kind = if (barcodeCell.text.isBlank()) ErrorKind.NO_BARCODE else ErrorKind.BAD_BARCODE
                errors.add(RowError(rn, bc.error, preview, kind)); continue
            }
            if (name.isEmpty()) { errors.add(RowError(rn, "Məhsul adı boşdur", preview, ErrorKind.NO_NAME)); continue }
            val price = parsePriceCell(priceCell)
            if (price == null) {
                if (priceCell.text.isBlank()) errors.add(RowError(rn, "Qiymət boşdur", preview, ErrorKind.NO_PRICE))
                else errors.add(RowError(rn, "Qiymət düzgün deyil: \"${priceCell.text}\"", preview, ErrorKind.BAD_PRICE))
                continue
            }
            if (price < 0) { errors.add(RowError(rn, "Qiymət mənfi ola bilməz", preview, ErrorKind.NEGATIVE_PRICE)); continue }

            val code = if (mapping.code >= 0) cleanText(row.cell(mapping.code)) else ""
            val category = if (mapping.category >= 0) row.cell(mapping.category).text.trim() else ""
            val parsed = ParsedRow(rn, bc.value!!, name, price, code, category)

            val prev = byBarcode[parsed.barcode]
            if (prev != null) {
                dupRows.getOrPut(parsed.barcode) { mutableListOf(prev.rowNumber) }.add(rn)
                byBarcode.remove(parsed.barcode)
            }
            byBarcode[parsed.barcode] = parsed
        }
        val duplicates = dupRows.map { (bc, list) -> DuplicateInfo(bc, list, byBarcode[bc]?.name ?: "") }
        return ParseOutcome(
            items = byBarcode.values.toList(),
            errors = errors,
            duplicates = duplicates,
            mapping = mapping,
            headerRowNumber = headerRowIndex?.plus(1),
            dataRows = dataRows.size,
            autoDetected = auto,
            detection = detection,
        )
    }

    data class BarcodeResult(val value: String?, val error: String?)

    fun normalizeBarcode(cell: RawCell, fixLeadingZeros: Boolean): BarcodeResult {
        val num = cell.number
        if (num != null) {
            if (num < 0 || abs(num - floor(num)) > 1e-9) {
                return BarcodeResult(null, "Barkod düzgün deyil: ${cell.text}")
            }
            var s = BigDecimal(cell.text.ifEmpty { "0" }).toBigInteger().toString()
            if (fixLeadingZeros) s = BarcodeUtils.restoreLeadingZero(s)
            return if (s == "0") BarcodeResult(null, "Barkod boşdur") else BarcodeResult(s, null)
        }
        var s = cell.text.trim()
        if (s.isEmpty()) return BarcodeResult(null, "Barkod boşdur")
        if (Regex("^\\d+([.,]\\d+)?[eE]\\+?\\d+$").matches(s)) {
            return BarcodeResult(null, "Barkod elmi formatdadır ($s). Excel-də sütunu \"Mətn\" formatına keçirin")
        }
        if (s.startsWith("'")) s = s.substring(1)
        s = s.replace(" ", "").replace(" ", "")
        if (s.endsWith(".0") && BarcodeUtils.isDigits(s.dropLast(2))) s = s.dropLast(2)
        if (s.isEmpty()) return BarcodeResult(null, "Barkod boşdur")
        if (s.length > 64 || s.any { it.isWhitespace() || it.code < 32 }) {
            return BarcodeResult(null, "Barkod düzgün deyil: $s")
        }
        return BarcodeResult(s, null)
    }

    fun parsePriceCell(cell: RawCell): Double? {
        cell.number?.let {
            return BigDecimal.valueOf(it).setScale(2, java.math.RoundingMode.HALF_UP).toDouble()
        }
        return Fmt.parsePrice(cell.text)
    }

    private fun cleanText(cell: RawCell): String {
        val t = cell.text.trim()
        return if (cell.number != null && t.endsWith(".0")) t.dropLast(2) else t
    }
}
