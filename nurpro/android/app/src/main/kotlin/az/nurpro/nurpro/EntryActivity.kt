package az.nurpro.nurpro

import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast

/**
 * Launcher activity. Normally forwards straight to [MainActivity]. If the previous
 * run crashed, it first shows the crash report with "Copy" / "Share" buttons.
 */
class EntryActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val report = try { CrashReport.take(this) } catch (_: Throwable) { null }
        if (report == null) {
            openApp()
            return
        }
        showReport(report)
    }

    private fun openApp() {
        startActivity(Intent(this, MainActivity::class.java).apply {
            intent?.extras?.let { putExtras(it) }
        })
        finish()
        overridePendingTransition(0, 0)
    }

    private fun showReport(report: String) {
        val pad = (16 * resources.displayMetrics.density).toInt()
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0E0B16"))
            setPadding(pad, pad * 3, pad, pad)
        }
        root.addView(TextView(this).apply {
            text = "Nurpro – crash report\nPlease copy this text and send it to the developer."
            setTextColor(Color.WHITE)
            textSize = 16f
        })
        val body = TextView(this).apply {
            text = report
            setTextColor(Color.parseColor("#D0C8E0"))
            textSize = 11f
            setTextIsSelectable(true)
            typeface = android.graphics.Typeface.MONOSPACE
        }
        root.addView(ScrollView(this).apply { addView(body) },
            LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        fun btn(label: String, onClick: () -> Unit) = Button(this).apply {
            text = label
            setOnClickListener { onClick() }
        }.also { row.addView(it, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)) }
        btn("Copy") {
            getSystemService(ClipboardManager::class.java)
                ?.setPrimaryClip(ClipData.newPlainText("Nurpro crash", report))
            Toast.makeText(this, "Copied", Toast.LENGTH_SHORT).show()
        }
        btn("Share") {
            startActivity(Intent.createChooser(Intent(Intent.ACTION_SEND).apply {
                type = "text/plain"
                putExtra(Intent.EXTRA_TEXT, report)
            }, "Nurpro crash"))
        }
        btn("Open app") { openApp() }
        root.addView(row)
        setContentView(root)
    }
}
