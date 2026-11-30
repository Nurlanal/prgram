package az.qiymetcap.data

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface ProductDao {
    @Query("SELECT COUNT(*) FROM products")
    fun countFlow(): Flow<Int>

    @Query("SELECT COUNT(*) FROM products")
    suspend fun count(): Int

    @Query(
        "SELECT * FROM products WHERE (:q = '' OR search LIKE '%' || :q || '%') " +
            "ORDER BY name COLLATE NOCASE LIMIT :limit"
    )
    fun search(q: String, limit: Int): Flow<List<Product>>

    @Query("SELECT * FROM products WHERE barcode = :barcode LIMIT 1")
    suspend fun findByBarcode(barcode: String): Product?

    @Query("SELECT * FROM products WHERE id = :id")
    suspend fun findById(id: Long): Product?

    @Query("SELECT * FROM products ORDER BY name COLLATE NOCASE")
    suspend fun all(): List<Product>

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(p: Product): Long

    @Update
    suspend fun update(p: Product)

    @Delete
    suspend fun delete(p: Product)

    @Query("DELETE FROM products")
    suspend fun deleteAll()
}

@Dao
interface ScanDao {
    @Insert
    suspend fun insert(r: ScanRecord): Long

    @Insert
    suspend fun insertAll(r: List<ScanRecord>)

    @Query("SELECT * FROM scan_history ORDER BY scannedAt DESC LIMIT :limit")
    fun recent(limit: Int): Flow<List<ScanRecord>>

    @Query("SELECT * FROM scan_history ORDER BY scannedAt DESC")
    suspend fun all(): List<ScanRecord>

    @Query("DELETE FROM scan_history")
    suspend fun clear()

    @Query("DELETE FROM scan_history WHERE id NOT IN (SELECT id FROM scan_history ORDER BY scannedAt DESC LIMIT :keep)")
    suspend fun trim(keep: Int)
}
