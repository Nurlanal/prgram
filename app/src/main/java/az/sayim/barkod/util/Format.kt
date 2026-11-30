package az.sayim.barkod.util

import java.text.DecimalFormat
import java.text.DecimalFormatSymbols
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object Fmt {
    private val sym = DecimalFormatSymbols(Locale.US)
    private val qtyFmt = ThreadLocal.withInitial { DecimalFormat("#,##0.###", sym) }
    private val moneyFmt = ThreadLocal.withInitial { DecimalFormat("#,##0.00", sym) }
    private val dateFmt = ThreadLocal.withInitial { SimpleDateFormat("dd.MM.yyyy", Locale.US) }
    private val dateTimeFmt = ThreadLocal.withInitial { SimpleDateFormat("dd.MM.yyyy HH:mm", Locale.US) }
    private val timeFmt = ThreadLocal.withInitial { SimpleDateFormat("HH:mm:ss", Locale.US) }
    private val fileFmt = ThreadLocal.withInitial { SimpleDateFormat("yyyyMMdd_HHmm", Locale.US) }

    fun qty(v: Double): String = qtyFmt.get()!!.format(v)
    fun money(v: Double): String = moneyFmt.get()!!.format(v)
    fun date(t: Long): String = dateFmt.get()!!.format(Date(t))
    fun dateTime(t: Long): String = dateTimeFmt.get()!!.format(Date(t))
    fun time(t: Long): String = timeFmt.get()!!.format(Date(t))
    fun fileStamp(t: Long = System.currentTimeMillis()): String = fileFmt.get()!!.format(Date(t))

    /** "1,20" / "1.20" / " 3 " -> Double */
    fun parseNumber(s: String?): Double? {
        if (s == null) return null
        var t = s.trim().replace(" ", "").replace(" ", "")
        if (t.isEmpty()) return null
        t = t.replace("₼", "").replace("AZN", "", ignoreCase = true)
        if (t.contains(',') && t.contains('.')) {
            t = if (t.lastIndexOf(',') > t.lastIndexOf('.')) t.replace(".", "").replace(',', '.') else t.replace(",", "")
        } else t = t.replace(',', '.')
        return t.toDoubleOrNull()
    }

    fun safeFileName(s: String): String =
        s.replace(Regex("[\\\\/:*?\"<>|\\s]+"), "_").trim('_').take(60).ifEmpty { "sayim" }
}

object BarcodeUtil {
    /** Skanerdən / kameradan gələn dəyəri təmizləyir (boşluq, idarəetmə simvolları, GS1 prefiksi). */
    fun normalize(raw: String): String {
        var s = raw.trim()
        if (s.startsWith("]")) { // AIM simvol identifikatoru (]E0, ]C1 ...)
            if (s.length > 3) s = s.substring(3)
        }
        val sb = StringBuilder(s.length)
        for (ch in s) if (!Character.isISOControl(ch)) sb.append(ch)
        return sb.toString().trim()
    }

    /** UPC-A (12) <-> EAN-13 (0 + 12) alternativləri. Sıfırlar heç vaxt silinmir, yalnız ehtiyat axtarışdır. */
    fun alternatives(code: String): List<String> {
        if (code.isEmpty() || !code.all { it.isDigit() }) return emptyList()
        val list = ArrayList<String>(2)
        if (code.length == 12) list += "0$code"
        if (code.length == 13 && code[0] == '0') list += code.substring(1)
        return list
    }
}
