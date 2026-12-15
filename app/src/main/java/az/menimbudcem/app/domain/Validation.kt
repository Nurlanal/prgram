package az.menimbudcem.app.domain

import az.menimbudcem.app.data.model.TxType

/** Formaların yoxlanılması. Səhv mesajları Azərbaycan dilindədir. */
object Validation {
    const val MAX_TEXT = 120
    const val MAX_NOTE = 500

    sealed interface AmountResult {
        data class Ok(val minor: Long) : AmountResult
        data class Error(val message: String) : AmountResult
    }

    fun amount(input: String): AmountResult {
        val t = input.trim()
        if (t.isEmpty()) return AmountResult.Error("Məbləği daxil edin")
        if (t.startsWith("-") || t.startsWith("−")) return AmountResult.Error("Mənfi məbləğ qəbul edilmir")
        val v = Money.parse(t) ?: return AmountResult.Error("Məbləğ düzgün deyil (məs: 12,50)")
        if (v <= 0L) return AmountResult.Error("Məbləğ sıfırdan böyük olmalıdır")
        return AmountResult.Ok(v)
    }

    /** Əməliyyatın saxlanılmadan əvvəl yoxlanılması. Səhv yoxdursa null qaytarır. */
    fun transaction(
        type: TxType,
        amount: Long,
        walletId: Long?,
        toWalletId: Long?,
        categoryId: Long?,
        title: String,
        note: String,
    ): String? {
        if (amount <= 0) return "Məbləğ sıfırdan böyük olmalıdır"
        if (amount > Money.MAX_MINOR) return "Məbləğ çox böyükdür"
        if (walletId == null) return "Hesab seçin"
        if (title.length > MAX_TEXT) return "Ad çox uzundur"
        if (note.length > MAX_NOTE) return "Qeyd çox uzundur"
        return when (type) {
            TxType.TRANSFER -> when {
                toWalletId == null -> "Pulun köçürüləcəyi hesabı seçin"
                toWalletId == walletId -> "Eyni hesaba köçürmə etmək olmaz"
                else -> null
            }
            else -> if (categoryId == null) "Kateqoriya seçin" else null
        }
    }

    fun debtPayment(amount: Long, remaining: Long): String? = when {
        amount <= 0 -> "Məbləğ sıfırdan böyük olmalıdır"
        remaining <= 0 -> "Bu borc artıq tam bağlanıb"
        amount > remaining -> "Ödəniş qalan borcdan (${Money.format(remaining)}) çox ola bilməz"
        else -> null
    }

    fun pin(pin: String): String? = when {
        pin.length !in 4..6 -> "PIN 4-6 rəqəmdən ibarət olmalıdır"
        !pin.all { it.isDigit() } -> "PIN yalnız rəqəmlərdən ibarət olmalıdır"
        else -> null
    }
}
