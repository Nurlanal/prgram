package az.sayim.barkod.excel

import java.io.File

/** CSV / TXT import (ayırıcı avtomatik: ; , TAB). */
class CsvReader(private val file: File) : SpreadsheetReader {
    override fun read(onRow: (rowIndex: Int, cells: List<Cell>) -> Boolean) {
        file.bufferedReader(Charsets.UTF_8).use { br ->
            var first = true
            var sep = ';'
            var idx = 0
            while (true) {
                var line = br.readLine() ?: break
                if (first) {
                    line = line.removePrefix("﻿")
                    sep = listOf(';', '\t', ',').maxByOrNull { c -> line.count { it == c } } ?: ';'
                    first = false
                }
                // Dırnaq daxilində sətir keçidi
                while (line.count { it == '"' } % 2 == 1) {
                    val next = br.readLine() ?: break
                    line += "\n" + next
                }
                val cells = split(line, sep).map { Cell(it.trim()) }
                if (cells.any { it.text.isNotBlank() }) if (!onRow(idx, cells)) break
                idx++
            }
        }
    }

    private fun split(line: String, sep: Char): List<String> {
        val out = ArrayList<String>()
        val sb = StringBuilder()
        var q = false
        var i = 0
        while (i < line.length) {
            val ch = line[i]
            when {
                q && ch == '"' && i + 1 < line.length && line[i + 1] == '"' -> { sb.append('"'); i++ }
                ch == '"' -> q = !q
                !q && ch == sep -> { out += sb.toString(); sb.setLength(0) }
                else -> sb.append(ch)
            }
            i++
        }
        out += sb.toString()
        return out
    }
}
