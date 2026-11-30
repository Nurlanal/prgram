package az.qiymetcap

import az.qiymetcap.barcode.BarcodeUtils
import az.qiymetcap.importer.ColumnMapping
import az.qiymetcap.importer.CsvReader
import az.qiymetcap.importer.ImportOptions
import az.qiymetcap.importer.ProductImportParser
import az.qiymetcap.importer.RawCell
import az.qiymetcap.importer.SpreadsheetReader
import az.qiymetcap.importer.XlsxReader
import az.qiymetcap.print.EscPosProtocol
import az.qiymetcap.print.LabelSpec
import az.qiymetcap.print.Raster
import az.qiymetcap.print.TsplProtocol
import az.qiymetcap.util.Fmt
import az.qiymetcap.util.TextNorm
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class BarcodeUtilsTest {
    @Test fun gs1() {
        assertTrue(BarcodeUtils.isEan13("4006381333931"))
        assertFalse(BarcodeUtils.isEan13("4006381333932"))
        assertTrue(BarcodeUtils.isEan8("96385074"))
        assertTrue(BarcodeUtils.isUpcA("036000291452"))
    }

    @Test fun upce() {
        assertEquals("042100005264", BarcodeUtils.upcEtoUpcA("04252614"))
    }

    @Test fun candidates() {
        val c = BarcodeUtils.lookupCandidates("036000291452")
        assertTrue(c.contains("036000291452"))
        assertTrue(c.contains("0036000291452"))
        assertTrue(c.contains("36000291452"))
        assertTrue(BarcodeUtils.lookupCandidates("0036000291452").contains("036000291452"))
    }

    @Test fun leadingZero() {
        assertEquals("036000291452", BarcodeUtils.restoreLeadingZero("36000291452"))
        assertEquals("4006381333931", BarcodeUtils.restoreLeadingZero("4006381333931"))
    }

    @Test fun labelFormat() {
        assertEquals(BarcodeUtils.LabelFormat.EAN_13, BarcodeUtils.labelFormat("4006381333931", "AUTO"))
        assertEquals(BarcodeUtils.LabelFormat.CODE_128, BarcodeUtils.labelFormat("ABC-123", "AUTO"))
        assertEquals(BarcodeUtils.LabelFormat.CODE_128, BarcodeUtils.labelFormat("4006381333931", "CODE128"))
    }
}

class FmtTest {
    @Test fun parsePrice() {
        assertEquals(2.5, Fmt.parsePrice("2,50")!!, 0.0)
        assertEquals(2.5, Fmt.parsePrice("2.50 AZN")!!, 0.0)
        assertEquals(1234.5, Fmt.parsePrice("1.234,50")!!, 0.0)
        assertEquals(1234.5, Fmt.parsePrice("1,234.50")!!, 0.0)
        assertEquals(3.0, Fmt.parsePrice("₼3")!!, 0.0)
        assertEquals(2.35, Fmt.parsePrice("2.345")!!, 0.0)
        assertNull(Fmt.parsePrice("abc"))
        assertNull(Fmt.parsePrice(""))
        assertEquals("2.50", Fmt.price(2.5))
    }

    @Test fun fold() {
        assertEquals("seker cay", TextNorm.fold("Şəkər Çay"))
        assertEquals("istiot", TextNorm.fold("İstiot"))
    }
}

class ImportTest {
    private fun res(name: String) = javaClass.classLoader!!.getResourceAsStream(name)!!

    @Test fun xlsxStandard() {
        val sheet = res("products.xlsx").use { SpreadsheetReader.read(it, "products.xlsx") }
        assertEquals("XLSX", sheet.format)
        val out = ProductImportParser.parse(sheet, ImportOptions())
        assertTrue(out.autoDetected)
        assertEquals(1, out.headerRowNumber)
        assertEquals(ColumnMapping(0, 1, 2, 3, 4), out.mapping)
        val byBc = out.items.associateBy { it.barcode }
        assertEquals(4, out.items.size)
        // Təkrar barkod: sonuncu sətir götürülür
        assertEquals("Coca-Cola 1L yeni", byBc["4760012345678"]!!.name)
        assertEquals(2.6, byBc["4760012345678"]!!.price, 0.0)
        assertEquals(1, out.duplicates.size)
        assertEquals(listOf(2, 9), out.duplicates[0].rows)
        assertEquals(2.4, byBc["4760012345679"]!!.price, 0.0)
        assertEquals(2.3, byBc["4760012345680"]!!.price, 0.0)
        assertEquals("1001", byBc["4760012345680"]!!.code)
        assertEquals("İçki", byBc["4760012345679"]!!.category)
        // Rəqəm kimi saxlanmış UPC-A-nın öndəki sıfırı bərpa olunur
        assertTrue(byBc.containsKey("036000291452"))
        // Xətalar: qiymətsiz və adsız
        assertEquals(2, out.errors.size)
        assertEquals(setOf(7, 8), out.errors.map { it.rowNumber }.toSet())
    }

    @Test fun xlsxRussianHeaderNotFirstRow() {
        val sheet = res("russian.xlsx").use { SpreadsheetReader.read(it) }
        val out = ProductImportParser.parse(sheet, ImportOptions())
        assertEquals(2, out.headerRowNumber)
        assertEquals(2, out.items.size)
        assertEquals("Хлеб", out.items[0].name)
        assertEquals(3.75, out.items[0].price, 0.0)
        assertEquals("4600000000028", out.items[1].barcode)
    }

    @Test fun xls() {
        val sheet = res("products.xls").use { SpreadsheetReader.read(it, "products.xls") }
        assertEquals("XLS", sheet.format)
        val out = ProductImportParser.parse(sheet, ImportOptions())
        assertEquals(2, out.items.size)
        assertEquals("4760000000019", out.items[0].barcode)
        assertEquals(0.6, out.items[0].price, 0.0)
        assertEquals("Şəkər 1kg", out.items[1].name)
        assertEquals(2.15, out.items[1].price, 0.0)
    }

    @Test fun csv() {
        val sheet = res("products.csv").use { SpreadsheetReader.read(it, "products.csv") }
        val out = ProductImportParser.parse(sheet, ImportOptions())
        assertEquals(2, out.items.size)
        assertEquals("Su 0.5L; qazsız", out.items[0].name)
        assertEquals(0.5, out.items[0].price, 0.0)
        assertEquals(listOf("a", "b;c", "d\"e"), CsvReader.splitLine("a;\"b;c\";\"d\"\"e\"", ';'))
    }

    @Test fun manualMappingNoHeader() {
        val sheet = az.qiymetcap.importer.RawSheet(
            "s", listOf(az.qiymetcap.importer.RawRow(0, listOf(RawCell("4760000000057", 4760000000057.0), RawCell("Kola"), RawCell("1.5", 1.5)))), "CSV",
        )
        val out = ProductImportParser.parse(sheet, ImportOptions(hasHeader = false, autoDetect = true, manual = ColumnMapping(1, 0, 2)))
        assertEquals(1, out.items.size)
        assertEquals("Kola", out.items[0].name)
    }

    @Test fun scientificBarcodeRejected() {
        val r = ProductImportParser.normalizeBarcode(RawCell("4.76001E+12"), true)
        assertNull(r.value)
    }

    @Test fun xlsxHelpers() {
        assertEquals(0, XlsxReader.columnIndex("A1"))
        assertEquals(27, XlsxReader.columnIndex("AB12"))
        assertEquals("AB", ColumnMapping.colLetter(27))
        assertEquals("4760012345678", XlsxReader.numericCell("4.760012345678E12").text)
    }
}

class PrintEncodingTest {
    @Test fun rasterPack() {
        val b = 0xFF000000.toInt(); val w = 0xFFFFFFFF.toInt()
        val px = intArrayOf(b, w, w, w, w, w, w, b, b)  // 9 px, 1 sətir
        assertArrayEquals(byteArrayOf(0x81.toByte(), 0x80.toByte()), Raster.pack(px, 9, 1, true))
        assertArrayEquals(byteArrayOf(0x7E, 0x7F), Raster.pack(px, 9, 1, false))
    }

    @Test fun escpos() {
        val data = ByteArray(2 * 3) { 0x55 }
        val out = EscPosProtocol.encodeRaster(data, 16, 3, 1, cut = true, receipt = true)
        assertArrayEquals(byteArrayOf(0x1B, 0x40, 0x1B, 0x61, 0x01, 0x1D, 0x76, 0x30, 0x00, 2, 0, 3, 0), out.copyOfRange(0, 13))
        assertArrayEquals(byteArrayOf(0x1D, 0x56, 0x42, 0x00), out.copyOfRange(out.size - 4, out.size))
    }

    @Test fun tspl() {
        val spec = LabelSpec.presets[0]
        assertEquals(320, spec.widthDots(203))
        assertEquals(240, spec.heightDots(203))
        val out = String(TsplProtocol.encodeRaster(ByteArray(40 * 2), 320, 2, spec, 2, 2f, 8), Charsets.ISO_8859_1)
        assertTrue(out.startsWith("SIZE 40.0 mm,30.0 mm\r\nGAP 2.0 mm,0 mm\r\n"))
        assertTrue(out.contains("BITMAP 0,0,40,2,0,"))
        assertTrue(out.endsWith("PRINT 1,2\r\n"))
    }
}

class ImportDetectionTest {
    private fun read(name: String) = javaClass.classLoader!!.getResourceAsStream(name)!!.use { SpreadsheetReader.read(it, name) }

    @Test fun unknownHeadersDetectedByContent() {
        val out = ProductImportParser.parse(read("unknown_headers.xlsx"), ImportOptions())
        assertEquals(40, out.items.size)
        assertEquals(0, out.errors.size)
        assertEquals(2, out.mapping.name)
        assertEquals(4, out.mapping.barcode)
        assertEquals(3, out.headerRowNumber)
        assertEquals("Məhsul nömrə 1", out.items[0].name)
    }

    @Test fun noHeaderDifferentOrder() {
        val out = ProductImportParser.parse(read("no_header.xlsx"), ImportOptions())
        assertEquals(30, out.items.size)
        assertEquals("Mal 1", out.items[0].name)
        assertEquals(1.01, out.items[0].price, 0.0)
        assertEquals("4760000000001", out.items[0].barcode)
    }

    @Test fun handmadeXlsx() {
        val out = ProductImportParser.parse(read("handmade.xlsx"), ImportOptions())
        assertEquals(2, out.items.size)
        assertEquals("Çay Azərçay", out.items[0].name)
        assertEquals(0.45, out.items[1].price, 0.0)
    }

    @Test fun forcedMapping() {
        val sheet = read("no_header.xlsx")
        val out = ProductImportParser.parse(sheet, ImportOptions(), az.qiymetcap.importer.ForcedMapping(ColumnMapping(2, 1, 3, 0), null))
        assertEquals(30, out.items.size)
        assertEquals("1001", out.items[0].code)
        assertEquals("əl ilə", out.detection)
        assertTrue(out.sampleRows.isNotEmpty())
    }

    @Test fun nothingDetectedStillGivesPreview() {
        val sheet = az.qiymetcap.importer.RawSheet("s", listOf(az.qiymetcap.importer.RawRow(0, listOf(RawCell("x"), RawCell("y")))), "CSV")
        val out = ProductImportParser.parse(sheet, ImportOptions(hasHeader = false, manual = ColumnMapping(-1, -1, -1)))
        assertEquals(0, out.items.size)
        assertTrue(out.errors.isNotEmpty())
    }
}
