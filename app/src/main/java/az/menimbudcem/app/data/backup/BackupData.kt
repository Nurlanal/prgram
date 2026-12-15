package az.menimbudcem.app.data.backup

import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.data.model.Wallet
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json

@Serializable
data class BackupData(
    val app: String = APP_ID,
    val formatVersion: Int = FORMAT_VERSION,
    val exportedAt: Long = System.currentTimeMillis(),
    val wallets: List<Wallet>,
    val categories: List<Category>,
    val transactions: List<Transaction>,
    val debts: List<Debt>,
    val debtPayments: List<DebtPayment>,
) {
    /** Faylın düzgünlüyünü yoxlayır. Səhv yoxdursa null. */
    fun validate(): String? {
        if (app != APP_ID) return "Bu fayl Mənim Büdcəm ehtiyat nüsxəsi deyil"
        if (formatVersion > FORMAT_VERSION) return "Bu ehtiyat nüsxə tətbiqin daha yeni versiyası ilə yaradılıb"
        if (wallets.isEmpty()) return "Ehtiyat nüsxədə heç bir hesab yoxdur"
        val walletIds = wallets.map { it.id }.toSet()
        val catIds = categories.map { it.id }.toSet()
        val debtIds = debts.map { it.id }.toSet()
        if (walletIds.size != wallets.size || catIds.size != categories.size) return "Faylda təkrarlanan qeydlər var"
        if (transactions.map { it.id }.toSet().size != transactions.size) return "Faylda təkrarlanan qeydlər var"
        for (t in transactions) {
            if (t.amount <= 0) return "Faylda düzgün olmayan məbləğ var"
            if (t.walletId !in walletIds) return "Faylda naməlum hesaba istinad var"
            if (t.type == TxType.TRANSFER && (t.toWalletId == null || t.toWalletId !in walletIds)) return "Faylda düzgün olmayan köçürmə var"
            if (t.categoryId != null && t.categoryId !in catIds) return "Faylda naməlum kateqoriyaya istinad var"
        }
        for (d in debts) {
            if (d.amount <= 0 || d.walletId !in walletIds) return "Faylda düzgün olmayan borc var"
        }
        for (p in debtPayments) {
            if (p.amount <= 0 || p.debtId !in debtIds || p.walletId !in walletIds) return "Faylda düzgün olmayan borc ödənişi var"
        }
        return null
    }

    companion object {
        const val APP_ID = "MenimBudcem"
        const val FORMAT_VERSION = 1

        val json = Json {
            prettyPrint = true
            ignoreUnknownKeys = true
            encodeDefaults = true
        }

        fun encode(data: BackupData): String = json.encodeToString(serializer(), data)

        /** JSON-u oxuyur; fayl zədəlidirsə null. */
        fun decode(text: String): BackupData? = try {
            json.decodeFromString(serializer(), text)
        } catch (e: Exception) {
            null
        }
    }
}
