package az.sayim.barkod.data.repo

import androidx.paging.Pager
import androidx.paging.PagingConfig
import androidx.paging.PagingData
import androidx.room.withTransaction
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.util.BarcodeUtil
import kotlinx.coroutines.flow.Flow

class ProductRepository(private val db: AppDatabase) {
    private val dao = db.productDao()

    val count: Flow<Int> = dao.observeCount()
    val withoutBarcodeCount: Flow<Int> = dao.observeWithoutBarcodeCount()

    fun paged(query: String, onlyWithoutBarcode: Boolean): Flow<PagingData<ProductEntity>> =
        Pager(PagingConfig(pageSize = 60, prefetchDistance = 60, enablePlaceholders = false)) {
            if (onlyWithoutBarcode) dao.pagingWithoutBarcode() else dao.paging(query.trim())
        }.flow

    suspend fun search(q: String, limit: Int = 60) = dao.search(q.trim(), limit)

    /** Barkoda görə məhsul tapır (dəqiq, sonra UPC/EAN alternativləri). */
    suspend fun findByBarcode(code: String): ProductEntity? {
        dao.findByBarcode(code)?.let { return it }
        for (alt in BarcodeUtil.alternatives(code)) dao.findByBarcode(alt)?.let { return it }
        return null
    }

    suspend fun get(id: Long) = dao.getById(id)

    sealed interface SaveResult {
        data class Ok(val id: Long) : SaveResult
        data class DuplicateBarcode(val other: ProductEntity) : SaveResult
        data object EmptyName : SaveResult
    }

    /** Yeni məhsul yaradır və ya mövcudu yeniləyir (barkod təyini daxil). */
    suspend fun save(p: ProductEntity): SaveResult {
        if (p.name.isBlank()) return SaveResult.EmptyName
        val barcode = p.barcode?.let { BarcodeUtil.normalize(it) }?.ifEmpty { null }
        if (barcode != null) {
            val other = dao.findByBarcode(barcode)
            if (other != null && other.id != p.id) return SaveResult.DuplicateBarcode(other)
        }
        val now = System.currentTimeMillis()
        val clean = p.copy(barcode = barcode, name = p.name.trim(), code = p.code.trim(), updatedAt = now)
        return db.withTransaction {
            if (clean.id == 0L) {
                SaveResult.Ok(dao.insert(clean.copy(createdAt = now)))
            } else {
                dao.update(clean)
                db.countDao().refreshSnapshot(clean.id, clean.barcode, clean.name, clean.code, clean.price)
                db.printDao().refreshFromProduct(clean.id, clean.barcode, clean.name, clean.code, clean.price)
                SaveResult.Ok(clean.id)
            }
        }
    }

    suspend fun delete(id: Long) = dao.delete(id)
    suspend fun deleteAll() = dao.deleteAll()
    suspend fun total() = dao.count()
}
