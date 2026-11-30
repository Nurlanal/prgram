package az.sayim.barkod.importer

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import androidx.room.withTransaction
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.excel.Cell
import az.sayim.barkod.excel.SpreadsheetReader
import az.sayim.barkod.util.BarcodeUtil
import az.sayim.barkod.util.Fmt
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

enum class Field(val title: String, val required: Boolean) {
    BARCODE("Barkod", true),
    NAME("Məhsul adı", true),
    CODE("Məhsul kodu", false),
    PRICE("Qiymət", false),
    SYSTEM_QTY("Sistem üzrə miqdar", false),
}

enum class ImportMode(val title: String, val description: String) {
    UPSERT("Yenilə və əlavə et", "Mövcud barkodlar yenilənir, yeniləri əlavə olunur"),
    ADD_ONLY("Yalnız yeniləri əlavə et", "Bazada olan barkodlara toxunulmur"),
    REPLACE("Bazanı əvəz et", "Bütün köhnə məhsullar silinir, fayl yenidən yüklənir"),
}

data class Preview(
    val fileName: String,
    val rows: List<List<Cell>>,   // ilk sətirlər (başlıq daxil)
    val columnCount: Int,
)

data class ParsedRow(val barcode: String?, val name: String, val code: String, val price: Double, val systemQty: Double?)

data class ParseResult(
    val rows: List<ParsedRow>,
    val duplicateBarcodes: Map<String, Int>,   // barkod -> faylda neçə dəfə
    val emptyBarcode: Int,
    val skipped: Int,                          // adı və barkodu olmayan sətirlər
)

data class ImportResult(val added: Int, val updated: Int, val skippedExisting: Int, val withoutBarcode: Int, val duplicates: Int)

class ImportService(private val context: Context, private val db: AppDatabase) {
    private val tmp get() = File(context.cacheDir, "import_source.bin")

    /** Seçilmiş faylı müvəqqəti yerə köçürür və ilk sətirləri oxuyur. */
    suspend fun load(uri: Uri): Preview = withContext(Dispatchers.IO) {
        val name = displayName(uri) ?: "fayl"
        context.contentResolver.openInputStream(uri)?.use { input ->
            tmp.outputStream().use { input.copyTo(it, 64 * 1024) }
        } ?: throw IllegalStateException("Fayl açıla bilmədi")
        val rows = ArrayList<List<Cell>>()
        SpreadsheetReader.open(tmp).read { _, cells -> rows += cells; rows.size < 30 }
        if (rows.isEmpty()) throw IllegalStateException("Faylda məlumat tapılmadı")
        Preview(name, rows, rows.maxOf { it.size })
    }

    private fun displayName(uri: Uri): String? = runCatching {
        context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
            if (c.moveToFirst()) c.getString(0) else null
        }
    }.getOrNull()

    /**
     * Başlıq adlarına görə sütunları avtomatik tapır. Ad sütunu başlıqdan tapılmasa,
     * önizləmə sətirlərində ən çox hərf olan (mətn) sütun "Məhsul adı" kimi seçilir.
     */
    fun autoMap(header: List<Cell>, sample: List<List<Cell>> = emptyList()): Map<Field, Int> {
        fun norm(s: String) = s.lowercase().replace("ı", "i").replace("ə", "e").replace("ş", "s")
            .replace("ç", "c").replace("ğ", "g").replace("ö", "o").replace("ü", "u")
            .replace(Regex("[^a-z0-9а-яё]"), "")
        val keys = mapOf(
            Field.BARCODE to listOf("barkod", "barcode", "strixkod", "strixkodu", "ean", "штрихкод", "штрих", "gtin", "upc"),
            Field.NAME to listOf("mehsuladi", "mehsulunadi", "maladi", "malinadi", "adi", "ad", "name", "productname", "adlandirma",
                "наименование", "название", "товар", "номенклатура", "description", "mehsul", "mal"),
            Field.CODE to listOf("mehsulkodu", "mehsulunkodu", "kod", "kodu", "code", "artikul", "sku", "артикул", "код"),
            Field.PRICE to listOf("qiymet", "price", "satisqiymeti", "цена", "qiy"),
            Field.SYSTEM_QTY to listOf("sistem", "sistemuzremiqdar", "sistemuzremehsul", "miqdar", "qaliq", "stock", "qty", "quantity", "остаток", "количество"),
        )
        val codeLike = listOf("kod", "code", "artikul", "sku", "код", "артикул", "barkod", "barcode", "strix", "штрих")
        val result = HashMap<Field, Int>()
        val used = HashSet<Int>()
        val h = header.map { norm(it.text) }
        fun matches(f: Field, i: Int, exact: Boolean): Boolean {
            val v = h[i]
            if (v.isEmpty()) return false
            // "Məhsulun kodu" kimi sütun heç vaxt ad sütunu sayılmasın
            if (f == Field.NAME && !exact && codeLike.any { v.contains(it) }) return false
            return keys[f]!!.any { k -> if (exact) v == k else (k.length >= 3 && v.contains(k)) }
        }
        // Barkod və kod əvvəl müəyyənləşir ki, ad sütunu onları tutmasın
        val order = listOf(Field.BARCODE, Field.CODE, Field.NAME, Field.PRICE, Field.SYSTEM_QTY)
        for (exact in listOf(true, false)) for (f in order) {
            if (result.containsKey(f)) continue
            val idx = h.indices.firstOrNull { i -> i !in used && matches(f, i, exact) }
            if (idx != null) { result[f] = idx; used += idx }
        }
        if (!result.containsKey(Field.NAME) && sample.isNotEmpty()) {
            val cols = (sample.maxOfOrNull { it.size } ?: 0)
            val best = (0 until cols).filter { it !in used }.maxByOrNull { c ->
                sample.sumOf { r -> r.getOrNull(c)?.takeIf { it.number == null }?.text?.count { ch -> ch.isLetter() } ?: 0 }
            }
            if (best != null && sample.any { r -> (r.getOrNull(best)?.text?.count { it.isLetter() } ?: 0) >= 2 }) result[Field.NAME] = best
        }
        return result
    }

    /** Bütün faylı seçilmiş xəritə ilə oxuyur və dublikatları hesablayır. */
    suspend fun parse(mapping: Map<Field, Int>, hasHeader: Boolean, onProgress: (Int) -> Unit): ParseResult =
        withContext(Dispatchers.IO) {
            val rows = ArrayList<ParsedRow>(10_000)
            val seen = HashMap<String, Int>()
            var empty = 0
            var skipped = 0
            var first = true
            fun cell(cells: List<Cell>, f: Field): Cell? = mapping[f]?.let { cells.getOrNull(it) }
            SpreadsheetReader.open(tmp).read { _, cells ->
                if (first && hasHeader) { first = false; return@read true }
                first = false
                val bcRaw = cell(cells, Field.BARCODE)?.text ?: ""
                val bc = BarcodeUtil.normalize(bcRaw).ifEmpty { null }
                val name = cell(cells, Field.NAME)?.text?.trim().orEmpty()
                if (bc == null && name.isEmpty()) { skipped++; return@read true }
                val price = cell(cells, Field.PRICE)?.let { it.number ?: Fmt.parseNumber(it.text) } ?: 0.0
                val sys = cell(cells, Field.SYSTEM_QTY)?.let { it.number ?: Fmt.parseNumber(it.text) }
                val code = cell(cells, Field.CODE)?.text?.trim().orEmpty()
                if (bc == null) empty++ else seen[bc] = (seen[bc] ?: 0) + 1
                rows += ParsedRow(bc, name.ifEmpty { "Adsız məhsul" }, code, price, sys)
                if (rows.size % 2000 == 0) onProgress(rows.size)
                true
            }
            ParseResult(rows, seen.filterValues { it > 1 }, empty, skipped)
        }

    /** Məlumatları bazaya yazır. Dublikat barkodlarda fayldakı son sətir qəbul edilir. */
    suspend fun write(parsed: ParseResult, mode: ImportMode, onProgress: (done: Int, total: Int) -> Unit): ImportResult =
        withContext(Dispatchers.IO) {
            val dao = db.productDao()
            // dublikatlar: sonuncu qalır
            val unique = LinkedHashMap<String, ParsedRow>(parsed.rows.size * 2)
            val noBarcode = ArrayList<ParsedRow>()
            for (r in parsed.rows) if (r.barcode == null) noBarcode += r else { unique.remove(r.barcode); unique[r.barcode] = r }
            val all = unique.values.toList() + noBarcode
            var added = 0
            var updated = 0
            var skippedExisting = 0
            val total = all.size
            if (mode == ImportMode.REPLACE) db.withTransaction { dao.deleteAll() }
            val now = System.currentTimeMillis()
            all.chunked(500).forEachIndexed { ci, chunk ->
                db.withTransaction {
                    val codes = chunk.mapNotNull { it.barcode }
                    val existing = if (codes.isEmpty() || mode == ImportMode.REPLACE) emptyMap()
                    else dao.findIdsByBarcodes(codes).associate { it.barcode to it.id }
                    val toInsert = ArrayList<ProductEntity>(chunk.size)
                    for (r in chunk) {
                        val id = r.barcode?.let { existing[it] }
                        if (id != null) {
                            if (mode == ImportMode.UPSERT) {
                                dao.updateFields(id, r.name, r.code, r.price, r.systemQty, now)
                                db.countDao().refreshSnapshot(id, r.barcode, r.name, r.code, r.price)
                                updated++
                            } else skippedExisting++
                        } else {
                            toInsert += ProductEntity(barcode = r.barcode, name = r.name, code = r.code, price = r.price,
                                systemQty = r.systemQty, createdAt = now, updatedAt = now)
                        }
                    }
                    if (toInsert.isNotEmpty()) added += dao.insertAllIgnore(toInsert).count { it > 0 }
                }
                onProgress(minOf((ci + 1) * 500, total), total)
            }
            tmp.delete()
            ImportResult(added, updated, skippedExisting, noBarcode.size, parsed.duplicateBarcodes.size)
        }
}
