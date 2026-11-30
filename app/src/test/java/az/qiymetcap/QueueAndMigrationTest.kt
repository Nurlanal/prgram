package az.qiymetcap

import android.database.sqlite.SQLiteDatabase
import androidx.test.core.app.ApplicationProvider
import az.qiymetcap.data.AppDatabase
import az.qiymetcap.data.AppSettings
import az.qiymetcap.data.Product
import az.qiymetcap.data.ProductRepository
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class QueueAndMigrationTest {
    private val ctx = ApplicationProvider.getApplicationContext<android.app.Application>()

    /** Köhnə (v1) bazası olan telefonda yeniləmədən sonra məhsullar itməməlidir. */
    @Test fun migrationKeepsProducts() = runBlocking {
        ctx.appContainer().database.close()
        val name = "qiymetcap.db"
        ctx.deleteDatabase(name)
        val f = ctx.getDatabasePath(name).apply { parentFile?.mkdirs() }
        SQLiteDatabase.openOrCreateDatabase(f, null).use { db ->
            db.execSQL("CREATE TABLE IF NOT EXISTS `products` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `barcode` TEXT NOT NULL, `name` TEXT NOT NULL, `price` REAL NOT NULL, `code` TEXT NOT NULL, `category` TEXT NOT NULL, `search` TEXT NOT NULL, `updatedAt` INTEGER NOT NULL)")
            db.execSQL("CREATE TABLE IF NOT EXISTS `scan_history` (`id` INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL, `barcode` TEXT NOT NULL, `name` TEXT, `price` REAL, `found` INTEGER NOT NULL, `scannedAt` INTEGER NOT NULL)")
            db.execSQL("CREATE UNIQUE INDEX IF NOT EXISTS `index_products_barcode` ON `products` (`barcode`)")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_products_search` ON `products` (`search`)")
            db.execSQL("CREATE INDEX IF NOT EXISTS `index_scan_history_scannedAt` ON `scan_history` (`scannedAt`)")
            db.execSQL("CREATE TABLE IF NOT EXISTS room_master_table (id INTEGER PRIMARY KEY,identity_hash TEXT)")
            db.execSQL("INSERT OR REPLACE INTO room_master_table (id,identity_hash) VALUES(42, 'v1')")
            db.execSQL("INSERT INTO products(barcode,name,price,code,category,search,updatedAt) VALUES('4602606017596','Köhnə məhsul',0.9,'','','kohne',1)")
            db.version = 1
        }
        val db = AppDatabase.create(ctx)
        val repo = ProductRepository(db)
        assertEquals("Köhnə məhsul", repo.lookup("4602606017596")!!.name)
        repo.addToQueue("4602606017596")
        assertEquals(1, repo.queueLabelCount.first())
        db.close()
    }

    @Test fun queueLogic() = runBlocking {
        val db = androidx.room.Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).allowMainThreadQueries().build()
        val repo = ProductRepository(db)
        repo.save(Product(barcode = "4602606017596", name = "A", price = 0.9))
        repo.save(Product(barcode = "4833019480725", name = "B", price = 0.7))
        assertEquals(1, repo.addToQueue("4602606017596"))
        repo.addToQueue("4833019480725")
        assertEquals(2, repo.addToQueue("4602606017596"))
        assertEquals(3, repo.queueLabelCount.first())
        var items = repo.queueItems.first()
        assertEquals(listOf("4602606017596", "4833019480725"), items.map { it.product.barcode })
        repo.setQueueCopies("4833019480725", 0)
        items = repo.queueItems.first()
        assertEquals(1, items.size)
        // Qiymət dəyişsə siyahıda yeni qiymət görünür
        repo.save(repo.lookup("4602606017596")!!.copy(price = 1.1))
        assertEquals(1.1, repo.queueItems.first()[0].product.price, 0.0)
        assertEquals(2, repo.queueNow()[0].copies)
        repo.clearQueue()
        assertEquals(0, repo.queueLabelCount.first())
        db.close()
    }
}
