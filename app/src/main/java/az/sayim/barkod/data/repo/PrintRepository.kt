package az.sayim.barkod.data.repo

import androidx.room.withTransaction
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.PrintItemEntity
import az.sayim.barkod.data.db.ProductEntity

/** Qiymət çapı bölməsi: sayımdan köçürmə, nüsxə sayı, qiymət düzəlişi. */
class PrintRepository(private val db: AppDatabase) {
    private val dao = db.printDao()

    val items = dao.observeAll()
    val count = dao.observeCount()
    suspend fun all() = dao.all()

    private suspend fun add(productId: Long, barcode: String?, name: String, code: String, price: Double, copies: Int, now: Long) {
        if (dao.addCopies(productId, barcode, name, code, price, copies, now) == 0) {
            dao.insert(PrintItemEntity(productId = productId, barcode = barcode, name = name, code = code, price = price, copies = copies, addedAt = now))
        }
    }

    suspend fun addProduct(p: ProductEntity, copies: Int = 1) = add(p.id, p.barcode, p.name, p.code, p.price, copies, System.currentTimeMillis())

    /**
     * Sayımdakı (miqdarı > 0) məhsulları çap siyahısına köçürür.
     * @param copiesByQuantity true — sayılan miqdar qədər etiket, false — hər məhsula 1 etiket.
     * @param removeFromCount true — köçürülən sətirlər sayımdan silinir.
     * @return köçürülən məhsul sayı
     */
    suspend fun moveFromCount(sessionId: Long, copiesByQuantity: Boolean, removeFromCount: Boolean): Int = db.withTransaction {
        val items = db.countDao().items(sessionId).filter { it.quantity > 0 }
        val now = System.currentTimeMillis()
        // ən son skan olunan siyahının başında görünsün
        items.sortedBy { it.lastScanAt }.forEachIndexed { i, it ->
            val copies = if (copiesByQuantity) Math.ceil(it.quantity).toInt().coerceIn(1, 999) else 1
            // məhsul bazada yenilənibsə ən son ad/qiyməti götür
            val p = db.productDao().getById(it.productId)
            add(it.productId, p?.barcode ?: it.barcode, p?.name ?: it.name, p?.code ?: it.code, p?.price ?: it.price, copies, now + i)
            if (removeFromCount) db.countDao().delete(it.id)
        }
        items.size
    }

    suspend fun setCopies(item: PrintItemEntity, copies: Int) = dao.setCopies(item.id, copies.coerceIn(1, 999))

    /** Etiket qiymətini dəyişir; [updateProduct] true olarsa məhsul bazasında da yenilənir. */
    suspend fun setPrice(item: PrintItemEntity, price: Double, updateProduct: Boolean) = db.withTransaction {
        dao.setPrice(item.id, price)
        if (updateProduct) {
            val p = db.productDao().getById(item.productId) ?: return@withTransaction
            db.productDao().updateFields(p.id, p.name, p.code, price, null, System.currentTimeMillis())
            db.countDao().refreshSnapshot(p.id, p.barcode, p.name, p.code, price)
        }
    }

    /**
     * Çap siyahısındakı məhsulu redaktə edir (ad, barkod, kod, qiymət).
     * [updateProduct] true olarsa dəyişiklik məhsul bazasına da yazılır (sayım siyahıları da yenilənir).
     * @return xəta mətni və ya uğurda null
     */
    suspend fun edit(item: PrintItemEntity, name: String, barcode: String?, code: String, price: Double, updateProduct: Boolean): String? {
        if (name.isBlank()) return "Məhsul adı boş ola bilməz"
        val bc = barcode?.let { az.sayim.barkod.util.BarcodeUtil.normalize(it) }?.ifEmpty { null }
        if (updateProduct) {
            val p = db.productDao().getById(item.productId)
            if (p != null) {
                when (val r = ProductRepository(db).save(p.copy(name = name, barcode = bc, code = code, price = price))) {
                    is ProductRepository.SaveResult.DuplicateBarcode -> return "Bu barkod artıq \"${r.other.name}\" məhsuluna aiddir"
                    ProductRepository.SaveResult.EmptyName -> return "Məhsul adı boş ola bilməz"
                    is ProductRepository.SaveResult.Ok -> {}
                }
            }
        }
        dao.updateFields(item.id, bc, name.trim(), code.trim(), price)
        return null
    }

    suspend fun delete(item: PrintItemEntity) = dao.delete(item.id)
    suspend fun clear() = dao.clear()
}
