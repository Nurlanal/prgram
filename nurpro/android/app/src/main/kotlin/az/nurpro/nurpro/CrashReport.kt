package az.nurpro.nurpro

import android.app.ActivityManager
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import java.io.File

/** Collects the report of the previous crash (Java handler file or ApplicationExitInfo). */
object CrashReport {
    const val FILE = "last_crash.txt"
    private const val PREFS = "nurpro_crash"
    private const val KEY_SEEN = "last_exit_ts"

    fun deviceInfo(): String =
        "Device: ${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT}), ABI ${Build.SUPPORTED_ABIS.joinToString()}"

    /** Returns a pending report and marks it consumed, or null. */
    fun take(context: Context): String? {
        val parts = mutableListOf<String>()
        val file = File(context.filesDir, FILE)
        if (file.exists()) {
            parts += file.readText()
            file.delete()
        }
        if (Build.VERSION.SDK_INT >= 30) {
            try { exitInfo(context)?.let { parts += it } } catch (_: Throwable) {}
        }
        return if (parts.isEmpty()) null else parts.joinToString("\n\n----------\n\n")
    }

    private fun exitInfo(context: Context): String? {
        if (Build.VERSION.SDK_INT < 30) return null
        val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        val seen = prefs.getLong(KEY_SEEN, 0L)
        val am = context.getSystemService(ActivityManager::class.java) ?: return null
        // Only the main process (the ":entry" launcher process is ignored).
        val info = am.getHistoricalProcessExitReasons(context.packageName, 0, 10)
            .firstOrNull { it.timestamp > seen && it.processName == context.packageName } ?: return null
        prefs.edit().putLong(KEY_SEEN, info.timestamp).apply()
        if (info.reason != ApplicationExitInfo.REASON_CRASH &&
            info.reason != ApplicationExitInfo.REASON_CRASH_NATIVE &&
            info.reason != ApplicationExitInfo.REASON_INITIALIZATION_FAILURE) return null
        val sb = StringBuilder()
        sb.append(deviceInfo()).append('\n')
        sb.append("Exit reason: ").append(
            when (info.reason) {
                ApplicationExitInfo.REASON_CRASH -> "Java crash"
                ApplicationExitInfo.REASON_CRASH_NATIVE -> "Native crash"
                else -> "Initialization failure"
            }
        ).append('\n')
        sb.append("Process: ").append(info.processName).append('\n')
        sb.append("Description: ").append(info.description ?: "-").append('\n')
        if (Build.VERSION.SDK_INT >= 31 && info.reason == ApplicationExitInfo.REASON_CRASH_NATIVE) {
            // The tombstone is a protobuf; pull out its readable strings (frames, libs, abort message).
            try {
                info.traceInputStream?.use { input ->
                    val bytes = input.readBytes()
                    val strings = Regex("[\\x20-\\x7E]{6,}")
                        .findAll(String(bytes, Charsets.ISO_8859_1))
                        .map { it.value }
                        .filter { !it.startsWith("/data/app/~~") || it.contains(".so") }
                        .take(160)
                        .joinToString("\n")
                    sb.append("\nTombstone:\n").append(strings)
                }
            } catch (_: Throwable) {}
        }
        return sb.toString()
    }
}
