package az.sayim.barkod

import android.database.sqlite.SQLiteDatabase
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.MIGRATION_1_2
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.db.ScanSource
import az.sayim.barkod.data.repo.CountRepository
import az.sayim.barkod.data.repo.PrintRepository
import az.sayim.barkod.data.repo.ProductRepository
import kotlinx.coroutines.runBlocking
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File

@RunWith(RobolectricTestRunner::class)
class PrintTest {
    private val ctx get() = ApplicationProvider.getApplicationContext<android.app.Application>()

    @Test fun moveFromCountToPrint() = runBlocking {
        val db = Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).allowMainThreadQueries().build()
        val products = ProductRepository(db); val counts = CountRepository(db, products); val print = PrintRepository(db)
        products.save(ProductEntity(barcode = "4760046500341", name = "Su", price = 0.9))
        products.save(ProductEntity(barcode = "6260374101657", name = "Çay", price = 2.5))
        val sid = counts.createSession("S")
        repeat(3) { counts.registerScan(sid, "4760046500341", ScanSource.SCANNER) }
        counts.registerScan(sid, "6260374101657", ScanSource.SCANNER)

        assertEquals(2, print.moveFromCount(sid, copiesByQuantity = true, removeFromCount = true))
        val items = print.all()
        assertEquals(listOf("Çay", "Su"), items.map { it.name }) // sonuncu skan yuxarıda
        assertEquals(3, items.first { it.name == "Su" }.copies)
        assertTrue(counts.itemsNow(sid).isEmpty())

        // təkrar köçürmə nüsxəni artırır, dublikat yaratmır
        counts.registerScan(sid, "4760046500341", ScanSource.SCANNER)
        print.moveFromCount(sid, copiesByQuantity = false, removeFromCount = false)
        assertEquals(2, print.all().size)
        assertEquals(4, print.all().first { it.name == "Su" }.copies)
        assertEquals(1, counts.itemsNow(sid).size)

        // qiyməti dəyiş + bazada yenilə
        print.setPrice(print.all().first { it.name == "Su" }, 1.1, updateProduct = true)
        assertEquals(1.1, products.findByBarcode("4760046500341")!!.price, 1e-9)
        db.close()
    }

    /** Köhnə (v1) bazası olan istifadəçi yenilədikdə məlumat itməməlidir. */
    @Test fun migrationFromV1KeepsData() {
        val name = "mig_test.db"
        ctx.deleteDatabase(name)
        val path = ctx.getDatabasePath(name).apply { parentFile?.mkdirs() }
        val schemaFile = listOf(File("schemas/az.sayim.barkod.data.db.AppDatabase/1.json"), File("app/schemas/az.sayim.barkod.data.db.AppDatabase/1.json")).first { it.exists() }
        val schema = JSONObject(schemaFile.readText()).getJSONObject("database")
        SQLiteDatabase.openOrCreateDatabase(path, null).use { d ->
            val ents = schema.getJSONArray("entities")
            for (i in 0 until ents.length()) {
                val e = ents.getJSONObject(i); val t = e.getString("tableName")
                d.execSQL(e.getString("createSql").replace("\${TABLE_NAME}", t))
                val idx = e.optJSONArray("indices") ?: continue
                for (k in 0 until idx.length()) d.execSQL(idx.getJSONObject(k).getString("createSql").replace("\${TABLE_NAME}", t))
            }
            val setup = schema.getJSONArray("setupQueries")
            for (i in 0 until setup.length()) d.execSQL(setup.getString(i))
            d.execSQL("INSERT INTO products(barcode,name,code,price,createdAt,updatedAt) VALUES('0012345678905','Köhnə məhsul','K1',1.5,0,0)")
            d.version = 1
        }
        val db = Room.databaseBuilder(ctx, AppDatabase::class.java, name).addMigrations(MIGRATION_1_2).allowMainThreadQueries().build()
        runBlocking {
            assertEquals("Köhnə məhsul", ProductRepository(db).findByBarcode("0012345678905")!!.name)
            val pr = PrintRepository(db)
            pr.addProduct(ProductRepository(db).findByBarcode("0012345678905")!!)
            assertEquals(1, pr.all().size)
        }
        db.close()
    }
}
