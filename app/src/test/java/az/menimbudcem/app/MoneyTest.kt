package az.menimbudcem.app

import az.menimbudcem.app.domain.Money
import az.menimbudcem.app.domain.Validation
import org.junit.Assert.*
import org.junit.Test

class MoneyTest {
    @Test fun `format uses AZN with space grouping and comma decimals`() {
        assertEquals("0,00 ₼", Money.format(0))
        assertEquals("8,00 ₼", Money.format(800))
        assertEquals("800,00 ₼", Money.format(80000))
        assertEquals("1 234,56 ₼", Money.format(123456))
        assertEquals("1 000 000,05 ₼", Money.format(100000005))
        assertEquals("−12,30 ₼", Money.format(-1230))
        assertEquals("+5,00 ₼", Money.format(500, signed = true))
        assertEquals("12,30", Money.format(1230, withSymbol = false))
    }

    @Test fun `parse accepts comma, dot and spaces`() {
        assertEquals(1200L, Money.parse("12"))
        assertEquals(1250L, Money.parse("12,5"))
        assertEquals(1250L, Money.parse("12.50"))
        assertEquals(125075L, Money.parse("1 250,75"))
        assertEquals(1200L, Money.parse("12,"))
        assertEquals(1L, Money.parse("0,01"))
    }

    @Test fun `parse rejects invalid input`() {
        assertNull(Money.parse(""))
        assertNull(Money.parse("abc"))
        assertNull(Money.parse("12,345"))
        assertNull(Money.parse("-5"))
        assertNull(Money.parse("1.2.3"))
        assertNull(Money.parse("999999999999"))
    }

    @Test fun `toInput round trips`() {
        for (v in listOf(1L, 99L, 100L, 1250L, 125075L)) assertEquals(v, Money.parse(Money.toInput(v)))
        assertEquals("12", Money.toInput(1200))
        assertEquals("12,05", Money.toInput(1205))
    }

    @Test fun `zero and negative amounts are rejected`() {
        assertTrue(Validation.amount("0") is Validation.AmountResult.Error)
        assertTrue(Validation.amount("0,00") is Validation.AmountResult.Error)
        assertTrue(Validation.amount("-10") is Validation.AmountResult.Error)
        assertTrue(Validation.amount("") is Validation.AmountResult.Error)
        assertEquals(Validation.AmountResult.Ok(1050), Validation.amount("10,50"))
    }
}
