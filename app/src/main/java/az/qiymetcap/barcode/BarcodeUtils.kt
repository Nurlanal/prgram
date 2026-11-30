package az.qiymetcap.barcode

object BarcodeUtils {

    fun isDigits(s: String) = s.isNotEmpty() && s.all { it in '0'..'9' }

    /** GS1 mod-10 yoxlaması (EAN-8, EAN-13, UPC-A, ITF-14). Son rəqəm yoxlama rəqəmidir. */
    fun gs1CheckOk(code: String): Boolean {
        if (!isDigits(code) || code.length < 2) return false
        var sum = 0
        val body = code.dropLast(1)
        for (i in body.indices) {
            val d = body[body.length - 1 - i] - '0'
            sum += if (i % 2 == 0) d * 3 else d
        }
        val check = (10 - sum % 10) % 10
        return check == code.last() - '0'
    }

    fun isEan13(s: String) = s.length == 13 && gs1CheckOk(s)
    fun isEan8(s: String) = s.length == 8 && gs1CheckOk(s)
    fun isUpcA(s: String) = s.length == 12 && gs1CheckOk(s)

    /** UPC-E (8 rəqəm, 0/1 ilə başlayan) → UPC-A (12 rəqəm). */
    fun upcEtoUpcA(upce: String): String? {
        if (upce.length != 8 || !isDigits(upce) || (upce[0] != '0' && upce[0] != '1')) return null
        val ns = upce[0]
        val d = upce.substring(1, 7)
        val check = upce[7]
        val manufacturerProduct = when (d[5]) {
            '0', '1', '2' -> "${d[0]}${d[1]}${d[5]}0000${d[2]}${d[3]}${d[4]}"
            '3' -> "${d[0]}${d[1]}${d[2]}00000${d[3]}${d[4]}"
            '4' -> "${d[0]}${d[1]}${d[2]}${d[3]}00000${d[4]}"
            else -> "${d[0]}${d[1]}${d[2]}${d[3]}${d[4]}0000${d[5]}"
        }
        val upca = "$ns$manufacturerProduct$check"
        return if (isUpcA(upca)) upca else null
    }

    /** Skan edilmiş kod üçün bazada yoxlanılacaq variantlar. */
    fun lookupCandidates(raw: String): List<String> {
        val code = raw.trim()
        val out = LinkedHashSet<String>()
        out.add(code)
        if (isDigits(code)) {
            when (code.length) {
                12 -> out.add("0$code")
                13 -> if (code.startsWith("0")) out.add(code.substring(1))
                8 -> upcEtoUpcA(code)?.let { out.add(it); out.add("0$it") }
            }
            // Excel-də rəqəm kimi saxlanılıb öndəki sıfırları itmiş kodlar
            val stripped = code.trimStart('0')
            if (stripped.isNotEmpty() && stripped != code) out.add(stripped)
        }
        return out.toList()
    }

    /**
     * Excel-də rəqəm kimi saxlanılan barkodun itmiş öndəki sıfırını bərpa edir
     * (yalnız yoxlama rəqəmi düzgün alınarsa).
     */
    fun restoreLeadingZero(code: String): String {
        if (!isDigits(code)) return code
        return when (code.length) {
            12 -> if (!isUpcA(code) && isEan13("0$code")) "0$code" else code
            11 -> if (isUpcA("0$code")) "0$code" else code
            7 -> if (isEan8("0$code")) "0$code" else code
            else -> code
        }
    }

    enum class LabelFormat { EAN_13, EAN_8, UPC_A, CODE_128 }

    /** Etiketdə çap ediləcək barkod formatını seçir. */
    fun labelFormat(code: String, preference: String): LabelFormat? {
        if (code.isEmpty()) return null
        val ascii = code.all { it.code in 32..126 }
        return when (preference) {
            "CODE128" -> if (ascii) LabelFormat.CODE_128 else null
            "EAN13" -> when {
                isEan13(code) -> LabelFormat.EAN_13
                isUpcA(code) -> LabelFormat.UPC_A
                isEan8(code) -> LabelFormat.EAN_8
                ascii -> LabelFormat.CODE_128
                else -> null
            }
            else -> when {
                isEan13(code) -> LabelFormat.EAN_13
                isEan8(code) -> LabelFormat.EAN_8
                isUpcA(code) -> LabelFormat.UPC_A
                ascii && code.length <= 40 -> LabelFormat.CODE_128
                else -> null
            }
        }
    }
}
