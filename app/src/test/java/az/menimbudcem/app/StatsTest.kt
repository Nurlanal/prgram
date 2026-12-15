package az.menimbudcem.app

import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Stats
import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class StatsTest {
    private val today = LocalDate.of(2026, 12, 15) // çərşənbə axşamı
    private val ledger = Ledger(
        wallets = testWallets, categories = testCategories,
        transactions = listOf(
            expense(1_000, at(2026, 12, 15)),
            expense(2_000, at(2026, 12, 14)),
            expense(4_000, at(2026, 12, 8)),         // 7 gündən kənar
            expense(8_000, at(2026, 11, 20), C_FOOD),
            income(100_000, at(2026, 12, 1)),
            income(50_000, at(2026, 11, 1)),
            transfer(30_000, at(2026, 12, 15)),     // statistikaya düşmür
        ),
    )

    @Test fun `daily expenses for last 7 days`() {
        val d = Stats.dailyExpenses(ledger, today, 7, BAKU)
        assertEquals(7, d.size)
        assertEquals(1_000, d.last().value)
        assertEquals(2_000, d[5].value)
        assertEquals(3_000, d.sumOf { it.value })
    }

    @Test fun `weekly expenses start on Monday`() {
        val w = Stats.weeklyExpenses(ledger, today, 4, BAKU)
        assertEquals(4, w.size)
        assertEquals(3_000, w[3].value)  // 14-15 dekabr (həftə 14.12-dən)
        assertEquals(4_000, w[2].value)  // 8 dekabr
        assertEquals("14.12", w[3].label)
    }

    @Test fun `monthly expenses and income vs expense`() {
        val m = Stats.monthlyExpenses(ledger, today, 3, BAKU)
        assertEquals(listOf(0L, 8_000L, 7_000L), m.map { it.value })
        val c = Stats.incomeVsExpense(ledger, today, 2, BAKU)
        assertEquals(50_000, c[0].income); assertEquals(8_000, c[0].expense)
        assertEquals(100_000, c[1].income); assertEquals(7_000, c[1].expense)
    }

    @Test fun `category breakdown shares sum to one`() {
        val from = at(2026, 11, 1, 0); val to = at(2027, 1, 1, 0)
        val s = Stats.categoryBreakdown(ledger, from, to)
        assertEquals(C_FOOD, s[0].categoryId)     // 80 AZN
        assertEquals(C_MARKET, s[1].categoryId)   // 70 AZN
        assertEquals(1f, s.sumOf { it.share.toDouble() }.toFloat(), 0.0001f)
    }
}
