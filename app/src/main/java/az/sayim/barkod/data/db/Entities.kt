package az.sayim.barkod.data.db

import androidx.room.ColumnInfo
import androidx.room.Embedded
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

/** Məhsul bazası. Barkod əsas identifikatordur (unikal), lakin barkodsuz məhsul da ola bilər (NULL). */
@Entity(
    tableName = "products",
    indices = [Index(value = ["barcode"], unique = true), Index("name"), Index("code")]
)
data class ProductEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val barcode: String?,
    val name: String,
    val code: String = "",
    val price: Double = 0.0,
    /** Sistem üzrə (uçot) miqdarı — Excel-də varsa. */
    val systemQty: Double? = null,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
)

object SessionStatus {
    const val ACTIVE = "ACTIVE"
    const val PAUSED = "PAUSED"
    const val COMPLETED = "COMPLETED"
}

@Entity(tableName = "sessions", indices = [Index("status")])
data class SessionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val status: String = SessionStatus.ACTIVE,
    val createdAt: Long = System.currentTimeMillis(),
    val updatedAt: Long = System.currentTimeMillis(),
    val completedAt: Long? = null,
)

/** Sayım sətiri. Məhsul məlumatlarının surəti saxlanılır ki, məhsul silinsə belə nəticə itməsin. */
@Entity(
    tableName = "count_items",
    foreignKeys = [ForeignKey(
        entity = SessionEntity::class, parentColumns = ["id"], childColumns = ["sessionId"],
        onDelete = ForeignKey.CASCADE
    )],
    indices = [Index(value = ["sessionId", "productId"], unique = true), Index("productId")]
)
data class CountItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long,
    val productId: Long,
    val barcode: String?,
    val name: String,
    val code: String,
    val price: Double,
    val quantity: Double,
    val scanCount: Int,
    val firstScanAt: Long,
    val lastScanAt: Long,
)

@Entity(
    tableName = "unknown_barcodes",
    foreignKeys = [ForeignKey(
        entity = SessionEntity::class, parentColumns = ["id"], childColumns = ["sessionId"],
        onDelete = ForeignKey.CASCADE
    )],
    indices = [Index(value = ["sessionId", "barcode"], unique = true)]
)
data class UnknownBarcodeEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long,
    val barcode: String,
    val count: Int,
    val firstAt: Long,
    val lastAt: Long,
)

object EventType {
    /** Skan (kamera / scanner / əl ilə barkod / axtarış) – miqdar +delta */
    const val SCAN = "SCAN"
    /** Tapılmayan barkod skanı */
    const val UNKNOWN = "UNKNOWN"
    /** Əl ilə düzəliş (+/-, say dəyişmə, sıfırlama, silmə) */
    const val ADJUST = "ADJUST"
}

object ScanSource {
    const val CAMERA = "CAMERA"
    const val SCANNER = "SCANNER"
    const val MANUAL = "MANUAL"
    const val SEARCH = "SEARCH"
    const val EDIT = "EDIT"
}

@Entity(
    tableName = "scan_events",
    foreignKeys = [ForeignKey(
        entity = SessionEntity::class, parentColumns = ["id"], childColumns = ["sessionId"],
        onDelete = ForeignKey.CASCADE
    )],
    indices = [Index(value = ["sessionId", "id"])]
)
data class ScanEventEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val sessionId: Long,
    val productId: Long?,
    val barcode: String?,
    val name: String,
    val code: String,
    val price: Double,
    val delta: Double,
    val type: String,
    val source: String,
    val timestamp: Long = System.currentTimeMillis(),
)

data class SessionSummary(
    @Embedded val session: SessionEntity,
    @ColumnInfo(name = "uniqueCount") val uniqueCount: Int,
    @ColumnInfo(name = "totalQty") val totalQty: Double,
    @ColumnInfo(name = "totalAmount") val totalAmount: Double,
    @ColumnInfo(name = "unknownCount") val unknownCount: Int,
    @ColumnInfo(name = "scanCount") val scanCount: Int,
)

data class SessionStats(
    val uniqueCount: Int,
    val totalQty: Double,
    val totalAmount: Double,
    val scanCount: Int,
    val unknownCount: Int,
)

/** "Bütün məhsullar" ixracı üçün sətir. */
data class ExportRow(
    val productId: Long?,
    val name: String,
    val barcode: String?,
    val code: String,
    val systemQty: Double?,
    val quantity: Double,
    val price: Double,
)

/** Qiymət etiketi çapı üçün məhsul siyahısı (sayımdan köçürülür və ya əl ilə əlavə olunur). */
@Entity(tableName = "print_items", indices = [Index(value = ["productId"], unique = true)])
data class PrintItemEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val productId: Long,
    val barcode: String?,
    val name: String,
    val code: String,
    val price: Double,
    val copies: Int,
    val addedAt: Long = System.currentTimeMillis(),
)
