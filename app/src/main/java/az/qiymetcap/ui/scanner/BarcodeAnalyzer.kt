package az.qiymetcap.ui.scanner

import android.os.SystemClock
import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage

/** ML Kit (offline, model APK daxilində) ilə kadrda barkod axtarır. */
class BarcodeAnalyzer(private val onDetected: (String) -> Unit) : ImageAnalysis.Analyzer {
    private val scanner = BarcodeScanning.getClient(
        BarcodeScannerOptions.Builder()
            .setBarcodeFormats(
                Barcode.FORMAT_EAN_13,
                Barcode.FORMAT_EAN_8,
                Barcode.FORMAT_UPC_A,
                Barcode.FORMAT_UPC_E,
                Barcode.FORMAT_CODE_128,
                Barcode.FORMAT_CODE_39,
                Barcode.FORMAT_ITF,
                Barcode.FORMAT_QR_CODE,
            )
            .build()
    )

    @Volatile var enabled = true

    @OptIn(ExperimentalGetImage::class)
    override fun analyze(image: ImageProxy) {
        val media = image.image
        if (media == null || !enabled) {
            image.close(); return
        }
        val input = InputImage.fromMediaImage(media, image.imageInfo.rotationDegrees)
        scanner.process(input)
            .addOnSuccessListener { list ->
                val b = list.firstOrNull { !it.rawValue.isNullOrBlank() }
                if (b != null && enabled) onDetected(b.rawValue!!.trim())
            }
            .addOnCompleteListener { image.close() }
    }

    fun close() = scanner.close()
}

/**
 * Eyni barkodun ardıcıl təkrar oxunmasının qarşısını alır: eyni kod kadrda qaldıqca
 * yenidən qəbul edilmir; kod kadrdan çıxıb [gapMs] sonra yenə görünsə qəbul edilir.
 */
object ScanGuard {
    private var lastCode: String? = null
    private var lastSeen = 0L
    private const val gapMs = 1500L

    @Synchronized
    fun accept(code: String): Boolean {
        val now = SystemClock.elapsedRealtime()
        if (code == lastCode && now - lastSeen < gapMs) {
            lastSeen = now
            return false
        }
        lastCode = code
        lastSeen = now
        return true
    }

    /** Skaner açılanda: əvvəlki kod hələ kameranın qarşısındadırsa dərhal təkrar oxunmasın. */
    @Synchronized
    fun onScannerOpened() {
        lastSeen = SystemClock.elapsedRealtime()
    }
}
