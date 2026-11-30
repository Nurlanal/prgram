package az.sayim.barkod

import az.sayim.barkod.excel.Cell
import az.sayim.barkod.excel.SpreadsheetReader
import az.sayim.barkod.excel.XlsxWriter
import az.sayim.barkod.excel.XlsxWriter.V
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

@RunWith(RobolectricTestRunner::class)
class ExcelTest {
    private fun readAll(f: File): List<List<Cell>> {
        val rows = ArrayList<List<Cell>>()
        SpreadsheetReader.open(f).read { _, c -> rows += c; true }
        return rows
    }

    @Test fun xlsxRoundTripKeepsLeadingZeros() {
        val f = File.createTempFile("test", ".xlsx")
        f.outputStream().use { os ->
            XlsxWriter(os).use { x ->
                x.beginSheet("S", listOf(10.0, 10.0, 10.0))
                x.row(listOf(V.Str("Barkod"), V.Str("Məhsul adı"), V.Str("Qiymət")))
                x.row(listOf(V.Str("0012345678905"), V.Str("Coca-Cola <500ml> & \"x\""), V.Num(1.2)))
                x.row(listOf(V.Str("4761234567890"), V.Str("Fanta"), V.Num(3.0)))
                x.endSheet()
            }
        }
        val rows = readAll(f)
        assertEquals(3, rows.size)
        assertEquals("0012345678905", rows[1][0].text)
        assertEquals("Coca-Cola <500ml> & \"x\"", rows[1][1].text)
        assertEquals(1.2, rows[1][2].number!!, 1e-9)
        assertEquals("4761234567890", rows[2][0].text)
    }

    /** Excel-in özünün yazdığı kimi: rəqəm formatlı barkod, shared strings, "0000000000000" formatı. */
    @Test fun xlsxNumericBarcodesAndPadding() {
        val f = File.createTempFile("test", ".xlsx")
        ZipOutputStream(f.outputStream()).use { z ->
            fun put(n: String, s: String) { z.putNextEntry(ZipEntry(n)); z.write(s.toByteArray()); z.closeEntry() }
            put("xl/workbook.xml", """<workbook xmlns:r="r"><sheets><sheet name="A" sheetId="1" r:id="rId1"/></sheets></workbook>""")
            put("xl/_rels/workbook.xml.rels", """<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>""")
            put("xl/sharedStrings.xml", """<sst><si><t>Barkod</t></si><si><r><t>Məhsul </t></r><r><t>adı</t></r></si><si><t>Su</t></si></sst>""")
            put("xl/styles.xml", """<styleSheet><numFmts><numFmt numFmtId="164" formatCode="0000000000000"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="164"/></cellXfs></styleSheet>""")
            put("xl/worksheets/sheet1.xml", """<worksheet><sheetData>
                <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row>
                <row r="2"><c r="A2"><v>4.76123456789E+12</v></c><c r="B2" t="s"><v>2</v></c><c r="D2"><v>2.5</v></c></row>
                <row r="3"><c r="A3" s="1"><v>12345678905</v></c><c r="B3" t="inlineStr"><is><t>Çay</t></is></c></row>
                </sheetData></worksheet>""")
        }
        val rows = readAll(f)
        assertEquals("Məhsul adı", rows[0][1].text)
        assertEquals("4761234567890", rows[1][0].text)
        assertEquals("", rows[1][2].text)
        assertEquals("2.5", rows[1][3].text)
        assertEquals("0012345678905", rows[2][0].text)
        assertEquals("Çay", rows[2][1].text)
    }

    @Test fun xlsReader() {
        val f = File.createTempFile("test", ".xls")
        val wb = jxl.Workbook.createWorkbook(f)
        val sh = wb.createSheet("A", 0)
        sh.addCell(jxl.write.Label(0, 0, "Barkod"))
        sh.addCell(jxl.write.Label(1, 0, "Ad"))
        sh.addCell(jxl.write.Number(0, 1, 4761234567890.0))
        sh.addCell(jxl.write.Label(1, 1, "Şəkər"))
        sh.addCell(jxl.write.Label(0, 2, "0001112223334"))
        sh.addCell(jxl.write.Number(2, 2, 1.5))
        wb.write(); wb.close()
        val rows = readAll(f)
        assertEquals("4761234567890", rows[1][0].text)
        assertEquals("Şəkər", rows[1][1].text)
        assertEquals("0001112223334", rows[2][0].text)
        assertEquals(1.5, rows[2][2].number!!, 1e-9)
    }

    @Test fun csvReader() {
        val f = File.createTempFile("test", ".csv")
        f.writeText("﻿Barkod;Ad;Qiymət\n0123;\"Su; 0.5\";1,20\n")
        val rows = readAll(f)
        assertEquals("0123", rows[1][0].text)
        assertEquals("Su; 0.5", rows[1][1].text)
        assertEquals("1,20", rows[1][2].text)
    }

    /** openpyxl ilə yaradılmış real nümunə fayl (sharedStrings, üslublar). */
    @Test fun sampleFileFromRepo() {
        val f = File("../sample/numune_mehsullar.xlsx").takeIf { it.exists() } ?: File("sample/numune_mehsullar.xlsx")
        val rows = readAll(f)
        assertEquals("Barkod", rows[0][0].text)
        assertEquals("4761234567890", rows[1][0].text)
        assertEquals("Coca-Cola 500ml", rows[1][1].text)
        assertEquals(1.2, rows[1][3].number!!, 1e-9)
        assertEquals("0012345678905", rows[4][0].text)
        assertEquals("Çörək (barkodsuz)", rows[7][1].text)
    }
}
