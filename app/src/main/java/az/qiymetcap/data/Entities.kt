package az.qiymetcap.data

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import az.qiymetcap.util.TextNorm

@Entity(
    tableName = "products",
    indices = [Index(value = ["barcode"], unique = true), Index(value = ["search"])]
)
data class Product(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val barcode: String,
    val name: String,
    val price: Double,
    val code: String = "",
    val category: String = "",
    /** Axtarış üçün normallaşdırılmış mətn (ad + barkod + kod + kateqoriya). */
    val search: String = "",
    val updatedAt: Long = System.currentTimeMillis(),
) {
    fun withSearch(): Product = copy(search = TextNorm.fold(listOf(name, barcode, code, category).joinToString(" ")))
}

@Entity(tableName = "scan_history", indices = [Index(value = ["scannedAt"])])
data class ScanRecord(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val barcode: String,
    val name: String?,
    val price: Double?,
    val found: Boolean,
    val scannedAt: Long = System.currentTimeMillis(),
)
