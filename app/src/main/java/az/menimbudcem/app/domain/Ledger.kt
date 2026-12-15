package az.menimbudcem.app.domain

import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtDirection
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.data.model.Wallet

/** Verilənlər bazasındakı bütün məlumatların bir anlıq görüntüsü. */
data class Ledger(
    val wallets: List<Wallet> = emptyList(),
    val categories: List<Category> = emptyList(),
    val transactions: List<Transaction> = emptyList(),
    val debts: List<Debt> = emptyList(),
    val payments: List<DebtPayment> = emptyList(),
) {
    val categoryById: Map<Long, Category> by lazy { categories.associateBy { it.id } }
    val walletById: Map<Long, Wallet> by lazy { wallets.associateBy { it.id } }
    val paymentsByDebt: Map<Long, List<DebtPayment>> by lazy { payments.groupBy { it.debtId } }
}

/** Bir hesabdakı (pul kisəsindəki) pul hərəkəti. */
data class Movement(val walletId: Long, val delta: Long, val time: Long)

/**
 * Balans hesablamalarının yeganə mənbəyi.
 *
 * Qaydalar:
 *  - Balans = başlanğıc balanslar + gəlirlər − xərclər ± borc hərəkətləri.
 *  - Köçürmə bir hesabdan çıxır, digərinə girir: ümumi balans dəyişmir.
 *  - Borc yalnız borc cədvəlində saxlanılır (gəlir/xərc kimi yox), ona görə
 *    balansda iki dəfə hesablanmır və gəlir/xərc statistikasına düşmür.
 *    Borc vermək (LENT) pulu azaldır, onun qaytarılması artırır;
 *    borc almaq (BORROWED) pulu artırır, onun ödənilməsi azaldır.
 */
object BalanceCalculator {

    fun movements(ledger: Ledger): List<Movement> {
        val out = ArrayList<Movement>(ledger.transactions.size * 2 + ledger.debts.size + ledger.payments.size)
        for (t in ledger.transactions) {
            when (t.type) {
                TxType.INCOME -> out += Movement(t.walletId, t.amount, t.dateTime)
                TxType.EXPENSE -> out += Movement(t.walletId, -t.amount, t.dateTime)
                TxType.TRANSFER -> {
                    out += Movement(t.walletId, -t.amount, t.dateTime)
                    t.toWalletId?.let { out += Movement(it, t.amount, t.dateTime) }
                }
            }
        }
        for (d in ledger.debts) {
            if (!d.affectsBalance) continue
            val sign = if (d.direction == DebtDirection.LENT) -1 else 1
            out += Movement(d.walletId, sign * d.amount, d.date)
        }
        val debtById = ledger.debts.associateBy { it.id }
        for (p in ledger.payments) {
            val debt = debtById[p.debtId] ?: continue
            val sign = if (debt.direction == DebtDirection.LENT) 1 else -1
            out += Movement(p.walletId, sign * p.amount, p.date)
        }
        return out
    }

    fun initialTotal(ledger: Ledger): Long = ledger.wallets.sumOf { it.initialBalance }

    /** Ümumi balans (bütün hesablar üzrə). */
    fun totalBalance(ledger: Ledger): Long = initialTotal(ledger) + movements(ledger).sumOf { it.delta }

    /** Verilmiş andan ƏVVƏLKİ bütün hərəkətlər nəzərə alınmaqla balans (time < [beforeMillis]). */
    fun balanceBefore(ledger: Ledger, beforeMillis: Long): Long =
        initialTotal(ledger) + movements(ledger).filter { it.time < beforeMillis }.sumOf { it.delta }

    fun walletBalance(ledger: Ledger, walletId: Long): Long {
        val initial = ledger.wallets.firstOrNull { it.id == walletId }?.initialBalance ?: 0L
        return initial + movements(ledger).filter { it.walletId == walletId }.sumOf { it.delta }
    }

    fun walletBalances(ledger: Ledger): Map<Long, Long> {
        val result = ledger.wallets.associate { it.id to it.initialBalance }.toMutableMap()
        for (m in movements(ledger)) result[m.walletId] = (result[m.walletId] ?: 0L) + m.delta
        return result
    }

    /** [from, to) aralığında gəlirlərin cəmi. */
    fun income(ledger: Ledger, from: Long, to: Long): Long =
        ledger.transactions.filter { it.type == TxType.INCOME && it.dateTime >= from && it.dateTime < to }.sumOf { it.amount }

    /** [from, to) aralığında xərclərin cəmi. */
    fun expense(ledger: Ledger, from: Long, to: Long): Long =
        ledger.transactions.filter { it.type == TxType.EXPENSE && it.dateTime >= from && it.dateTime < to }.sumOf { it.amount }

    fun totalIncome(ledger: Ledger): Long = ledger.transactions.filter { it.type == TxType.INCOME }.sumOf { it.amount }
    fun totalExpense(ledger: Ledger): Long = ledger.transactions.filter { it.type == TxType.EXPENSE }.sumOf { it.amount }

    fun paidAmount(ledger: Ledger, debtId: Long): Long = ledger.paymentsByDebt[debtId].orEmpty().sumOf { it.amount }

    fun remaining(ledger: Ledger, debt: Debt): Long = (debt.amount - paidAmount(ledger, debt.id)).coerceAtLeast(0)

    fun isClosed(ledger: Ledger, debt: Debt): Boolean = remaining(ledger, debt) == 0L

    /** Mənə qaytarılmalı olan ümumi məbləğ. */
    fun receivables(ledger: Ledger): Long =
        ledger.debts.filter { it.direction == DebtDirection.LENT }.sumOf { remaining(ledger, it) }

    /** Mənim qaytarmalı olduğum ümumi məbləğ. */
    fun payables(ledger: Ledger): Long =
        ledger.debts.filter { it.direction == DebtDirection.BORROWED }.sumOf { remaining(ledger, it) }

    /** Xalis qalıq: əldəki pul + mənə olan borclar − mənim borclarım. */
    fun netWorth(ledger: Ledger): Long = totalBalance(ledger) + receivables(ledger) - payables(ledger)
}

/** Ana səhifə üçün yekun rəqəmlər. */
data class DashboardSummary(
    val totalBalance: Long,
    val todayIncome: Long,
    val todayExpense: Long,
    val monthIncome: Long,
    val monthExpense: Long,
    val netWorth: Long,
    val receivables: Long,
    val payables: Long,
)

/** Seçilmiş günün hesabatı. */
data class DailyReport(
    val openingBalance: Long,
    val income: Long,
    val expense: Long,
    val debtFlow: Long,
    val transferCount: Int,
    val closingBalance: Long,
    val expensesByCategory: List<Pair<Long?, Long>>,
    val transactions: List<Transaction>,
)

object Reports {
    fun dashboard(ledger: Ledger, today: java.time.LocalDate, zone: java.time.ZoneId = Dates.zone): DashboardSummary {
        val dayFrom = Dates.startOfDay(today, zone)
        val dayTo = Dates.endOfDayExclusive(today, zone)
        val month = Dates.monthRange(java.time.YearMonth.from(today), zone)
        return DashboardSummary(
            totalBalance = BalanceCalculator.totalBalance(ledger),
            todayIncome = BalanceCalculator.income(ledger, dayFrom, dayTo),
            todayExpense = BalanceCalculator.expense(ledger, dayFrom, dayTo),
            monthIncome = BalanceCalculator.income(ledger, month.first, month.last + 1),
            monthExpense = BalanceCalculator.expense(ledger, month.first, month.last + 1),
            netWorth = BalanceCalculator.netWorth(ledger),
            receivables = BalanceCalculator.receivables(ledger),
            payables = BalanceCalculator.payables(ledger),
        )
    }

    fun daily(ledger: Ledger, date: java.time.LocalDate, zone: java.time.ZoneId = Dates.zone): DailyReport {
        val from = Dates.startOfDay(date, zone)
        val to = Dates.endOfDayExclusive(date, zone)
        val opening = BalanceCalculator.balanceBefore(ledger, from)
        val closing = BalanceCalculator.balanceBefore(ledger, to)
        val dayTx = ledger.transactions.filter { it.dateTime in from until to }.sortedByDescending { it.dateTime }
        val income = dayTx.filter { it.type == TxType.INCOME }.sumOf { it.amount }
        val expense = dayTx.filter { it.type == TxType.EXPENSE }.sumOf { it.amount }
        val byCat = dayTx.filter { it.type == TxType.EXPENSE }
            .groupBy { it.categoryId }
            .map { (k, v) -> k to v.sumOf { it.amount } }
            .sortedByDescending { it.second }
        return DailyReport(
            openingBalance = opening,
            income = income,
            expense = expense,
            debtFlow = closing - opening - income + expense,
            transferCount = dayTx.count { it.type == TxType.TRANSFER },
            closingBalance = closing,
            expensesByCategory = byCat,
            transactions = dayTx,
        )
    }
}
