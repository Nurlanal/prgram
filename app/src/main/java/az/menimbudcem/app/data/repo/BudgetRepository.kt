package az.menimbudcem.app.data.repo

import androidx.room.withTransaction
import az.menimbudcem.app.data.backup.BackupData
import az.menimbudcem.app.data.db.AppDatabase
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.CategoryType
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.data.model.Wallet
import az.menimbudcem.app.data.model.WalletType
import az.menimbudcem.app.domain.DefaultData
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Validation
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/** İstifadəçiyə göstəriləcək səhv. */
class UserError(message: String) : Exception(message)

/**
 * Bütün yazma əməliyyatları buradan keçir. Hər dəyişiklikdən sonra Room
 * [ledger] axınını yeniləyir və balans avtomatik yenidən hesablanır.
 */
class BudgetRepository(private val db: AppDatabase) {
    private val wallets = db.walletDao()
    private val categories = db.categoryDao()
    private val txs = db.transactionDao()
    private val debts = db.debtDao()

    /** Eyni anda iki yazma (məs. düyməyə iki dəfə basmaq) dublikat yaratmasın. */
    private val writeLock = Mutex()

    val ledger: Flow<Ledger> = combine(
        wallets.observeAll(),
        categories.observeAll(),
        txs.observeAll(),
        debts.observeAll(),
        debts.observePayments(),
    ) { w, c, t, d, p -> Ledger(w, c, t, d, p) }

    suspend fun ensureDefaultCategories() = writeLock.withLock {
        if (categories.count() == 0) categories.insertAll(DefaultData.categories())
    }

    suspend fun hasWallets(): Boolean = wallets.count() > 0

    /** İlk quraşdırma: nağd pul hesabı (və istəyə görə bank kartı) yaradılır. */
    suspend fun initialSetup(cashInitial: Long, cardInitial: Long?) = writeLock.withLock {
        if (cashInitial < 0 || (cardInitial ?: 0) < 0) throw UserError("Başlanğıc balans mənfi ola bilməz")
        db.withTransaction {
            if (categories.count() == 0) categories.insertAll(DefaultData.categories())
            if (wallets.count() == 0) {
                wallets.insert(Wallet(name = "Nağd pul", type = WalletType.CASH, initialBalance = cashInitial))
                if (cardInitial != null) wallets.insert(Wallet(name = "Bank kartı", type = WalletType.CARD, initialBalance = cardInitial))
            }
        }
    }

    // ---------------- Əməliyyatlar ----------------

    /** Yeni əməliyyat (id == 0) və ya mövcudun redaktəsi. Saxlanılan id-ni qaytarır. */
    suspend fun saveTransaction(tx: Transaction): Long = writeLock.withLock {
        val clean = tx.copy(
            title = tx.title.trim(),
            note = tx.note.trim(),
            categoryId = if (tx.type == TxType.TRANSFER) null else tx.categoryId,
            toWalletId = if (tx.type == TxType.TRANSFER) tx.toWalletId else null,
        )
        Validation.transaction(clean.type, clean.amount, clean.walletId, clean.toWalletId, clean.categoryId, clean.title, clean.note)
            ?.let { throw UserError(it) }
        if (wallets.get(clean.walletId) == null) throw UserError("Hesab tapılmadı")
        clean.toWalletId?.let { if (wallets.get(it) == null) throw UserError("Hesab tapılmadı") }
        clean.categoryId?.let { id ->
            val cat = categories.get(id) ?: throw UserError("Kateqoriya tapılmadı")
            val expected = if (clean.type == TxType.INCOME) CategoryType.INCOME else CategoryType.EXPENSE
            if (cat.type != expected) throw UserError("Kateqoriya əməliyyat növünə uyğun deyil")
        }
        val dup = txs.findDuplicate(
            clean.type, clean.amount, clean.walletId, clean.toWalletId, clean.categoryId,
            clean.title, clean.note, clean.dateTime - DUPLICATE_WINDOW_MS, clean.dateTime + DUPLICATE_WINDOW_MS, clean.id,
        )
        if (dup != null) throw UserError("Bu əməliyyat artıq qeydə alınıb")

        if (clean.id == 0L) {
            txs.insert(clean.copy(createdAt = System.currentTimeMillis()))
        } else {
            val existing = txs.get(clean.id) ?: throw UserError("Əməliyyat tapılmadı")
            txs.update(clean.copy(createdAt = existing.createdAt))
            clean.id
        }
    }

    suspend fun deleteTransaction(id: Long) = writeLock.withLock { txs.deleteById(id) }

    suspend fun getTransaction(id: Long): Transaction? = txs.get(id)

    // ---------------- Hesablar (pul kisələri) ----------------

    suspend fun saveWallet(wallet: Wallet): Long = writeLock.withLock {
        val name = wallet.name.trim()
        if (name.isEmpty()) throw UserError("Hesabın adını daxil edin")
        if (name.length > Validation.MAX_TEXT) throw UserError("Ad çox uzundur")
        if (wallet.initialBalance < 0) throw UserError("Başlanğıc balans mənfi ola bilməz")
        if (wallet.initialBalance > Money.MAX_MINOR) throw UserError("Məbləğ çox böyükdür")
        val all = wallets.getAll()
        if (all.any { it.id != wallet.id && it.name.equals(name, ignoreCase = true) }) throw UserError("Bu adda hesab artıq var")
        if (wallet.id == 0L) wallets.insert(wallet.copy(name = name)) else {
            wallets.update(wallet.copy(name = name)); wallet.id
        }
    }

    suspend fun deleteWallet(id: Long) = writeLock.withLock {
        val w = wallets.get(id) ?: return@withLock
        if (wallets.usageCount(id) > 0) throw UserError("Bu hesabda əməliyyatlar var. Əvvəlcə onları silin və ya başqa hesaba keçirin.")
        if (wallets.count() <= 1) throw UserError("Ən azı bir hesab qalmalıdır")
        wallets.delete(w)
    }

    // ---------------- Kateqoriyalar ----------------

    suspend fun saveCategory(category: Category): Long = writeLock.withLock {
        val name = category.name.trim()
        if (name.isEmpty()) throw UserError("Kateqoriyanın adını daxil edin")
        if (name.length > 40) throw UserError("Ad çox uzundur")
        val existing = categories.findByName(name, category.type.name)
        if (existing != null && existing.id != category.id) throw UserError("Bu adda kateqoriya artıq var")
        if (category.id == 0L) categories.insert(category.copy(name = name, isDefault = false)) else {
            val old = categories.get(category.id) ?: throw UserError("Kateqoriya tapılmadı")
            if (old.type != category.type) throw UserError("Kateqoriyanın növünü dəyişmək olmaz")
            categories.update(category.copy(name = name, isDefault = old.isDefault)); category.id
        }
    }

    /** Kateqoriya silinəndə onun əməliyyatları "Digər" kateqoriyasına keçirilir. */
    suspend fun deleteCategory(id: Long) = writeLock.withLock {
        val cat = categories.get(id) ?: return@withLock
        val otherName = DefaultData.otherNameFor(cat.type)
        if (cat.name == otherName && cat.isDefault) throw UserError("\"$otherName\" kateqoriyası silinə bilməz")
        db.withTransaction {
            val other = categories.findByName(otherName, cat.type.name)
                ?: Category(name = otherName, type = cat.type, iconKey = "more", color = 0xFF64748B, isDefault = true)
                    .let { it.copy(id = categories.insert(it)) }
            txs.reassignCategory(cat.id, other.id)
            categories.delete(cat)
        }
    }

    // ---------------- Borclar ----------------

    suspend fun saveDebt(debt: Debt): Long = writeLock.withLock {
        val name = debt.personName.trim()
        if (name.isEmpty()) throw UserError("Şəxsin adını daxil edin")
        if (name.length > Validation.MAX_TEXT) throw UserError("Ad çox uzundur")
        if (debt.amount <= 0) throw UserError("Məbləğ sıfırdan böyük olmalıdır")
        if (debt.amount > Money.MAX_MINOR) throw UserError("Məbləğ çox böyükdür")
        if (debt.note.length > Validation.MAX_NOTE) throw UserError("Qeyd çox uzundur")
        if (wallets.get(debt.walletId) == null) throw UserError("Hesab seçin")
        if (debt.dueDate != null && debt.dueDate < debt.date - DAY_MS) throw UserError("Ödəniş tarixi borc tarixindən əvvəl ola bilməz")
        val clean = debt.copy(personName = name, note = debt.note.trim())
        if (clean.id == 0L) debts.insert(clean.copy(createdAt = System.currentTimeMillis())) else {
            val old = debts.get(clean.id) ?: throw UserError("Borc tapılmadı")
            val paid = debts.paymentsFor(clean.id).sumOf { it.amount }
            if (clean.amount < paid) throw UserError("Məbləğ artıq ödənilmiş hissədən (${Money.format(paid)}) az ola bilməz")
            if (old.direction != clean.direction && paid > 0) throw UserError("Ödənişi olan borcun növünü dəyişmək olmaz")
            debts.update(clean.copy(createdAt = old.createdAt)); clean.id
        }
    }

    /** Borc silinəndə onun ödənişləri də silinir (CASCADE). */
    suspend fun deleteDebt(id: Long) = writeLock.withLock { debts.deleteById(id) }

    suspend fun addDebtPayment(payment: DebtPayment): Long = writeLock.withLock {
        val debt = debts.get(payment.debtId) ?: throw UserError("Borc tapılmadı")
        if (wallets.get(payment.walletId) == null) throw UserError("Hesab seçin")
        val remaining = debt.amount - debts.paymentsFor(debt.id).sumOf { it.amount }
        Validation.debtPayment(payment.amount, remaining)?.let { throw UserError(it) }
        debts.insertPayment(payment.copy(id = 0, note = payment.note.trim(), createdAt = System.currentTimeMillis()))
    }

    suspend fun deleteDebtPayment(id: Long) = writeLock.withLock { debts.deletePaymentById(id) }

    // ---------------- Ehtiyat nüsxə ----------------

    suspend fun snapshot(): BackupData = BackupData(
        wallets = wallets.getAll(),
        categories = categories.getAll(),
        transactions = txs.getAll().sortedBy { it.id },
        debts = debts.getAll(),
        debtPayments = debts.getAllPayments(),
    )

    /** Bütün mövcud məlumatları backup-dakı məlumatlarla əvəz edir (bir tranzaksiyada). */
    suspend fun restore(data: BackupData) = writeLock.withLock {
        data.validate()?.let { throw UserError(it) }
        db.withTransaction {
            debts.deleteAllPayments()
            debts.deleteAll()
            txs.deleteAll()
            categories.deleteAll()
            wallets.deleteAll()
            wallets.insertAll(data.wallets)
            categories.insertAll(data.categories)
            txs.insertAll(data.transactions)
            debts.insertAll(data.debts)
            debts.insertAllPayments(data.debtPayments)
        }
    }

    /** Bütün məlumatları silir (təsdiqdən sonra çağırılır). */
    suspend fun wipeAll() = writeLock.withLock {
        db.withTransaction {
            debts.deleteAllPayments()
            debts.deleteAll()
            txs.deleteAll()
            categories.deleteAll()
            wallets.deleteAll()
            categories.insertAll(DefaultData.categories())
        }
    }

    companion object {
        const val DUPLICATE_WINDOW_MS = 60_000L
        private const val DAY_MS = 86_400_000L
    }
}
