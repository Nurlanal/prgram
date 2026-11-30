package az.sayim.barkod.data.db

import androidx.paging.PagingSource
import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

data class IdBarcode(val id: Long, val barcode: String)

@Dao
interface ProductDao {
    @Query("SELECT * FROM products WHERE barcode = :barcode LIMIT 1")
    suspend fun findByBarcode(barcode: String): ProductEntity?

    @Query("SELECT * FROM products WHERE id = :id")
    suspend fun getById(id: Long): ProductEntity?

    @Query("SELECT id, barcode FROM products WHERE barcode IN (:barcodes)")
    suspend fun findIdsByBarcodes(barcodes: List<String>): List<IdBarcode>

    @Query(
        """SELECT * FROM products WHERE (:q = '' OR name LIKE '%' || :q || '%' OR barcode LIKE :q || '%'
           OR code LIKE '%' || :q || '%') ORDER BY name"""
    )
    fun paging(q: String): PagingSource<Int, ProductEntity>

    @Query(
        """SELECT * FROM products WHERE (:q = '' OR name LIKE '%' || :q || '%' OR barcode LIKE :q || '%'
           OR code LIKE '%' || :q || '%') ORDER BY name LIMIT :limit"""
    )
    suspend fun search(q: String, limit: Int = 60): List<ProductEntity>

    @Query("SELECT * FROM products WHERE barcode IS NULL OR barcode = '' ORDER BY name")
    fun pagingWithoutBarcode(): PagingSource<Int, ProductEntity>

    @Query("SELECT COUNT(*) FROM products")
    fun observeCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM products")
    suspend fun count(): Int

    @Query("SELECT COUNT(*) FROM products WHERE barcode IS NULL OR barcode = ''")
    fun observeWithoutBarcodeCount(): Flow<Int>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(p: ProductEntity): Long

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertAllIgnore(list: List<ProductEntity>): List<Long>

    @Update
    suspend fun update(p: ProductEntity)

    @Query(
        """UPDATE products SET name = :name, code = :code, price = :price,
           systemQty = COALESCE(:systemQty, systemQty), updatedAt = :now WHERE id = :id"""
    )
    suspend fun updateFields(id: Long, name: String, code: String, price: Double, systemQty: Double?, now: Long)

    @Query("DELETE FROM products WHERE id = :id")
    suspend fun delete(id: Long)

    @Query("DELETE FROM products")
    suspend fun deleteAll()

    @Query(
        """SELECT p.id AS productId, p.name AS name, p.barcode AS barcode, p.code AS code, p.systemQty AS systemQty,
           IFNULL(c.quantity, 0) AS quantity, IFNULL(c.price, p.price) AS price
           FROM products p LEFT JOIN count_items c ON c.productId = p.id AND c.sessionId = :sessionId
           WHERE p.id > :afterId ORDER BY p.id LIMIT :limit"""
    )
    suspend fun exportChunk(sessionId: Long, afterId: Long, limit: Int): List<ExportRow>
}

@Dao
interface SessionDao {
    @Query(
        """SELECT s.*,
           (SELECT COUNT(*) FROM count_items c WHERE c.sessionId = s.id AND c.quantity > 0) AS uniqueCount,
           (SELECT IFNULL(SUM(c.quantity), 0) FROM count_items c WHERE c.sessionId = s.id) AS totalQty,
           (SELECT IFNULL(SUM(c.quantity * c.price), 0) FROM count_items c WHERE c.sessionId = s.id) AS totalAmount,
           (SELECT COUNT(*) FROM unknown_barcodes u WHERE u.sessionId = s.id) AS unknownCount,
           ((SELECT IFNULL(SUM(c.scanCount), 0) FROM count_items c WHERE c.sessionId = s.id) +
            (SELECT IFNULL(SUM(u.count), 0) FROM unknown_barcodes u WHERE u.sessionId = s.id)) AS scanCount
           FROM sessions s WHERE (:onlyCompleted = 0 OR s.status = 'COMPLETED')
           ORDER BY s.createdAt DESC"""
    )
    fun observeSummaries(onlyCompleted: Boolean): Flow<List<SessionSummary>>

    @Query("SELECT * FROM sessions WHERE id = :id")
    fun observe(id: Long): Flow<SessionEntity?>

    @Query("SELECT * FROM sessions WHERE id = :id")
    suspend fun get(id: Long): SessionEntity?

    @Query("SELECT * FROM sessions WHERE status != 'COMPLETED' ORDER BY updatedAt DESC LIMIT 1")
    fun observeLatestOpen(): Flow<SessionEntity?>

    @Query("SELECT * FROM sessions WHERE status != 'COMPLETED' ORDER BY updatedAt DESC LIMIT 1")
    suspend fun latestOpen(): SessionEntity?

    @Insert
    suspend fun insert(s: SessionEntity): Long

    @Query("UPDATE sessions SET name = :name, updatedAt = :now WHERE id = :id")
    suspend fun rename(id: Long, name: String, now: Long = System.currentTimeMillis())

    @Query("UPDATE sessions SET status = :status, updatedAt = :now, completedAt = :completedAt WHERE id = :id")
    suspend fun setStatus(id: Long, status: String, completedAt: Long?, now: Long = System.currentTimeMillis())

    @Query("UPDATE sessions SET updatedAt = :now WHERE id = :id")
    suspend fun touch(id: Long, now: Long)

    @Query("DELETE FROM sessions WHERE id = :id")
    suspend fun delete(id: Long)

    @Query(
        """SELECT
           (SELECT COUNT(*) FROM count_items c WHERE c.sessionId = :id AND c.quantity > 0) AS uniqueCount,
           (SELECT IFNULL(SUM(c.quantity), 0) FROM count_items c WHERE c.sessionId = :id) AS totalQty,
           (SELECT IFNULL(SUM(c.quantity * c.price), 0) FROM count_items c WHERE c.sessionId = :id) AS totalAmount,
           ((SELECT IFNULL(SUM(c.scanCount), 0) FROM count_items c WHERE c.sessionId = :id) +
            (SELECT IFNULL(SUM(u.count), 0) FROM unknown_barcodes u WHERE u.sessionId = :id)) AS scanCount,
           (SELECT COUNT(*) FROM unknown_barcodes u WHERE u.sessionId = :id) AS unknownCount"""
    )
    fun observeStats(id: Long): Flow<SessionStats>
}

@Dao
interface CountDao {
    @Query("SELECT * FROM count_items WHERE sessionId = :sessionId ORDER BY lastScanAt DESC")
    fun observeItems(sessionId: Long): Flow<List<CountItemEntity>>

    @Query("SELECT * FROM count_items WHERE sessionId = :sessionId ORDER BY name")
    suspend fun items(sessionId: Long): List<CountItemEntity>

    @Query("SELECT * FROM count_items WHERE sessionId = :sessionId AND productId = :productId")
    suspend fun get(sessionId: Long, productId: Long): CountItemEntity?

    @Query(
        """UPDATE count_items SET quantity = quantity + :delta, scanCount = scanCount + :scanDelta,
           lastScanAt = :now WHERE sessionId = :sessionId AND productId = :productId"""
    )
    suspend fun increment(sessionId: Long, productId: Long, delta: Double, scanDelta: Int, now: Long): Int

    @Query("UPDATE count_items SET quantity = :qty, lastScanAt = :now WHERE id = :id")
    suspend fun setQuantity(id: Long, qty: Double, now: Long)

    @Query("UPDATE count_items SET quantity = 0 WHERE sessionId = :sessionId")
    suspend fun resetAll(sessionId: Long)

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(item: CountItemEntity): Long

    @Query("DELETE FROM count_items WHERE id = :id")
    suspend fun delete(id: Long)

    @Query("DELETE FROM count_items WHERE sessionId = :sessionId AND productId = :productId")
    suspend fun deleteByProduct(sessionId: Long, productId: Long)

    @Query(
        """UPDATE count_items SET barcode = :barcode, name = :name, code = :code, price = :price
           WHERE productId = :productId AND sessionId IN (SELECT id FROM sessions WHERE status != 'COMPLETED')"""
    )
    suspend fun refreshSnapshot(productId: Long, barcode: String?, name: String, code: String, price: Double)

    // Tapılmayan barkodlar
    @Query("SELECT * FROM unknown_barcodes WHERE sessionId = :sessionId ORDER BY lastAt DESC")
    fun observeUnknown(sessionId: Long): Flow<List<UnknownBarcodeEntity>>

    @Query("SELECT * FROM unknown_barcodes WHERE sessionId = :sessionId ORDER BY lastAt DESC")
    suspend fun unknown(sessionId: Long): List<UnknownBarcodeEntity>

    @Query("SELECT * FROM unknown_barcodes WHERE sessionId = :sessionId AND barcode = :barcode")
    suspend fun getUnknown(sessionId: Long, barcode: String): UnknownBarcodeEntity?

    @Query("UPDATE unknown_barcodes SET count = count + :delta, lastAt = :now WHERE sessionId = :sessionId AND barcode = :barcode")
    suspend fun incrementUnknown(sessionId: Long, barcode: String, delta: Int, now: Long): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertUnknown(u: UnknownBarcodeEntity): Long

    @Query("DELETE FROM unknown_barcodes WHERE sessionId = :sessionId AND barcode = :barcode")
    suspend fun deleteUnknown(sessionId: Long, barcode: String)

    /** Məhsul yaradılan barkodu bütün açıq sessiyalarda tapılmayanlardan çıxarmaq üçün. */
    @Query("SELECT * FROM unknown_barcodes WHERE barcode = :barcode AND sessionId IN (SELECT id FROM sessions WHERE status != 'COMPLETED')")
    suspend fun unknownInOpenSessions(barcode: String): List<UnknownBarcodeEntity>
}

@Dao
interface EventDao {
    @Insert
    suspend fun insert(e: ScanEventEntity): Long

    @Query("SELECT * FROM scan_events WHERE sessionId = :sessionId ORDER BY id DESC LIMIT 1")
    suspend fun last(sessionId: Long): ScanEventEntity?

    @Query("SELECT * FROM scan_events WHERE sessionId = :sessionId ORDER BY id DESC LIMIT :limit")
    fun observeRecent(sessionId: Long, limit: Int = 300): Flow<List<ScanEventEntity>>

    @Query("SELECT COUNT(*) FROM scan_events WHERE sessionId = :sessionId")
    fun observeCount(sessionId: Long): Flow<Int>

    @Query("DELETE FROM scan_events WHERE id = :id")
    suspend fun delete(id: Long)
}

@Dao
interface PrintDao {
    @Query("SELECT * FROM print_items ORDER BY addedAt DESC, id DESC")
    fun observeAll(): Flow<List<PrintItemEntity>>

    @Query("SELECT * FROM print_items ORDER BY addedAt DESC, id DESC")
    suspend fun all(): List<PrintItemEntity>

    @Query("SELECT COUNT(*) FROM print_items")
    fun observeCount(): Flow<Int>

    @Query(
        """UPDATE print_items SET copies = copies + :copies, barcode = :barcode, name = :name, code = :code,
           price = :price, addedAt = :now WHERE productId = :productId"""
    )
    suspend fun addCopies(productId: Long, barcode: String?, name: String, code: String, price: Double, copies: Int, now: Long): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(item: PrintItemEntity): Long

    @Query("UPDATE print_items SET copies = :copies WHERE id = :id")
    suspend fun setCopies(id: Long, copies: Int)

    @Query("UPDATE print_items SET price = :price WHERE id = :id")
    suspend fun setPrice(id: Long, price: Double)

    @Query("DELETE FROM print_items WHERE id = :id")
    suspend fun delete(id: Long)

    @Query("DELETE FROM print_items")
    suspend fun clear()

    @Query("UPDATE print_items SET barcode = :barcode, name = :name, code = :code, price = :price WHERE id = :id")
    suspend fun updateFields(id: Long, barcode: String?, name: String, code: String, price: Double)

    /** Məhsul redaktə olunanda çap siyahısındakı surət də yenilənir. */
    @Query("UPDATE print_items SET barcode = :barcode, name = :name, code = :code, price = :price WHERE productId = :productId")
    suspend fun refreshFromProduct(productId: Long, barcode: String?, name: String, code: String, price: Double)
}
