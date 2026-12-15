package az.menimbudcem.app.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.Wallet

@Database(
    entities = [Wallet::class, Category::class, Transaction::class, Debt::class, DebtPayment::class],
    version = 1,
    exportSchema = true,
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun walletDao(): WalletDao
    abstract fun categoryDao(): CategoryDao
    abstract fun transactionDao(): TransactionDao
    abstract fun debtDao(): DebtDao

    companion object {
        const val NAME = "menim_budcem.db"

        fun create(context: Context): AppDatabase =
            Room.databaseBuilder(context.applicationContext, AppDatabase::class.java, NAME)
                .build()
    }
}
