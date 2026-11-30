package az.qiymetcap.importer

import java.io.InputStream
import java.nio.charset.Charset

/** CSV / TXT (Excel-dən "CSV" kimi saxlanılmış) faylları. */
object CsvReader {
    fun read(input: InputStream): RawSheet {
        val bytes = input.readBytes()
        if (bytes.isEmpty()) throw ImportException("Fayl boşdur")
        var text = decode(bytes)
        if (text.startsWith("\uFEFF")) text = text.substring(1)
        if (text.trimStart().startsWith("<")) {
            throw ImportException("Fayl formatı tanınmadı. Faylı Excel-də .xlsx kimi yadda saxlayın.")
        }
        val lines = text.split("\r\n", "\n", "\r")
        val delimiter = detectDelimiter(lines.take(20))
        val rows = ArrayList<RawRow>()
        lines.forEachIndexed { i, line ->
            if (line.isNotBlank()) {
                rows.add(RawRow(i, splitLine(line, delimiter).map { RawCell(it.trim()) }))
            }
        }
        if (rows.isEmpty()) throw ImportException("Faylda məlumat tapılmadı")
        return RawSheet("CSV", rows, "CSV")
    }

    private fun decode(bytes: ByteArray): String {
        val utf8 = String(bytes, Charsets.UTF_8)
        return if (utf8.contains('\uFFFD')) String(bytes, Charset.forName("windows-1254")) else utf8
    }

    private fun detectDelimiter(lines: List<String>): Char {
        val candidates = listOf(';', '\t', ',', '|')
        return candidates.maxByOrNull { d -> lines.sumOf { l -> l.count { it == d } } } ?: ';'
    }

    fun splitLine(line: String, d: Char): List<String> {
        val out = ArrayList<String>()
        val sb = StringBuilder()
        var quoted = false
        var i = 0
        while (i < line.length) {
            val ch = line[i]
            when {
                quoted && ch == '"' && i + 1 < line.length && line[i + 1] == '"' -> { sb.append('"'); i++ }
                ch == '"' -> quoted = !quoted
                ch == d && !quoted -> { out.add(sb.toString()); sb.setLength(0) }
                else -> sb.append(ch)
            }
            i++
        }
        out.add(sb.toString())
        return out
    }
}
