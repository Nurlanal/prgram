package az.sayim.barkod.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [ProductEntity::class, SessionEntity::class, CountItemEntity::class,
        UnknownBarcodeEntity::class, ScanEventEntity::class, PrintItemEntity::class],
    version = 2,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun productDao(): ProductDao
    abstract fun sessionDao(): SessionDao
    abstract fun countDao(): CountDao
    abstract fun eventDao(): EventDao
    abstract fun printDao(): PrintDao

    companion object {
        const val NAME = "barkod_sayim.db"

        fun build(context: Context): AppDatabase =
            Room.databaseBuilder(context.applicationContext, AppDatabase::class.java, NAME)
                // WAL: hər skan dərhal diskə yazılır, proqram bağlansa/telefon söndürülsə belə itmir.
                .setJournalMode(JournalMode.WRITE_AHEAD_LOGGING)
                .addMigrations(MIGRATION_1_2)
                .build()
    }
}

/** v1 → v2: qiymət çapı cədvəli. Mövcud məhsul və sayımlar toxunulmaz qalır. */
val MIGRATION_1_2 = object : Migration(1, 2) {
    override fun migrate(db: SupportSQLiteDatabase) {
        db.execSQL(
            "CREATE TABLE IF NOT EXISTS `print_items` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, " +
                "`productId` INTEGER NOT NULL, `barcode` TEXT, `name` TEXT NOT NULL, `code` TEXT NOT NULL, " +
                "`price` REAL NOT NULL, `copies` INTEGER NOT NULL, `addedAt` INTEGER NOT NULL)"
        )
        db.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS `index_print_items_productId` ON `print_items` (`productId`)")
    }
}
