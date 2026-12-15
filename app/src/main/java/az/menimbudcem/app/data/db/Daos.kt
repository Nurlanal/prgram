package az.menimbudcem.app.data.db

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.Query
import androidx.room.Update
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.data.model.Wallet
import kotlinx.coroutines.flow.Flow

@Dao
interface WalletDao {
    @Query("SELECT * FROM wallets ORDER BY id")
    fun observeAll(): Flow<List<Wallet>>

    @Query("SELECT * FROM wallets ORDER BY id")
    suspend fun getAll(): List<Wallet>

    @Query("SELECT * FROM wallets WHERE id = :id")
    suspend fun get(id: Long): Wallet?

    @Query("SELECT COUNT(*) FROM wallets")
    suspend fun count(): Int

    @Insert suspend fun insert(wallet: Wallet): Long
    @Insert suspend fun insertAll(items: List<Wallet>)
    @Update suspend fun update(wallet: Wallet)
    @Delete suspend fun delete(wallet: Wallet)

    @Query("DELETE FROM wallets") suspend fun deleteAll()

    @Query(
        """SELECT (SELECT COUNT(*) FROM transactions WHERE walletId = :id OR toWalletId = :id)
         + (SELECT COUNT(*) FROM debts WHERE walletId = :id)
         + (SELECT COUNT(*) FROM debt_payments WHERE walletId = :id)"""
    )
    suspend fun usageCount(id: Long): Int
}

@Dao
interface CategoryDao {
    @Query("SELECT * FROM categories ORDER BY type, isDefault DESC, id")
    fun observeAll(): Flow<List<Category>>

    @Query("SELECT * FROM categories ORDER BY id")
    suspend fun getAll(): List<Category>

    @Query("SELECT * FROM categories WHERE id = :id")
    suspend fun get(id: Long): Category?

    @Query("SELECT * FROM categories WHERE name = :name AND type = :type LIMIT 1")
    suspend fun findByName(name: String, type: String): Category?

    @Query("SELECT COUNT(*) FROM categories")
    suspend fun count(): Int

    @Insert suspend fun insert(category: Category): Long
    @Insert suspend fun insertAll(items: List<Category>)
    @Update suspend fun update(category: Category)
    @Delete suspend fun delete(category: Category)

    @Query("DELETE FROM categories") suspend fun deleteAll()
}

@Dao
interface TransactionDao {
    @Query("SELECT * FROM transactions ORDER BY dateTime DESC, id DESC")
    fun observeAll(): Flow<List<Transaction>>

    @Query("SELECT * FROM transactions ORDER BY dateTime DESC, id DESC")
    suspend fun getAll(): List<Transaction>

    @Query("SELECT * FROM transactions WHERE id = :id")
    suspend fun get(id: Long): Transaction?

    @Query(
        """SELECT * FROM transactions
           WHERE type = :type AND amount = :amount AND walletId = :walletId
             AND IFNULL(toWalletId, -1) = IFNULL(:toWalletId, -1)
             AND IFNULL(categoryId, -1) = IFNULL(:categoryId, -1)
             AND title = :title AND note = :note
             AND dateTime BETWEEN :from AND :to
             AND id != :excludeId
           LIMIT 1"""
    )
    suspend fun findDuplicate(
        type: TxType, amount: Long, walletId: Long, toWalletId: Long?, categoryId: Long?,
        title: String, note: String, from: Long, to: Long, excludeId: Long,
    ): Transaction?

    @Query("UPDATE transactions SET categoryId = :toId WHERE categoryId = :fromId")
    suspend fun reassignCategory(fromId: Long, toId: Long)

    @Insert suspend fun insert(tx: Transaction): Long
    @Insert suspend fun insertAll(items: List<Transaction>)
    @Update suspend fun update(tx: Transaction)
    @Query("DELETE FROM transactions WHERE id = :id") suspend fun deleteById(id: Long)
    @Query("DELETE FROM transactions") suspend fun deleteAll()
}

@Dao
interface DebtDao {
    @Query("SELECT * FROM debts ORDER BY date DESC, id DESC")
    fun observeAll(): Flow<List<Debt>>

    @Query("SELECT * FROM debts ORDER BY id")
    suspend fun getAll(): List<Debt>

    @Query("SELECT * FROM debts WHERE id = :id")
    suspend fun get(id: Long): Debt?

    @Query("SELECT * FROM debt_payments ORDER BY date DESC, id DESC")
    fun observePayments(): Flow<List<DebtPayment>>

    @Query("SELECT * FROM debt_payments ORDER BY id")
    suspend fun getAllPayments(): List<DebtPayment>

    @Query("SELECT * FROM debt_payments WHERE debtId = :debtId")
    suspend fun paymentsFor(debtId: Long): List<DebtPayment>

    @Query("SELECT * FROM debt_payments WHERE id = :id")
    suspend fun getPayment(id: Long): DebtPayment?

    @Insert suspend fun insert(debt: Debt): Long
    @Insert suspend fun insertAll(items: List<Debt>)
    @Update suspend fun update(debt: Debt)
    @Query("DELETE FROM debts WHERE id = :id") suspend fun deleteById(id: Long)
    @Query("DELETE FROM debts") suspend fun deleteAll()

    @Insert suspend fun insertPayment(payment: DebtPayment): Long
    @Insert suspend fun insertAllPayments(items: List<DebtPayment>)
    @Query("DELETE FROM debt_payments WHERE id = :id") suspend fun deletePaymentById(id: Long)
    @Query("DELETE FROM debt_payments") suspend fun deleteAllPayments()
}
