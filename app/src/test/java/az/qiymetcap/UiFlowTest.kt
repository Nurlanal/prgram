package az.qiymetcap

import android.graphics.Bitmap
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.isRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import az.qiymetcap.data.ConnType
import az.qiymetcap.data.Product
import az.qiymetcap.print.LabelRenderer
import az.qiymetcap.print.LabelSpec
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

/**
 * Proqramı JVM-də (Robolectric) işə salıb əsas axınları yoxlayır və ekran şəkilləri çıxarır.
 * Şəkillər: app/build/screenshots/
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(qualifiers = "w400dp-h860dp-xxhdpi")
class UiFlowTest {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    private val outDir = File(System.getProperty("user.dir"), "build/screenshots").apply { mkdirs() }

    private fun shot(name: String) {
        rule.waitForIdle()
        rule.mainClock.advanceTimeBy(500)
        rule.runOnUiThread {
            val v = rule.activity.window.decorView
            val bmp = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888)
            v.draw(android.graphics.Canvas(bmp))
            File(outDir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
    }

    private fun seed() = runBlocking {
        val c = rule.activity.appContainer()
        c.repository.deleteAllProducts()
        listOf(
            Product(barcode = "4760012345678", name = "Coca-Cola 1L", price = 2.50, code = "CC-001", category = "İçkilər"),
            Product(barcode = "4760012345679", name = "Fanta 1L", price = 2.40, category = "İçkilər"),
            Product(barcode = "4760000000019", name = "Çörək ağ", price = 0.60, category = "Çörək"),
        ).forEach { c.repository.save(it) }
        c.repository.recordScan("4760012345678", c.repository.lookup("4760012345678"))
        c.repository.recordScan("1111111111111", null)
    }

    @Test fun fullFlow() {
        val c = rule.activity.appContainer()
        c.settings.update { it.copy(storeName = "Bravo Market") }
        seed()
        // İlk açılış xəbərdarlığı
        rule.onNodeWithText("Başa düşdüm").assertExists()
        shot("00_warning")
        rule.onNodeWithText("Başa düşdüm").performClick()
        shot("01_home")

        // DB axtarışı
        runBlocking {
            assertNotNull(c.repository.lookup("4760012345678"))
            assertNull(c.repository.lookup("999"))
        }

        // Məhsullar
        rule.onNodeWithText("MƏHSULLAR").performClick()
        rule.waitUntil(5000) { rule.onAllNodesWithText("Coca-Cola 1L").fetchSemanticsNodes().isNotEmpty() }
        shot("02_products")
        // Nəticə ekranı (tapıldı)
        navigate(Routes.result("4760012345678"))
        rule.waitUntil(5000) { rule.onAllNodesWithText("QİYMƏT ÇAP").fetchSemanticsNodes().isNotEmpty() }
        shot("03_found")

        // Tapılmadı
        navigate(Routes.result("4760099999999"))
        rule.waitUntil(5000) { rule.onAllNodesWithText("YENİ MƏHSUL ƏLAVƏ ET").fetchSemanticsNodes().isNotEmpty() }
        shot("04_not_found")
        rule.onNodeWithText("YENİ MƏHSUL ƏLAVƏ ET").performClick()
        shot("05_not_found_form")

        navigate(Routes.IMPORT); shot("06_import")
        navigate(Routes.HISTORY); shot("07_history")

        c.settings.update { it.copy(connectionType = ConnType.BLUETOOTH, btName = "XP-365B", btAddress = "00:11:22:33:44:55") }
        val id = runBlocking { c.repository.lookup("4760012345678")!!.id }
        navigate(Routes.print(id)); shot("08_print")
        navigate(Routes.SETTINGS); shot("09_settings")
        rule.onNodeWithText("Printer bağlantısı").performScrollTo()
        shot("10_settings_printer")

        // Çap siyahısı
        runBlocking {
            c.repository.addToQueue("4760012345678"); c.repository.addToQueue("4760012345678")
            c.repository.addToQueue("4760000000019")
        }
        navigate(Routes.QUEUE)
        rule.waitUntil(5000) { rule.onAllNodesWithText("Qiymət çapı").fetchSemanticsNodes().isNotEmpty() }
        shot("13_queue")
        c.settings.update { it.copy(themeMode = "DARK") }
        shot("14_queue_dark")
        c.settings.update { it.copy(themeMode = "DARK") }
        navigate(Routes.HOME); shot("11_home_dark")
        navigate(Routes.result("4760012345678"))
        rule.waitUntil(5000) { rule.onAllNodesWithText("QİYMƏT ÇAP").fetchSemanticsNodes().isNotEmpty() }
        shot("12_found_dark")
    }

    @Test fun importPreview() {
        rule.activity.appContainer().settings.update { it.copy(warningShown = true) }
        for (f in listOf("unknown_headers.xlsx", "russian.xlsx")) {
            navigate(Routes.IMPORT)
            val vm = androidx.lifecycle.ViewModelProvider(NavHook.controller!!.currentBackStackEntry!!)[az.qiymetcap.ui.importer.ImportViewModel::class.java]
            val sheet = javaClass.classLoader!!.getResourceAsStream(f)!!.use { az.qiymetcap.importer.SpreadsheetReader.read(it, f) }
            rule.runOnUiThread { vm.loadSheet(sheet, f) }
            rule.waitUntil(5000) { rule.onAllNodesWithText("Sütunları dəyiş").fetchSemanticsNodes().isNotEmpty() }
            shot("20_import_" + f.substringBefore('.'))
        }
        // Heç nə tanınmayan fayl -> xəbərdarlıq
        navigate(Routes.IMPORT)
        val vm = androidx.lifecycle.ViewModelProvider(NavHook.controller!!.currentBackStackEntry!!)[az.qiymetcap.ui.importer.ImportViewModel::class.java]
        val bad = az.qiymetcap.importer.RawSheet("s", (0..5).map { az.qiymetcap.importer.RawRow(it, listOf(az.qiymetcap.importer.RawCell("x$it"), az.qiymetcap.importer.RawCell("y"))) }, "XLSX")
        rule.runOnUiThread { vm.loadSheet(bad, "pis.xlsx") }
        rule.waitUntil(5000) { rule.onAllNodesWithText("SÜTUNLARI SEÇ").fetchSemanticsNodes().isNotEmpty() }
        rule.onAllNodesWithText("Ləğv et")[1].performClick()   // avtomatik açılan seçici
        shot("21_import_bad")
    }

    @Test fun labels() {
        val c = rule.activity.appContainer()
        val p = Product(barcode = "4760012345678", name = "Coca-Cola Zero Sugar 1L şüşə", price = 2.50, code = "CC-001")
        for (id in listOf("40x30", "50x30", "58", "80")) {
            val s = c.settings.current.copy(labelSizeId = id, storeName = "Bravo Market", showCode = true)
            val spec = LabelSpec.from(s)
            val bmp = LabelRenderer.render(p, s, spec)
            assertEquals(spec.widthDots(203), bmp.width)
            File(outDir, "label_$id.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
        }
        val code128 = LabelRenderer.render(p.copy(barcode = "ABC-12345"), c.settings.current)
        File(outDir, "label_code128.png").outputStream().use { code128.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun navigate(route: String) {
        rule.runOnUiThread { NavHook.controller?.navigate(route) }
        rule.waitForIdle()
    }
}
