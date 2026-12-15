package az.menimbudcem.app

import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtDirection
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.domain.BalanceCalculator as BC
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Reports
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class BalanceCalculatorTest {
    private val base = Ledger(wallets = testWallets, categories = testCategories)

    @Test fun `empty ledger balance equals initial balances`() {
        assertEquals(60_000, BC.totalBalance(base))
        assertEquals(10_000, BC.walletBalance(base, CASH))
        assertEquals(50_000, BC.walletBalance(base, CARD))
        assertEquals(60_000, BC.netWorth(base))
    }

    @Test fun `balance = initial + incomes - expenses`() {
        val l = base.copy(transactions = listOf(
            income(80_000, at(2026, 12, 1)),        // Maaş 800
            income(10_000, at(2026, 12, 2)),        // Əlavə iş 100
            expense(2_550, at(2026, 12, 3)),         // 25,50
            expense(1_000, at(2026, 12, 3), C_FOOD, CARD),
        ))
        assertEquals(60_000 + 90_000 - 3_550, BC.totalBalance(l))
        assertEquals(10_000 + 90_000 - 2_550, BC.walletBalance(l, CASH))
        assertEquals(50_000 - 1_000, BC.walletBalance(l, CARD))
        assertEquals(90_000, BC.totalIncome(l))
        assertEquals(3_550, BC.totalExpense(l))
    }

    @Test fun `transfer moves money between wallets but does not change total`() {
        val before = base.copy(transactions = listOf(expense(500, at(2026, 12, 1))))
        val after = before.copy(transactions = before.transactions + transfer(20_000, at(2026, 12, 2)))
        assertEquals(BC.totalBalance(before), BC.totalBalance(after))
        assertEquals(BC.walletBalance(before, CASH) + 20_000, BC.walletBalance(after, CASH))
        assertEquals(BC.walletBalance(before, CARD) - 20_000, BC.walletBalance(after, CARD))
        // Köçürmə gəlir/xərc statistikasına düşmür
        assertEquals(BC.totalExpense(before), BC.totalExpense(after))
        assertEquals(BC.totalIncome(before), BC.totalIncome(after))
    }

    @Test fun `editing or deleting a transaction is reflected in balance`() {
        val e = expense(3_000, at(2026, 12, 5))
        val l = base.copy(transactions = listOf(e))
        assertEquals(57_000, BC.totalBalance(l))
        val edited = l.copy(transactions = listOf(e.copy(amount = 1_000)))
        assertEquals(59_000, BC.totalBalance(edited))
        val deleted = l.copy(transactions = emptyList())
        assertEquals(60_000, BC.totalBalance(deleted))
    }

    @Test fun `lent debt reduces cash, repayments restore it, never double counted`() {
        val debt = Debt(id = 1, personName = "Əli", direction = DebtDirection.LENT, amount = 20_000, walletId = CASH, date = at(2026, 12, 1))
        val l = base.copy(debts = listOf(debt))
        assertEquals(40_000, BC.totalBalance(l))        // 600 - 200 nağd
        assertEquals(20_000, BC.receivables(l))
        assertEquals(60_000, BC.netWorth(l))           // xalis vəziyyət dəyişmir
        assertEquals(0, BC.totalExpense(l))            // borc xərc deyil

        val partial = l.copy(payments = listOf(DebtPayment(id = 1, debtId = 1, amount = 5_000, walletId = CASH, date = at(2026, 12, 3))))
        assertEquals(45_000, BC.totalBalance(partial))
        assertEquals(15_000, BC.receivables(partial))
        assertEquals(60_000, BC.netWorth(partial))
        assertEquals(0, BC.totalIncome(partial))       // qaytarılma gəlir deyil

        val full = partial.copy(payments = partial.payments + DebtPayment(id = 2, debtId = 1, amount = 15_000, walletId = CARD, date = at(2026, 12, 4)))
        assertEquals(60_000, BC.totalBalance(full))
        assertEquals(0, BC.receivables(full))
        assertTrue(BC.isClosed(full, debt))
    }

    @Test fun `borrowed debt increases cash and payments decrease it`() {
        val debt = Debt(id = 2, personName = "Vüqar", direction = DebtDirection.BORROWED, amount = 30_000, walletId = CARD, date = at(2026, 12, 1))
        val l = base.copy(debts = listOf(debt), payments = listOf(DebtPayment(id = 5, debtId = 2, amount = 10_000, walletId = CARD, date = at(2026, 12, 2))))
        assertEquals(60_000 + 30_000 - 10_000, BC.totalBalance(l))
        assertEquals(20_000, BC.payables(l))
        assertEquals(60_000, BC.netWorth(l))
    }

    @Test fun `old debt that does not affect balance only changes net worth`() {
        val debt = Debt(id = 3, personName = "Köhnə", direction = DebtDirection.LENT, amount = 10_000, walletId = CASH, date = at(2026, 1, 1), affectsBalance = false)
        val l = base.copy(debts = listOf(debt))
        assertEquals(60_000, BC.totalBalance(l))
        assertEquals(70_000, BC.netWorth(l))
    }

    @Test fun `dashboard today and month figures`() {
        val today = LocalDate.of(2026, 12, 15)
        val l = base.copy(transactions = listOf(
            income(80_000, at(2026, 12, 1)),
            expense(1_000, at(2026, 12, 14, 23, 59)),
            expense(2_000, at(2026, 12, 15, 0, 0)),
            expense(3_000, at(2026, 12, 15, 23, 59)),
            income(5_000, at(2026, 12, 15, 9)),
            expense(9_999, at(2026, 11, 30, 23, 59)),
            expense(7_777, at(2027, 1, 1, 0, 0)),
        ))
        val s = Reports.dashboard(l, today, BAKU)
        assertEquals(5_000, s.todayIncome)
        assertEquals(5_000, s.todayExpense)
        assertEquals(85_000, s.monthIncome)
        assertEquals(6_000, s.monthExpense)
        assertEquals(BC.totalBalance(l), s.totalBalance)
    }

    @Test fun `daily report opening plus flows equals closing`() {
        val debt = Debt(id = 9, personName = "X", direction = DebtDirection.LENT, amount = 1_000, walletId = CASH, date = at(2026, 12, 10, 15))
        val l = base.copy(
            transactions = listOf(
                income(80_000, at(2026, 12, 9)),
                expense(2_500, at(2026, 12, 10, 8), C_FOOD),
                expense(4_000, at(2026, 12, 10, 18), C_MARKET),
                expense(500, at(2026, 12, 10, 19), C_FOOD),
                transfer(10_000, at(2026, 12, 10, 12)),
                expense(100, at(2026, 12, 11)),
            ),
            debts = listOf(debt),
        )
        val r = Reports.daily(l, LocalDate.of(2026, 12, 10), BAKU)
        assertEquals(140_000, r.openingBalance)
        assertEquals(0, r.income)
        assertEquals(7_000, r.expense)
        assertEquals(-1_000, r.debtFlow)
        assertEquals(1, r.transferCount)
        assertEquals(140_000 - 7_000 - 1_000, r.closingBalance)
        assertEquals(listOf<Pair<Long?, Long>>(C_MARKET to 4_000L, C_FOOD to 3_000L), r.expensesByCategory)
        assertEquals(4, r.transactions.size) // 3 xərc + 1 köçürmə
    }
}
