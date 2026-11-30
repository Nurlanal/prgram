package az.sayim.barkod

import android.net.Uri
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.db.ScanSource
import az.sayim.barkod.data.repo.CountRepository
import az.sayim.barkod.data.repo.ProductRepository
import az.sayim.barkod.data.repo.ScanResult
import az.sayim.barkod.excel.Cell
import az.sayim.barkod.excel.SpreadsheetReader
import az.sayim.barkod.excel.XlsxWriter
import az.sayim.barkod.excel.XlsxWriter.V
import az.sayim.barkod.export.ExportFormat
import az.sayim.barkod.export.ExportScope
import az.sayim.barkod.export.ExportService
import az.sayim.barkod.importer.Field
import az.sayim.barkod.importer.ImportMode
import az.sayim.barkod.importer.ImportService
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File

@RunWith(RobolectricTestRunner::class)
class CountLogicTest {
    private lateinit var db: AppDatabase
    private lateinit var products: ProductRepository
    private lateinit var counts: CountRepository
    private val ctx get() = ApplicationProvider.getApplicationContext<android.app.Application>()

    @Before fun setUp() {
        db = Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).allowMainThreadQueries().build()
        products = ProductRepository(db)
        counts = CountRepository(db, products)
    }

    @After fun tearDown() = db.close()

    @Test fun scanCountUndo() = runBlocking {
        products.save(ProductEntity(barcode = "4761234567890", name = "Coca-Cola 500ml", code = "CC500", price = 1.2))
        products.save(ProductEntity(barcode = "0012345678905", name = "UPC məhsul", price = 2.0))
        val sid = counts.createSession("Test")
        repeat(50) { counts.registerScan(sid, "4761234567890\n", ScanSource.SCANNER) }
        val it1 = counts.itemsNow(sid).single()
        assertEquals(50.0, it1.quantity, 0.0)
        assertEquals(50, it1.scanCount)

        // UPC-A (12 rəqəm) → EAN-13 "0..." ilə tapılır
        val r = counts.registerScan(sid, "012345678905", ScanSource.CAMERA)
        assertTrue(r is ScanResult.Found)

        val nf = counts.registerScan(sid, "999", ScanSource.CAMERA)
        assertTrue(nf is ScanResult.NotFound)
        assertEquals(1, counts.unknownNow(sid).size)
        counts.undoLast(sid)
        assertEquals(0, counts.unknownNow(sid).size)

        counts.undoLast(sid) // UPC skanı geri
        assertEquals(1, counts.itemsNow(sid).size)
        counts.undoLast(sid)
        assertEquals(49.0, counts.itemsNow(sid).single().quantity, 0.0)

        // əl ilə say + geri al
        counts.setQuantity(counts.itemsNow(sid).single(), 100.0)
        assertEquals(100.0, counts.itemsNow(sid).single().quantity, 0.0)
        counts.undoLast(sid)
        assertEquals(49.0, counts.itemsNow(sid).single().quantity, 0.0)

        // silmə + geri al bərpa edir
        counts.removeItem(counts.itemsNow(sid).single())
        assertTrue(counts.itemsNow(sid).isEmpty())
        counts.undoLast(sid)
        assertEquals(49.0, counts.itemsNow(sid).single().quantity, 0.0)
    }

    @Test fun unknownToProductTransfer() = runBlocking {
        val sid = counts.createSession("T")
        repeat(3) { counts.registerScan(sid, "5550001", ScanSource.SCANNER) }
        val res = products.save(ProductEntity(barcode = "5550001", name = "Yeni", price = 2.0)) as ProductRepository.SaveResult.Ok
        counts.transferUnknownToProduct(products.get(res.id)!!)
        assertTrue(counts.unknownNow(sid).isEmpty())
        assertEquals(3.0, counts.itemsNow(sid).single().quantity, 0.0)
        // duplicate barcode qorunur
        val dup = products.save(ProductEntity(barcode = "5550001", name = "Başqa"))
        assertTrue(dup is ProductRepository.SaveResult.DuplicateBarcode)
    }

    @Test fun importAndExport() = runBlocking {
        val src = File(ctx.cacheDir, "in.xlsx")
        src.outputStream().use { os ->
            XlsxWriter(os).use { x ->
                x.beginSheet("S", listOf())
                x.row(listOf(V.Str("Ştrix kod"), V.Str("Ad"), V.Str("Artikul"), V.Str("Qiymət")))
                for (i in 1..2500) x.row(listOf(V.Str("0" + (100000 + i)), V.Str("Məhsul $i"), V.Str("K$i"), V.Num(i * 0.5)))
                x.row(listOf(V.Str("0100001"), V.Str("Dublikat"), V.Str(""), V.Num(9.0)))
                x.row(listOf(V.Str(""), V.Str("Barkodsuz"), V.Str(""), V.Num(1.0)))
                x.endSheet()
            }
        }
        val imp = ImportService(ctx, db)
        val preview = imp.load(Uri.fromFile(src))
        val map = imp.autoMap(preview.rows.first())
        assertEquals(mapOf(Field.BARCODE to 0, Field.NAME to 1, Field.CODE to 2, Field.PRICE to 3), map)
        val parsed = imp.parse(map, true) {}
        assertEquals(2502, parsed.rows.size)
        assertEquals(1, parsed.duplicateBarcodes.size)
        val res = imp.write(parsed, ImportMode.UPSERT) { _, _ -> }
        assertEquals(2501, res.added)
        assertEquals("Dublikat", products.findByBarcode("0100001")!!.name)
        assertNull(products.findByBarcode("100001"))

        val sid = counts.createSession("Exp")
        repeat(5) { counts.registerScan(sid, "0100002", ScanSource.SCANNER) }
        val exp = ExportService(ctx, db)
        val s = counts.getSession(sid)!!
        val scanned = exp.export(s, ExportScope.SCANNED, ExportFormat.XLSX)
        val rows = ArrayList<List<Cell>>()
        SpreadsheetReader.open(scanned).read { _, c -> rows += c; true }
        assertEquals("Barkod", rows[0][1].text)
        assertEquals("0100002", rows[1][1].text)
        assertEquals(5.0, rows[1][4].number!!, 0.0)
        assertEquals(3, rows.size) // başlıq + 1 + cəmi

        val all = exp.export(s, ExportScope.ALL, ExportFormat.XLSX)
        var n = 0; var zeros = 0
        SpreadsheetReader.open(all).read { i, c -> if (i > 0 && c[1].text.isNotEmpty()) { n++; if (c[4].number == 0.0) zeros++ }; true }
        assertEquals(2501 - 1, n) // barkodsuz məhsulun barkod xanası boşdur
        assertEquals(2499, zeros)

        assertTrue(exp.export(s, ExportScope.ALL, ExportFormat.CSV).length() > 1000)
        // PDF: Robolectric android.graphics.pdf.PdfDocument-i dəstəkləmir, real cihazda yoxlanılır
    }
}
