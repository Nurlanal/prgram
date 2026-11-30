package az.sayim.barkod

import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.excel.Cell
import az.sayim.barkod.importer.Field
import az.sayim.barkod.importer.ImportService
import az.sayim.barkod.ui.components.BarcodeRender
import com.google.zxing.BarcodeFormat
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class NameAndBarcodeTest {
    private val imp by lazy {
        val ctx = ApplicationProvider.getApplicationContext<android.app.Application>()
        ImportService(ctx, Room.inMemoryDatabaseBuilder(ctx, AppDatabase::class.java).build())
    }
    private fun cells(vararg s: String) = s.map { Cell(it) }

    @Test fun nameNotTakenFromCodeColumn() {
        val m = imp.autoMap(cells("Ştrix kod", "Məhsulun kodu", "Məhsulun adı", "Qiymət"))
        assertEquals(0, m[Field.BARCODE]); assertEquals(1, m[Field.CODE]); assertEquals(2, m[Field.NAME]); assertEquals(3, m[Field.PRICE])
        val m2 = imp.autoMap(cells("Barkod", "Malın adı", "Artikul"))
        assertEquals(1, m2[Field.NAME]); assertEquals(2, m2[Field.CODE])
    }

    @Test fun nameDetectedFromContentWhenHeaderUnknown() {
        val m = imp.autoMap(cells("Barkod", "X", "Y"), listOf(
            listOf(Cell("4761234567890", 4761234567890.0), Cell("A12"), Cell("Coca-Cola 500ml")),
            listOf(Cell("4761234567891", 4761234567891.0), Cell("A13"), Cell("Fanta 500ml"))))
        assertEquals(2, m[Field.NAME])
    }

    @Test fun barcodeImageFormats() {
        assertEquals(BarcodeFormat.EAN_13, BarcodeRender.format("4006381333931"))
        assertEquals(BarcodeFormat.EAN_8, BarcodeRender.format("96385074"))
        assertEquals(BarcodeFormat.UPC_A, BarcodeRender.format("012345678905"))
        assertEquals(BarcodeFormat.CODE_128, BarcodeRender.format("CC500-ABC"))
        assertEquals(95, BarcodeRender.modules("4006381333931")!!.size) // EAN-13 = 95 modul
        assertNotNull(BarcodeRender.modules("4761234567890")) // yanlış yoxlama rəqəmi -> Code 128
        assertNull(BarcodeRender.modules("Çörək"))
    }
}
