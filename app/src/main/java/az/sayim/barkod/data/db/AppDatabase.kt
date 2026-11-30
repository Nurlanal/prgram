package az.sayim.barkod.data.db

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase

@Database(
    entities = [ProductEntity::class, SessionEntity::class, CountItemEntity::class,
        UnknownBarcodeEntity::class, ScanEventEntity::class],
    version = 1,
    exportSchema = true,
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun productDao(): ProductDao
    abstract fun sessionDao(): SessionDao
    abstract fun countDao(): CountDao
    abstract fun eventDao(): EventDao

    companion object {
        const val NAME = "barkod_sayim.db"

        fun build(context: Context): AppDatabase =
            Room.databaseBuilder(context.applicationContext, AppDatabase::class.java, NAME)
                // WAL: hər skan dərhal diskə yazılır, proqram bağlansa/telefon söndürülsə belə itmir.
                .setJournalMode(JournalMode.WRITE_AHEAD_LOGGING)
                .build()
    }
}
