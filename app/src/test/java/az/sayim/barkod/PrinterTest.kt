package az.sayim.barkod

import android.graphics.Bitmap
import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.PrintItemEntity
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.repo.PrintRepository
import az.sayim.barkod.data.repo.ProductRepository
import az.sayim.barkod.export.LabelService
import az.sayim.barkod.export.LabelSize
import az.sayim.barkod.printer.MonoImage
import az.sayim.barkod.printer.PrinterCommands
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.GraphicsMode
import java.io.File

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PrinterTest {
    private val ctx get() = ApplicationProvider.getApplicationContext<android.app.Application>()
    private val img = MonoImage(16, 2, 2, byteArrayOf(0xF0.toByte(), 0x00, 0x0F, 0xFF.toByte()))

    @Test fun tsplCommand() {
        val b = PrinterCommands.tspl(img, 58f, 40f, 2f, 3, 8, invert = false)
        val text = String(b, Charsets.ISO_8859_1)
        assertTrue(text.startsWith("SIZE 58 mm,40 mm\r\nGAP 2 mm,0 mm\r\n"))
        assertTrue(text.contains("BITMAP 0,0,2,2,0,"))
        assertTrue(text.endsWith("\r\nPRINT 1,3\r\n"))
        val start = text.indexOf("BITMAP 0,0,2,2,0,") + "BITMAP 0,0,2,2,0,".length
        // TSPL-də 0 = qara: bitlər tərsinə
        assertArrayEquals(byteArrayOf(0x0F, 0xFF.toByte(), 0xF0.toByte(), 0x00), b.copyOfRange(start, start + 4))
    }

    @Test fun escPosCommand() {
        val b = PrinterCommands.escPos(img, 2, invert = false)
        assertArrayEquals(byteArrayOf(0x1B, 0x40, 0x1D, 0x76, 0x30, 0x00, 2, 0, 2, 0), b.copyOfRange(0, 10))
        assertEquals(2 + 2 * (8 + 4 + 3), b.size)
    }

    @Test fun zplCommand() {
        val t = String(PrinterCommands.zpl(img, 5, false), Charsets.US_ASCII)
        assertTrue(t.startsWith("^XA^PW16^LL2^FO0,0^GFA,4,4,2,F0000FFF^FS^PQ5^XZ"))
    }

    @Test fun labelRendersToPrinterBitmap() {
        val item = PrintItemEntity(productId = 1, barcode = "4006381333931", name = "Coca-Cola 500ml qazlı içki", code = "CC500", price = 1.2, copies = 1)
        val svc = LabelService(ctx)
        for (size in listOf(LabelSize.T58x40, LabelSize.T40x30)) {
            val bmp = svc.renderBitmap(item, size, true, (size.wMm * 8).toInt())
            assertEquals((size.wMm * 8).toInt(), bmp.width)
            val mono = MonoImage.from(bmp)
            val black = mono.data.sumOf { Integer.bitCount(it.toInt() and 0xFF) }
            assertTrue("etiket boşdur", black > mono.width * mono.height / 30)
            // printerə gedən 1-bit şəkildəki barkod oxunmalıdır
            val px = IntArray(mono.width * mono.height) { i ->
                val x = i % mono.width; val y = i / mono.width
                if ((mono.data[y * mono.bytesPerRow + x / 8].toInt() and (0x80 ushr (x % 8))) != 0) 0 else 0xFFFFFF
            }
            val read = com.google.zxing.MultiFormatReader().decode(com.google.zxing.BinaryBitmap(com.google.zxing.common.HybridBinarizer(
                com.google.zxing.RGBLuminanceSource(mono.width, mono.height, px)))).text
            assertEquals("4006381333931", read)
            System.getenv("SHOT_DIR")?.let { d -> File(d, "etiket_${size.name}.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) } }
        }
    }

    @Test fun editPrintItemUpdatesProduct() = runBlocking {
        val db = Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).allowMainThreadQueries().build()
        val products = ProductRepository(db); val print = PrintRepository(db)
        products.save(ProductEntity(barcode = "111", name = "A", price = 1.0))
        products.save(ProductEntity(barcode = "222", name = "B", price = 2.0))
        print.addProduct(products.findByBarcode("111")!!)
        val item = print.all().single()
        // başqa məhsulun barkodu — rədd edilir
        assertTrue(print.edit(item, "A2", "222", "", 1.5, true)!!.contains("B"))
        assertNull(print.edit(item, "Yeni ad", "333", "K1", 1.5, true))
        assertEquals("Yeni ad", print.all().single().name)
        assertEquals(1.5, products.findByBarcode("333")!!.price, 1e-9)
        // məhsul bazada redaktə olunanda çap siyahısı da yenilənir
        val p = products.findByBarcode("333")!!
        products.save(p.copy(name = "Bazadan dəyişdi", price = 3.0))
        assertEquals("Bazadan dəyişdi", print.all().single().name)
        assertEquals(3.0, print.all().single().price, 1e-9)
        db.close()
    }
}
