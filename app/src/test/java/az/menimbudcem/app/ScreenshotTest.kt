package az.menimbudcem.app

import android.graphics.Bitmap
import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import az.menimbudcem.app.data.model.*
import az.menimbudcem.app.data.prefs.ThemeMode
import az.menimbudcem.app.domain.Dates
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.runBlocking
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File
import java.time.LocalDateTime

/**
 * Ekranların şəkillərini build/screenshots qovluğuna yazır (dizaynın vizual yoxlanışı üçün).
 * Burada istifadə olunan məlumatlar yalnız testə aiddir, tətbiqə daxil edilmir.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScreenshotTest {
    val rule = createAndroidComposeRule<MainActivity>()
    @get:Rule val chain: org.junit.rules.RuleChain = org.junit.rules.RuleChain.outerRule(CleanState()).around(rule)
    private val outDir = File(System.getProperty("user.dir"), "build/screenshots").apply { mkdirs() }

    private fun shot(name: String) {
        rule.waitForIdle()
        rule.mainClock.advanceTimeBy(1_000)
        var captured: Bitmap? = null
        rule.runOnUiThread {
            val v = rule.activity.window.decorView
            captured = Bitmap.createBitmap(v.width, v.height, Bitmap.Config.ARGB_8888).also { v.draw(android.graphics.Canvas(it)) }
        }
        val bmp = captured!!
        File(outDir, "$name.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    }

    private fun waitFor(tag: String) = try {
        rule.waitUntil(10_000) { rule.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty() }
    } catch (e: Throwable) {
        runCatching { println(rule.onAllNodes(isRoot()).printToString(maxDepth = 100)) }
        throw e
    }
    private fun waitForText(t: String) = rule.waitUntil(10_000) { rule.onAllNodesWithText(t, substring = true).fetchSemanticsNodes().isNotEmpty() }

    private fun seed() = runBlocking {
        val app = rule.activity.application as BudgetApplication
        val repo = app.repository
        repo.saveWallet(Wallet(name = "Bank kartı", type = WalletType.CARD, initialBalance = 120_000))
        val l = repo.ledger.first()
        val cash = l.wallets.first { it.type == WalletType.CASH }.id
        val card = l.wallets.first { it.type == WalletType.CARD }.id
        fun c(n: String) = l.categories.first { it.name == n }.id
        val now = LocalDateTime.now().withSecond(0).withNano(0)
        fun t(daysAgo: Long, h: Int) = Dates.toMillis(now.minusDays(daysAgo).withHour(h).withMinute(15))
        suspend fun add(type: TxType, amt: Long, cat: String?, title: String, d: Long, h: Int, w: Long = cash, to: Long? = null) =
            repo.saveTransaction(Transaction(type = type, amount = amt, categoryId = cat?.let { c(it) }, title = title, walletId = w, toWalletId = to, dateTime = t(d, h)))
        add(TxType.INCOME, 80_000, "Maaş", "Maaş", 12, 10, card)
        add(TxType.INCOME, 10_000, "Əlavə iş", "Freelance", 4, 18, card)
        add(TxType.EXPENSE, 4_350, "Market", "Bravo", 0, 9)
        add(TxType.EXPENSE, 1_200, "Yemək", "Səhər yeməyi", 0, 8)
        add(TxType.EXPENSE, 3_000, "Yanacaq", "SOCAR", 0, 7, card)
        add(TxType.EXPENSE, 2_500, "Nəqliyyat", "Bolt", 1, 19)
        add(TxType.EXPENSE, 8_900, "Geyim", "LC Waikiki", 2, 16, card)
        add(TxType.EXPENSE, 6_540, "Kommunal", "Azərişıq", 3, 11, card)
        add(TxType.EXPENSE, 1_500, "Telefon və internet", "Azercell", 5, 12, card)
        add(TxType.EXPENSE, 2_000, "Əyləncə", "Kino", 6, 20)
        add(TxType.EXPENSE, 5_600, "Market", "Araz", 8, 18)
        add(TxType.TRANSFER, 10_000, null, "", 2, 9, card, cash)
        val d = repo.saveDebt(Debt(personName = "Elvin", direction = DebtDirection.LENT, amount = 15_000, walletId = cash, date = t(7, 12)))
        repo.addDebtPayment(DebtPayment(debtId = d, amount = 5_000, walletId = cash, date = t(1, 12)))
    }

    @Test fun screens() {
        waitFor("onb_cash")
        shot("00_onboarding")
        rule.onNodeWithTag("onb_cash").performTextInput("250")
        rule.onNodeWithTag("onb_start").performClick()
        waitFor("total_balance")
        seed()
        rule.waitUntil(10_000) { rule.onAllNodesWithText("Bank kartı:", substring = true).fetchSemanticsNodes().isNotEmpty() }
        shot("01_home_light")
        rule.onNodeWithTag("home_list").performScrollToNode(hasTestTag("today_card"))
        shot("02_home_light_scrolled")
        rule.onNodeWithTag("tab_history").performClick(); waitFor("history_list"); shot("03_history")
        rule.onNodeWithTag("tab_stats").performClick(); waitForText("Xərclər"); shot("04_stats")
        rule.onNodeWithTag("tab_account").performClick(); waitForText("Pul kisələri"); shot("05_account")
        rule.onNodeWithTag("fab_add").performClick(); waitFor("sheet_expense"); shot("06_add_sheet")
        rule.onNodeWithTag("sheet_expense").performClick(); waitFor("tx_amount")
        rule.onNodeWithTag("tx_amount").performTextInput("12,50"); shot("07_add_expense")
        rule.activity.runOnUiThread { (rule.activity.application as BudgetApplication).settings.setTheme(ThemeMode.DARK) }
        rule.activity.onBackPressedDispatcher.let { rule.runOnUiThread { it.onBackPressed() } }
        rule.onNodeWithTag("tab_home").performClick(); waitFor("total_balance"); shot("08_home_dark")
        rule.onNodeWithTag("tab_stats").performClick(); waitForText("Xərclər"); shot("09_stats_dark")
    }
}
