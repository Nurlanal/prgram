package az.menimbudcem.app

import android.content.Context
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import az.menimbudcem.app.data.db.AppDatabase
import az.menimbudcem.app.data.model.*
import az.menimbudcem.app.data.repo.BudgetRepository
import az.menimbudcem.app.data.repo.UserError
import az.menimbudcem.app.domain.BalanceCalculator
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.*
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config

/** Room verilənlər bazası ilə real inteqrasiya testləri (cihazsız, Robolectric). */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34])
class RepositoryTest {
    private lateinit var db: AppDatabase
    private lateinit var repo: BudgetRepository

    @Before fun setUp() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        db = Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).allowMainThreadQueries().build()
        repo = BudgetRepository(db)
    }

    @After fun tearDown() = db.close()

    private suspend fun ledger() = repo.ledger.first()
    private suspend fun cat(name: String) = ledger().categories.first { it.name == name }
    private suspend fun wallet(name: String) = ledger().wallets.first { it.name == name }

    private fun assertUserError(block: suspend () -> Unit): String = runBlocking {
        try { block(); fail("UserError gözlənilirdi"); "" } catch (e: UserError) { e.message!! }
    }

    @Test fun `initial setup creates wallets and default categories without demo transactions`() = runBlocking<Unit> {
        repo.initialSetup(cashInitial = 15_000, cardInitial = 20_000)
        val l = ledger()
        assertEquals(2, l.wallets.size)
        assertEquals(16, l.categories.size)
        assertTrue(l.transactions.isEmpty())
        assertTrue(l.debts.isEmpty())
        assertEquals(35_000, BalanceCalculator.totalBalance(l))
        // təkrar çağırış dublikat yaratmır
        repo.initialSetup(1, 1)
        assertEquals(2, ledger().wallets.size)
    }

    @Test fun `add edit delete transaction updates balance automatically`() = runBlocking<Unit> {
        repo.initialSetup(10_000, null)
        val cash = wallet("Nağd pul").id
        val id = repo.saveTransaction(Transaction(type = TxType.EXPENSE, amount = 2_500, categoryId = cat("Market").id, walletId = cash, dateTime = at(2026, 12, 15)))
        assertEquals(7_500, BalanceCalculator.totalBalance(ledger()))

        val tx = repo.getTransaction(id)!!
        repo.saveTransaction(tx.copy(amount = 1_000))
        assertEquals(9_000, BalanceCalculator.totalBalance(ledger()))
        assertEquals(1, ledger().transactions.size)

        repo.saveTransaction(Transaction(type = TxType.INCOME, amount = 80_000, title = "Maaş", categoryId = cat("Maaş").id, walletId = cash, dateTime = at(2026, 12, 1)))
        assertEquals(89_000, BalanceCalculator.totalBalance(ledger()))

        repo.deleteTransaction(id)
        assertEquals(90_000, BalanceCalculator.totalBalance(ledger()))
    }

    @Test fun `duplicate transaction is not recorded twice`() = runBlocking<Unit> {
        repo.initialSetup(0, null)
        val tx = Transaction(type = TxType.EXPENSE, amount = 500, categoryId = cat("Yemək").id, walletId = wallet("Nağd pul").id, dateTime = at(2026, 12, 15, 13))
        repo.saveTransaction(tx)
        val msg = assertUserError { repo.saveTransaction(tx) }
        assertEquals("Bu əməliyyat artıq qeydə alınıb", msg)
        assertEquals(1, ledger().transactions.size)
        // fərqli məbləğ isə qəbul olunur
        repo.saveTransaction(tx.copy(amount = 600))
        assertEquals(2, ledger().transactions.size)
    }

    @Test fun `zero negative and invalid transactions are rejected`() = runBlocking<Unit> {
        repo.initialSetup(0, null)
        val cash = wallet("Nağd pul").id
        val base = Transaction(type = TxType.EXPENSE, amount = 100, categoryId = cat("Market").id, walletId = cash, dateTime = at(2026, 12, 15))
        assertUserError { repo.saveTransaction(base.copy(amount = 0)) }
        assertUserError { repo.saveTransaction(base.copy(amount = -100)) }
        assertUserError { repo.saveTransaction(base.copy(categoryId = null)) }
        assertUserError { repo.saveTransaction(base.copy(categoryId = cat("Maaş").id)) } // gəlir kateqoriyası xərcdə
        assertUserError { repo.saveTransaction(base.copy(walletId = 999)) }
        assertTrue(ledger().transactions.isEmpty())
    }

    @Test fun `transfer between wallets keeps total balance`() = runBlocking<Unit> {
        repo.initialSetup(10_000, 50_000)
        val cash = wallet("Nağd pul").id; val card = wallet("Bank kartı").id
        repo.saveTransaction(Transaction(type = TxType.TRANSFER, amount = 20_000, walletId = card, toWalletId = cash, dateTime = at(2026, 12, 15)))
        val l = ledger()
        assertEquals(60_000, BalanceCalculator.totalBalance(l))
        assertEquals(30_000, BalanceCalculator.walletBalance(l, cash))
        assertEquals(30_000, BalanceCalculator.walletBalance(l, card))
        assertUserError { repo.saveTransaction(Transaction(type = TxType.TRANSFER, amount = 1, walletId = cash, toWalletId = cash, dateTime = at(2026, 12, 15))) }
    }

    @Test fun `debt with partial payments`() = runBlocking<Unit> {
        repo.initialSetup(50_000, null)
        val cash = wallet("Nağd pul").id
        val debtId = repo.saveDebt(Debt(personName = "Rəşad", direction = DebtDirection.LENT, amount = 20_000, walletId = cash, date = at(2026, 12, 1)))
        assertEquals(30_000, BalanceCalculator.totalBalance(ledger()))
        repo.addDebtPayment(DebtPayment(debtId = debtId, amount = 5_000, walletId = cash, date = at(2026, 12, 5)))
        repo.addDebtPayment(DebtPayment(debtId = debtId, amount = 5_000, walletId = cash, date = at(2026, 12, 6)))
        var l = ledger()
        assertEquals(40_000, BalanceCalculator.totalBalance(l))
        assertEquals(10_000, BalanceCalculator.remaining(l, l.debts.single()))
        assertUserError { repo.addDebtPayment(DebtPayment(debtId = debtId, amount = 10_001, walletId = cash, date = at(2026, 12, 7))) }
        // ödənilmiş hissədən az məbləğə dəyişmək olmaz
        assertUserError { repo.saveDebt(l.debts.single().copy(amount = 9_000)) }
        repo.addDebtPayment(DebtPayment(debtId = debtId, amount = 10_000, walletId = cash, date = at(2026, 12, 8)))
        l = ledger()
        assertTrue(BalanceCalculator.isClosed(l, l.debts.single()))
        assertEquals(50_000, BalanceCalculator.totalBalance(l))
        assertTrue(l.transactions.isEmpty()) // borc gəlir/xərc kimi yazılmır
        // borc silinəndə ödənişləri də silinir
        repo.deleteDebt(debtId)
        l = ledger()
        assertTrue(l.payments.isEmpty())
        assertEquals(50_000, BalanceCalculator.totalBalance(l))
    }

    @Test fun `custom category and deleting it moves transactions to Diger`() = runBlocking<Unit> {
        repo.initialSetup(0, null)
        val id = repo.saveCategory(Category(name = "İdman zalı", type = CategoryType.EXPENSE, iconKey = "sport", color = 0xFF000000))
        assertUserError { repo.saveCategory(Category(name = "İdman zalı", type = CategoryType.EXPENSE, iconKey = "sport", color = 0)) }
        val txId = repo.saveTransaction(Transaction(type = TxType.EXPENSE, amount = 3_000, categoryId = id, walletId = wallet("Nağd pul").id, dateTime = at(2026, 12, 15)))
        repo.deleteCategory(id)
        assertEquals(cat("Digər").id, repo.getTransaction(txId)!!.categoryId)
        assertUserError { repo.deleteCategory(cat("Digər").id) }
    }

    @Test fun `wallet with transactions cannot be deleted`() = runBlocking<Unit> {
        repo.initialSetup(0, 0)
        val cash = wallet("Nağd pul").id
        repo.saveTransaction(Transaction(type = TxType.EXPENSE, amount = 100, categoryId = cat("Market").id, walletId = cash, dateTime = at(2026, 12, 15)))
        assertUserError { repo.deleteWallet(cash) }
        repo.deleteWallet(wallet("Bank kartı").id)
        assertEquals(1, ledger().wallets.size)
        assertUserError { repo.deleteWallet(cash) }
    }

    @Test fun `backup snapshot restores identical data`() = runBlocking<Unit> {
        repo.initialSetup(10_000, 5_000)
        val cash = wallet("Nağd pul").id
        repo.saveTransaction(Transaction(type = TxType.INCOME, amount = 80_000, categoryId = cat("Maaş").id, walletId = cash, dateTime = at(2026, 12, 1)))
        val d = repo.saveDebt(Debt(personName = "A", direction = DebtDirection.BORROWED, amount = 7_000, walletId = cash, date = at(2026, 12, 2)))
        repo.addDebtPayment(DebtPayment(debtId = d, amount = 2_000, walletId = cash, date = at(2026, 12, 3)))
        val snap = az.menimbudcem.app.data.backup.BackupData.decode(az.menimbudcem.app.data.backup.BackupData.encode(repo.snapshot()))!!
        val balanceBefore = BalanceCalculator.totalBalance(ledger())

        repo.wipeAll()
        assertTrue(ledger().wallets.isEmpty())
        assertTrue(ledger().transactions.isEmpty())

        repo.restore(snap)
        val l = ledger()
        assertEquals(balanceBefore, BalanceCalculator.totalBalance(l))
        assertEquals(1, l.transactions.size)
        assertEquals(1, l.payments.size)
        assertEquals(2, l.wallets.size)
    }

    @Test fun `data persists after database is closed and reopened`() = runBlocking<Unit> {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        val file = "persist_test.db"
        ctx.deleteDatabase(file)
        var fileDb = Room.databaseBuilder(ctx, AppDatabase::class.java, file).allowMainThreadQueries().build()
        var r = BudgetRepository(fileDb)
        r.initialSetup(12_345, null)
        val w = r.ledger.first().wallets.first().id
        val c = r.ledger.first().categories.first { it.name == "Market" }.id
        r.saveTransaction(Transaction(type = TxType.EXPENSE, amount = 345, categoryId = c, walletId = w, dateTime = at(2026, 12, 15)))
        fileDb.close()

        fileDb = Room.databaseBuilder(ctx, AppDatabase::class.java, file).allowMainThreadQueries().build()
        r = BudgetRepository(fileDb)
        val l = r.ledger.first()
        assertEquals(1, l.transactions.size)
        assertEquals(12_000, BalanceCalculator.totalBalance(l))
        fileDb.close()
        ctx.deleteDatabase(file)
    }
}
