package az.menimbudcem.app.data.backup

import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.domain.Dates
import az.menimbudcem.app.domain.Ledger
import az.menimbudcem.app.domain.Money

/** Əməliyyatları Excel-də açıla bilən CSV formatına çevirir (UTF-8, BOM ilə). */
object CsvExporter {
    private val header = listOf("Tarix", "Saat", "Növ", "Məbləğ (AZN)", "Kateqoriya", "Hesab", "Hara hesaba", "Ad / Yer", "Qeyd")

    fun typeLabel(t: TxType) = when (t) {
        TxType.INCOME -> "Gəlir"
        TxType.EXPENSE -> "Xərc"
        TxType.TRANSFER -> "Köçürmə"
    }

    fun export(ledger: Ledger): String {
        val sb = StringBuilder("﻿")
        sb.append(header.joinToString(",") { escape(it) }).append("\r\n")
        for (t in ledger.transactions.sortedBy { it.dateTime }) {
            val amount = Money.format(t.amount, withSymbol = false).replace(" ", "").replace(',', '.')
            val row = listOf(
                Dates.formatCsvDate(t.dateTime),
                Dates.formatTime(t.dateTime),
                typeLabel(t.type),
                if (t.type == TxType.EXPENSE) "-$amount" else amount,
                t.categoryId?.let { ledger.categoryById[it]?.name }.orEmpty(),
                ledger.walletById[t.walletId]?.name.orEmpty(),
                t.toWalletId?.let { ledger.walletById[it]?.name }.orEmpty(),
                t.title,
                t.note,
            )
            sb.append(row.joinToString(",") { escape(it) }).append("\r\n")
        }
        return sb.toString()
    }

    fun escape(v: String): String {
        // Excel formul inyeksiyasının qarşısını alırıq.
        val safe = if (v.isNotEmpty() && v[0] in "=+@" ) "'$v" else v
        return if (safe.any { it == ',' || it == '"' || it == '\n' || it == '\r' || it == ';' }) {
            "\"" + safe.replace("\"", "\"\"") + "\""
        } else safe
    }
}
