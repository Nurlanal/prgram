package az.sayim.barkod

import android.view.KeyEvent
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollToNode
import az.sayim.barkod.data.db.ProductEntity
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.shadows.ShadowLooper

/** Bütün əsas ekranların açılması və USB/Bluetooth scanner axınının UI səviyyəsində yoxlanması. */
@RunWith(RobolectricTestRunner::class)
@Config(qualifiers = "w411dp-h891dp")
class UiSmokeTest {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    init { az.sayim.barkod.ui.components.UiFlags.autoFocusEnabled = false }

    private fun pump(ms: Long = 1000) {
        rule.mainClock.autoAdvance = false
        var t = 0L
        while (t < ms) { rule.mainClock.advanceTimeBy(50); Thread.sleep(5); ShadowLooper.idleMainLooper(); t += 50 }
    }

    private fun has(t: String) = rule.onAllNodes(hasText(t, substring = true)).fetchSemanticsNodes().isNotEmpty()

    private fun waitText(t: String) {
        repeat(40) { if (has(t)) return; pump(250) }
        throw AssertionError("Mətn tapılmadı: $t")
    }

    private fun type(code: String) {
        val act = rule.activity
        rule.runOnUiThread {
            for (ch in code) {
                val kc = KeyEvent.KEYCODE_0 + (ch - '0')
                act.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, kc))
                act.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, kc))
            }
            act.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_ENTER))
            act.dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_ENTER))
        }
        pump(600)
    }

    @Test fun navigateAndScan() {
        val c = (rule.activity.application as BarkodApp).container
        runBlocking { c.products.save(ProductEntity(barcode = "4761234567890", name = "Coca-Cola 500ml", code = "CC500", price = 1.2)) }
        pump()
        waitText("SAYIMA BAŞLA")
        for ((tile, title) in listOf("Məhsullar" to "məhsul bazada", "Excel import" to "Fayl seç", "Sayımlar" to "Bütün sayım sessiyaları",
            "Sayım tarixçəsi" to "Tamamlanmış sayım yoxdur", "Excel export" to "İxrac üçün sayım seçin", "Qiymət çapı" to "Çap siyahısı boşdur", "Ayarlar" to "Ehtiyat nüsxə")) {
            rule.onNode(androidx.compose.ui.test.hasScrollAction()).performScrollToNode(hasText(tile))
            pump(300)
            rule.onAllNodesWithText(tile)[0].performClick()
            waitText(title)
            rule.runOnUiThread { rule.activity.onBackPressedDispatcher.onBackPressed() }
            pump()
            waitText("SAYIMA BAŞLA")
        }
        rule.onNode(androidx.compose.ui.test.hasScrollAction()).performScrollToNode(hasText("SAYIMA BAŞLA"))
        pump(300)
        rule.onNodeWithText("SAYIMA BAŞLA").performClick()
        waitText("Başla")
        rule.onNodeWithText("Başla").performClick()
        waitText("Barkodu skan edin")

        // USB/Bluetooth scanner (klaviatura emulyasiyası)
        repeat(3) { type("4761234567890") }
        waitText("Coca-Cola 500ml")
        type("1112223334445")
        waitText("Bu barkod bazada yoxdur")

        val sid = runBlocking { c.counts.latestOpenNow()!!.id }
        val items = runBlocking { c.counts.itemsNow(sid) }
        assertEquals(3.0, items.single().quantity, 0.0)
        assertEquals("1112223334445", runBlocking { c.counts.unknownNow(sid) }.single().barcode)

        // Geri al
        rule.onAllNodesWithText("Geri al")[0].performClick()
        pump()
        assertTrue(runBlocking { c.counts.unknownNow(sid) }.isEmpty())

        // Tapılmayandan məhsul yaratma dialoqu
        type("1112223334445")
        waitText("Məhsul yarat")
        rule.onAllNodesWithText("Məhsul yarat")[0].performClick()
        waitText("Barkoddan məhsul yarat")
    }
}
