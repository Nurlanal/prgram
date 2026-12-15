package az.menimbudcem.app

import az.menimbudcem.app.data.model.*
import az.menimbudcem.app.domain.Dates
import java.time.LocalDateTime
import java.time.ZoneId

val BAKU: ZoneId = ZoneId.of("Asia/Baku")

fun at(y: Int, m: Int, d: Int, h: Int = 12, min: Int = 0): Long = Dates.toMillis(LocalDateTime.of(y, m, d, h, min), BAKU)

const val CASH = 1L
const val CARD = 2L
const val C_MARKET = 10L
const val C_FOOD = 11L
const val C_SALARY = 20L

val testWallets = listOf(
    Wallet(id = CASH, name = "Nağd pul", type = WalletType.CASH, initialBalance = 10_000), // 100 AZN
    Wallet(id = CARD, name = "Kart", type = WalletType.CARD, initialBalance = 50_000),     // 500 AZN
)
val testCategories = listOf(
    Category(id = C_MARKET, name = "Market", type = CategoryType.EXPENSE, iconKey = "cart", color = 0),
    Category(id = C_FOOD, name = "Yemək", type = CategoryType.EXPENSE, iconKey = "restaurant", color = 0),
    Category(id = C_SALARY, name = "Maaş", type = CategoryType.INCOME, iconKey = "salary", color = 0),
)

private var seq = 100L
fun income(amount: Long, time: Long, wallet: Long = CASH) =
    Transaction(id = seq++, type = TxType.INCOME, amount = amount, categoryId = C_SALARY, walletId = wallet, dateTime = time)
fun expense(amount: Long, time: Long, cat: Long = C_MARKET, wallet: Long = CASH) =
    Transaction(id = seq++, type = TxType.EXPENSE, amount = amount, categoryId = cat, walletId = wallet, dateTime = time)
fun transfer(amount: Long, time: Long, from: Long = CARD, to: Long = CASH) =
    Transaction(id = seq++, type = TxType.TRANSFER, amount = amount, walletId = from, toWalletId = to, dateTime = time)
