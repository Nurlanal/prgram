package az.nurpro.nurpro

import android.content.Context
import io.flutter.app.FlutterApplication
import java.io.File
import java.io.PrintWriter
import java.io.StringWriter

/**
 * Records any uncaught Java/Kotlin exception to files/last_crash.txt so that
 * [EntryActivity] can show it on the next launch (helps diagnose crashes on
 * devices without adb).
 */
class NurproApplication : FlutterApplication() {
    override fun attachBaseContext(base: Context) {
        super.attachBaseContext(base)
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            try {
                val sw = StringWriter()
                error.printStackTrace(PrintWriter(sw))
                File(base.filesDir, CrashReport.FILE).writeText(
                    "Thread: ${thread.name}\n${CrashReport.deviceInfo()}\n\n$sw"
                )
            } catch (_: Throwable) {}
            previous?.uncaughtException(thread, error)
        }
    }
}
