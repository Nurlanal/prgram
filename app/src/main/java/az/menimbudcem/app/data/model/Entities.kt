package az.menimbudcem.app.data.model

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import kotlinx.serialization.Serializable

/**
 * Bütün məbləğlər qəpiklə (1 AZN = 100 qəpik) [Long] kimi saxlanılır ki,
 * vergüllü ədədlərdə yuvarlaqlaşdırma xətası olmasın.
 */

@Serializable
enum class TxType { INCOME, EXPENSE, TRANSFER }

@Serializable
enum class CategoryType { INCOME, EXPENSE }

@Serializable
enum class WalletType { CASH, CARD, OTHER }

@Serializable
enum class DebtDirection {
    /** Mən kiməsə borc vermişəm (mənə qaytarılmalıdır). */
    LENT,

    /** Mən kimdənsə borc almışam (mən qaytarmalıyam). */
    BORROWED
}

@Serializable
@Entity(tableName = "wallets")
data class Wallet(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val type: WalletType,
    /** Başlanğıc balans, qəpiklə. */
    val initialBalance: Long = 0,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "categories",
    indices = [Index(value = ["name", "type"], unique = true)]
)
data class Category(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val type: CategoryType,
    val iconKey: String,
    val color: Long,
    val isDefault: Boolean = false,
)

@Serializable
@Entity(
    tableName = "transactions",
    foreignKeys = [
        ForeignKey(entity = Wallet::class, parentColumns = ["id"], childColumns = ["walletId"], onDelete = ForeignKey.RESTRICT),
        ForeignKey(entity = Wallet::class, parentColumns = ["id"], childColumns = ["toWalletId"], onDelete = ForeignKey.RESTRICT),
        ForeignKey(entity = Category::class, parentColumns = ["id"], childColumns = ["categoryId"], onDelete = ForeignKey.RESTRICT),
    ],
    indices = [Index("walletId"), Index("toWalletId"), Index("categoryId"), Index("dateTime")]
)
data class Transaction(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val type: TxType,
    /** Məbləğ qəpiklə, həmişə müsbət. */
    val amount: Long,
    /** Gəlirin adı və ya xərcin harada edildiyi. */
    val title: String = "",
    val categoryId: Long? = null,
    val walletId: Long,
    /** Yalnız köçürmə üçün: pulun köçürüldüyü hesab. */
    val toWalletId: Long? = null,
    /** Əməliyyatın tarixi və saatı (epoch millis). */
    val dateTime: Long,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "debts",
    foreignKeys = [
        ForeignKey(entity = Wallet::class, parentColumns = ["id"], childColumns = ["walletId"], onDelete = ForeignKey.RESTRICT),
    ],
    indices = [Index("walletId")]
)
data class Debt(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val personName: String,
    val direction: DebtDirection,
    /** Borcun ilkin məbləği, qəpiklə. */
    val amount: Long,
    val walletId: Long,
    /** Borcun verildiyi/alındığı tarix. */
    val date: Long,
    /** Planlaşdırılan ödəniş (qaytarılma) tarixi. */
    val dueDate: Long? = null,
    val note: String = "",
    /**
     * true olduqda borcun verilməsi/alınması hesab balansını dəyişir.
     * Köhnə (tətbiqdən əvvəlki) borcları qeyd edərkən false seçilə bilər.
     */
    val affectsBalance: Boolean = true,
    val createdAt: Long = System.currentTimeMillis(),
)

@Serializable
@Entity(
    tableName = "debt_payments",
    foreignKeys = [
        ForeignKey(entity = Debt::class, parentColumns = ["id"], childColumns = ["debtId"], onDelete = ForeignKey.CASCADE),
        ForeignKey(entity = Wallet::class, parentColumns = ["id"], childColumns = ["walletId"], onDelete = ForeignKey.RESTRICT),
    ],
    indices = [Index("debtId"), Index("walletId")]
)
data class DebtPayment(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val debtId: Long,
    val amount: Long,
    val walletId: Long,
    val date: Long,
    val note: String = "",
    val createdAt: Long = System.currentTimeMillis(),
)
