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

data class RowError(val rowNumber: Int, val message: String, val preview: String)
data class DuplicateInfo(val barcode: String, val rows: List<Int>, val keptName: String)

data class ParseOutcome(
    val items: List<ParsedRow>,
    val errors: List<RowError>,
    val duplicates: List<DuplicateInfo>,
    val mapping: ColumnMapping,
    val headerRowNumber: Int?,
    val dataRows: Int,
    val autoDetected: Boolean,
)

object ProductImportParser {

    private val barcodeKeys = listOf("barkod", "barcode", "strixkod", "strix", "ean", "upc", "штрих", "barkodu", "kodbar")
    private val priceKeys = listOf("satisqiymeti", "qiymet", "qiymeti", "price", "цена", "стоимость", "mebleg", "azn")
    private val codeKeys = listOf("mehsulkodu", "kod", "code", "sku", "artikul", "артикул", "код", "kodu")
    private val categoryKeys = listOf("kateqoriya", "kategoriya", "category", "qrup", "grup", "группа", "категория", "bolme", "nov")
    private val nameKeys = listOf("mehsuladi", "mehsulunadi", "malinadi", "ad", "adi", "name", "productname", "mehsul", "mal", "товар", "наименование", "название", "description", "tesvir")

    private fun norm(s: String): String = TextNorm.fold(s).filter { it.isLetterOrDigit() }

    /** Başlıq sətrini və sütunları avtomatik tapır. */
    fun detectHeader(rows: List<RawRow>): Pair<RawRow, ColumnMapping>? {
        for (row in rows.take(15)) {
            val m = mapHeader(row) ?: continue
            return row to m
        }
        return null
    }

    private fun mapHeader(row: RawRow): ColumnMapping? {
        val headers = row.cells.map { norm(it.text) }
        if (headers.count { it.isNotEmpty() } < 2) return null
        val used = HashSet<Int>()

        fun find(keys: List<String>): Int {
            // 1) tam uyğunluq
            for (k in keys) {
                val i = headers.indexOfFirst { it == k }
                if (i >= 0 && i !in used) { used.add(i); return i }
            }
            // 2) daxilində olma (prioritetə görə)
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

    fun parse(sheet: RawSheet, opt: ImportOptions): ParseOutcome {
        val rows = sheet.rows.filter { !it.isBlank() }
        if (rows.isEmpty()) throw ImportException("Faylda məlumat yoxdur")

        var mapping = opt.manual
        var dataRows = rows
        var headerRowNumber: Int? = null
        var auto = false

        val detected = if (opt.autoDetect) detectHeader(rows) else null
        if (detected != null) {
            mapping = detected.second
            headerRowNumber = detected.first.index + 1
            dataRows = rows.filter { it.index > detected.first.index }
            auto = true
        } else if (opt.hasHeader) {
            headerRowNumber = rows.first().index + 1
            dataRows = rows.drop(1)
        }
        if (mapping.name < 0) throw ImportException("Məhsul adı sütunu tapılmadı. Parametrlərdə sütunları təyin edin.")
        if (mapping.barcode < 0) throw ImportException("Barkod sütunu tapılmadı. Parametrlərdə sütunları təyin edin.")
        if (mapping.price < 0) throw ImportException("Qiymət sütunu tapılmadı. Parametrlərdə sütunları təyin edin.")

        val errors = ArrayList<RowError>()
        val byBarcode = LinkedHashMap<String, ParsedRow>()
        val dupRows = HashMap<String, MutableList<Int>>()

        for (row in dataRows) {
            val rn = row.index + 1
            val preview = row.cells.take(6).joinToString(" | ") { it.text }.take(120)
            val name = row.cell(mapping.name).text.trim().replace(Regex("\\s+"), " ")
            val barcodeCell = row.cell(mapping.barcode)
            val priceCell = row.cell(mapping.price)

            val bc = normalizeBarcode(barcodeCell, opt.fixLeadingZeros)
            if (bc.error != null) { errors.add(RowError(rn, bc.error, preview)); continue }
            if (name.isEmpty()) { errors.add(RowError(rn, "Məhsul adı boşdur", preview)); continue }
            val price = parsePriceCell(priceCell)
            if (price == null) {
                errors.add(RowError(rn, if (priceCell.text.isBlank()) "Qiymət boşdur" else "Qiymət düzgün deyil: \"${priceCell.text}\"", preview))
                continue
            }
            if (price < 0) { errors.add(RowError(rn, "Qiymət mənfi ola bilməz", preview)); continue }

            val code = if (mapping.code >= 0) cleanText(row.cell(mapping.code)) else ""
            val category = if (mapping.category >= 0) row.cell(mapping.category).text.trim() else ""
            val parsed = ParsedRow(rn, bc.value!!, name, price, code, category)

            val prev = byBarcode[parsed.barcode]
            if (prev != null) {
                dupRows.getOrPut(parsed.barcode) { mutableListOf(prev.rowNumber) }.add(rn)
                byBarcode.remove(parsed.barcode) // son sətir saxlanılır
            }
            byBarcode[parsed.barcode] = parsed
        }
        val duplicates = dupRows.map { (bc, list) -> DuplicateInfo(bc, list, byBarcode[bc]?.name ?: "") }
        return ParseOutcome(
            items = byBarcode.values.toList(),
            errors = errors,
            duplicates = duplicates,
            mapping = mapping,
            headerRowNumber = headerRowNumber,
            dataRows = dataRows.size,
            autoDetected = auto,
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
