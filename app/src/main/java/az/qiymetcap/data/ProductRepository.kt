package az.qiymetcap.data

import androidx.room.withTransaction
import az.qiymetcap.barcode.BarcodeUtils
import az.qiymetcap.importer.ParsedRow
import az.qiymetcap.util.TextNorm
import kotlinx.coroutines.flow.Flow

class DuplicateBarcodeException(val existing: Product) :
    Exception("Bu barkod artıq başqa məhsulda var: ${existing.name}")

data class ImportResult(
    val added: Int,
    val updated: Int,
    val unchanged: Int,
    val deleted: Int,
)

class ProductRepository(private val db: AppDatabase) {
    private val products = db.productDao()
    private val scans = db.scanDao()
    private val queue = db.queueDao()

    // ---------- Çap siyahısı ----------
    val queueItems: Flow<List<QueueItem>> = queue.items()
    val queueLabelCount: Flow<Int> = queue.labelCount()

    suspend fun queueNow(): List<QueueItem> = queue.itemsNow()

    /** Məhsulu çap siyahısına əlavə edir (artıq varsa etiket sayı +[n]). Yeni sayı qaytarır. */
    suspend fun addToQueue(barcode: String, n: Int = 1): Int = db.withTransaction {
        val now = System.currentTimeMillis()
        queue.ensure(barcode, now)
        queue.increment(barcode, n, now)
        queue.copiesOf(barcode) ?: n
    }

    suspend fun setQueueCopies(barcode: String, copies: Int) {
        if (copies <= 0) queue.remove(barcode) else queue.setCopies(barcode, copies.coerceAtMost(999))
    }

    suspend fun removeFromQueue(barcode: String) = queue.remove(barcode)
    suspend fun clearQueue() = queue.clear()

    val productCount: Flow<Int> = products.countFlow()

    fun search(query: String, limit: Int = 3000): Flow<List<Product>> =
        products.search(TextNorm.fold(query.trim()), limit)

    fun recentScans(limit: Int = 300): Flow<List<ScanRecord>> = scans.recent(limit)

    /** Barkodu bazada axtarır (UPC-A/EAN-13/UPC-E variantlarını da yoxlayır). */
    suspend fun lookup(barcode: String): Product? {
        for (c in BarcodeUtils.lookupCandidates(barcode)) {
            products.findByBarcode(c)?.let { return it }
        }
        return null
    }

    suspend fun getById(id: Long): Product? = products.findById(id)

    suspend fun allProducts(): List<Product> = products.all()

    suspend fun recordScan(barcode: String, product: Product?) {
        scans.insert(
            ScanRecord(
                barcode = barcode,
                name = product?.name,
                price = product?.price,
                found = product != null,
            )
        )
        scans.trim(1000)
    }

    /** Yeni məhsul əlavə edir və ya mövcudunu yeniləyir. */
    suspend fun save(p: Product): Long {
        val clean = p.copy(
            barcode = p.barcode.trim(),
            name = p.name.trim(),
            code = p.code.trim(),
            category = p.category.trim(),
            updatedAt = System.currentTimeMillis(),
        ).withSearch()
        val existing = products.findByBarcode(clean.barcode)
        if (existing != null && existing.id != clean.id) throw DuplicateBarcodeException(existing)
        return if (clean.id == 0L) products.insert(clean) else {
            products.update(clean); clean.id
        }
    }

    suspend fun delete(p: Product) = products.delete(p)
    suspend fun deleteAllProducts() = products.deleteAll()
    suspend fun clearHistory() = scans.clear()

    suspend fun applyImport(items: List<ParsedRow>, replaceAll: Boolean): ImportResult =
        db.withTransaction {
            var deleted = 0
            if (replaceAll) {
                deleted = products.count()
                products.deleteAll()
            }
            var added = 0
            var updated = 0
            var same = 0
            val now = System.currentTimeMillis()
            for (it in items) {
                val ex = products.findByBarcode(it.barcode)
                if (ex == null) {
                    products.insert(
                        Product(
                            barcode = it.barcode, name = it.name, price = it.price,
                            code = it.code, category = it.category, updatedAt = now,
                        ).withSearch()
                    )
                    added++
                } else {
                    val merged = ex.copy(
                        name = it.name,
                        price = it.price,
                        code = it.code.ifBlank { ex.code },
                        category = it.category.ifBlank { ex.category },
                    )
                    if (merged.name == ex.name && merged.price == ex.price &&
                        merged.code == ex.code && merged.category == ex.category
                    ) {
                        same++
                    } else {
                        products.update(merged.copy(updatedAt = now).withSearch())
                        updated++
                    }
                }
            }
            if (replaceAll) deleted = (deleted - updated - same).coerceAtLeast(0)
            ImportResult(added, updated, same, deleted)
        }

    /** Backup-dan bərpa: bütün məhsulları əvəz edir. */
    suspend fun restore(list: List<Product>, history: List<ScanRecord>?) = db.withTransaction {
        products.deleteAll()
        for (p in list) {
            val clean = p.copy(id = 0).withSearch()
            if (products.findByBarcode(clean.barcode) == null) products.insert(clean)
        }
        if (history != null) {
            scans.clear()
            scans.insertAll(history.map { it.copy(id = 0) })
        }
    }

    suspend fun allHistory(): List<ScanRecord> = scans.all()
}
