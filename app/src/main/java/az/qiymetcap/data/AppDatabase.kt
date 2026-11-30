package az.qiymetcap.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(entities = [Product::class, ScanRecord::class, QueueEntry::class], version = 2, exportSchema = false)
abstract class AppDatabase : RoomDatabase() {
    abstract fun productDao(): ProductDao
    abstract fun scanDao(): ScanDao
    abstract fun queueDao(): QueueDao

    companion object {
        /** v1 → v2: çap siyahısı cədvəli (mövcud məhsullar saxlanılır). */
        val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(
                    "CREATE TABLE IF NOT EXISTS `print_queue` (`barcode` TEXT NOT NULL, `copies` INTEGER NOT NULL, " +
                        "`addedAt` INTEGER NOT NULL, PRIMARY KEY(`barcode`))"
                )
            }
        }

        fun create(context: Context): AppDatabase =
            Room.databaseBuilder(context, AppDatabase::class.java, "qiymetcap.db")
                .addMigrations(MIGRATION_1_2)
                .build()
    }
}
