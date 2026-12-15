package az.menimbudcem.app

import az.menimbudcem.app.data.backup.BackupData
import az.menimbudcem.app.data.backup.CsvExporter
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Validation
import az.menimbudcem.app.security.PinHasher
import org.junit.Assert.*
import org.junit.Test

class ValidationAndSecurityTest {
    @Test fun `transaction validation`() {
        assertNotNull(Validation.transaction(TxType.EXPENSE, 0, CASH, null, C_MARKET, "", ""))
        assertNotNull(Validation.transaction(TxType.EXPENSE, -5, CASH, null, C_MARKET, "", ""))
        assertNotNull(Validation.transaction(TxType.EXPENSE, 100, CASH, null, null, "", ""))
        assertNotNull(Validation.transaction(TxType.TRANSFER, 100, CASH, CASH, null, "", ""))
        assertNotNull(Validation.transaction(TxType.TRANSFER, 100, CASH, null, null, "", ""))
        assertNull(Validation.transaction(TxType.TRANSFER, 100, CASH, CARD, null, "", ""))
        assertNull(Validation.transaction(TxType.INCOME, 100, CASH, null, C_SALARY, "Maaş", ""))
    }

    @Test fun `debt payment cannot exceed remaining`() {
        assertNull(Validation.debtPayment(500, 500))
        assertNotNull(Validation.debtPayment(501, 500))
        assertNotNull(Validation.debtPayment(0, 500))
        assertNotNull(Validation.debtPayment(10, 0))
    }

    @Test fun `pin hashing verifies only the right pin`() {
        assertNull(Validation.pin("1234")); assertNull(Validation.pin("123456"))
        assertNotNull(Validation.pin("123")); assertNotNull(Validation.pin("12a4"))
        val salt = PinHasher.newSalt()
        val h = PinHasher.hash("4321", salt)
        assertTrue(PinHasher.verify("4321", salt, h))
        assertFalse(PinHasher.verify("1234", salt, h))
        assertNotEquals(h, PinHasher.hash("4321", PinHasher.newSalt()))
    }

    @Test fun `backup json round trip and validation`() {
        val data = BackupData(
            wallets = testWallets, categories = testCategories,
            transactions = listOf(income(1000, at(2026, 12, 1)), expense(250, at(2026, 12, 2)), transfer(100, at(2026, 12, 3))),
            debts = emptyList(), debtPayments = emptyList(),
        )
        val text = BackupData.encode(data)
        val back = BackupData.decode(text)
        assertEquals(data, back)
        assertNull(back!!.validate())
        assertNull(BackupData.decode("{ broken"))
        assertNotNull(data.copy(app = "Other").validate())
        assertNotNull(data.copy(transactions = data.transactions + expense(5, 1, wallet = 999)).validate())
    }

    @Test fun `csv export escapes values and marks expenses negative`() {
        val l = Ledger(testWallets, testCategories, listOf(
            expense(1_250, at(2026, 12, 15, 9, 30)).copy(title = "Bravo, market", note = "süd \"ən yaxşı\""),
            income(80_000, at(2026, 12, 1)).copy(title = "=cmd"),
        ))
        val csv = CsvExporter.export(l)
        assertTrue(csv.startsWith("﻿Tarix,Saat,Növ"))
        assertTrue(csv.contains("-12.50"))
        assertTrue(csv.contains("\"Bravo, market\""))
        assertTrue(csv.contains("\"süd \"\"ən yaxşı\"\"\""))
        assertTrue(csv.contains("'=cmd"))
        assertEquals(3, csv.trim().lines().size)
    }
}
