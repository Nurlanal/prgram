package az.menimbudcem.app

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Real MainActivity ilə uçdan-uca ssenari:
 * ilk quraşdırma → xərc əlavə → gəlir əlavə → balans yoxlanışı → ekranlar arası keçid.
 */
@RunWith(AndroidJUnit4::class)
@Config(sdk = [34], qualifiers = "w411dp-h891dp-xxhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class AppFlowTest {
    val rule = createAndroidComposeRule<MainActivity>()
    @get:Rule val chain: org.junit.rules.RuleChain = org.junit.rules.RuleChain.outerRule(CleanState()).around(rule)

    private fun waitFor(tag: String) = try {
        rule.waitUntil(10_000) { rule.onAllNodesWithTag(tag).fetchSemanticsNodes().isNotEmpty() }
    } catch (e: Throwable) {
        runCatching { println(rule.onAllNodes(isRoot()).printToString(maxDepth = 100)) }.onFailure { println("DUMP FAIL " + it) }
        throw e
    }
    private fun waitForText(text: String) = try {
        rule.waitUntil(10_000) { rule.onAllNodesWithText(text, substring = true).fetchSemanticsNodes().isNotEmpty() }
    } catch (e: Throwable) {
        runCatching { println(rule.onAllNodes(isRoot()).printToString(maxDepth = 100)) }.onFailure { println("DUMP FAIL " + it) }
        throw e
    }

    /** Snackbar ekranın aşağısını örtür – kliklərdən əvvəl bağlanmasını gözləyirik. */
    private fun waitNoSnackbar() = rule.waitUntil(15_000) {
        rule.onAllNodes(hasText("edildi", substring = true) or hasText("saxlanıldı", substring = true) or hasText("silindi", substring = true))
            .fetchSemanticsNodes().isEmpty()
    }

    private fun save(tag: String) {
        waitNoSnackbar()
        rule.onNodeWithTag(tag).performScrollTo().performClick()
    }

    @Test fun fullFlow() {
        // 1. İlk quraşdırma: 100 AZN nağd
        waitFor("onb_cash")
        rule.onNodeWithTag("onb_cash").performTextInput("100")
        rule.onNodeWithTag("onb_start").performClick()
        waitFor("total_balance")
        rule.onNodeWithTag("total_balance").assertTextEquals("100,00 ₼")

        // 2. Böyük "Xərc əlavə et" düyməsi ilə 25,50 xərc
        rule.onNodeWithTag("btn_add_expense").performClick()
        waitFor("tx_amount")
        rule.onNodeWithTag("tx_amount").performTextInput("25,50")
        rule.onNodeWithTag("tx_title").performTextInput("Bravo")
        rule.onNodeWithTag("cat_Market").performScrollTo().performClick()
        save("tx_save")
        waitFor("total_balance")
        rule.waitForIdle()
        rule.onNodeWithTag("total_balance").assertTextEquals("74,50 ₼")

        // 3. Sıfır məbləğ qəbul edilmir
        rule.onNodeWithTag("btn_add_income").performClick()
        waitFor("tx_amount")
        rule.onNodeWithTag("tx_amount").performTextInput("0")
        save("tx_save")
        waitForText("sıfırdan böyük")
        rule.onNodeWithTag("tx_amount").performTextClearance()
        rule.onNodeWithTag("tx_amount").performTextInput("800")
        rule.onNodeWithTag("tx_title").performTextInput("Maaş")
        rule.onNodeWithTag("cat_Maaş").performScrollTo().performClick()
        save("tx_save")
        waitFor("total_balance")
        rule.waitForIdle()
        rule.onNodeWithTag("total_balance").assertTextEquals("874,50 ₼")

        // 4. Tarixçə – iki əməliyyat görünür; redaktə et
        rule.onNodeWithTag("tab_history").performClick()
        waitForText("Bravo")
        rule.onNodeWithText("Bravo").performClick()
        waitFor("tx_amount")
        rule.onNodeWithTag("tx_amount").performTextClearance()
        rule.onNodeWithTag("tx_amount").performTextInput("30")
        save("tx_save")
        rule.waitForIdle()

        // 5. Silmə təsdiq tələb edir
        waitForText("−30,00 ₼")
        waitNoSnackbar()
        rule.onNodeWithText("Bravo").performClick()
        waitFor("tx_delete")
        rule.onNodeWithTag("tx_delete").performClick()
        waitForText("Əməliyyat silinsin?")
        rule.onNodeWithText("Sil").performClick()
        rule.waitForIdle()

        // 6. Ana səhifə: balans = 100 + 800
        rule.onNodeWithTag("tab_home").performClick()
        waitFor("total_balance")
        rule.waitForIdle()
        rule.onNodeWithTag("total_balance").assertTextEquals("900,00 ₼")

        // 7. Statistika və Hesabım ekranları açılır
        rule.onNodeWithTag("tab_stats").performClick()
        waitForText("Gəlir və xərc müqayisəsi")
        rule.onNodeWithTag("tab_account").performClick()
        waitForText("Pul kisələri")

        // 8. Ortadakı + düyməsi menyu açır
        rule.onNodeWithTag("fab_add").performClick()
        waitFor("sheet_debt")
        rule.onNodeWithTag("sheet_debt").performClick()
        waitFor("debt_person")
        rule.onNodeWithTag("debt_person").performTextInput("Elvin")
        rule.onNodeWithTag("debt_amount").performTextInput("50")
        save("debt_save")
        rule.waitForIdle()
        waitFor("tab_home")
        rule.onNodeWithTag("tab_home").performClick()
        waitFor("total_balance")
        rule.waitForIdle()
        // Borc vermək nağd pulu azaldır, xalis qalıq dəyişmir
        rule.onNodeWithTag("total_balance").assertTextEquals("850,00 ₼")
        rule.onNodeWithTag("net_worth").assertTextEquals("900,00 ₼")
    }
}
