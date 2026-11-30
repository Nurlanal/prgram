package az.sayim.barkod.scanner

import android.graphics.Rect
import androidx.annotation.OptIn
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import java.util.concurrent.atomic.AtomicBoolean

/**
 * ML Kit (cihaz daxilində işləyən model) ilə kadrdan barkod oxuyur.
 * Kadrda bir neçə barkod olarsa, mərkəzə ən yaxın olanı seçilir.
 */
class CameraBarcodeAnalyzer(private val onResult: (String?) -> Unit) : ImageAnalysis.Analyzer {
    private val scanner = BarcodeScanning.getClient(
        BarcodeScannerOptions.Builder().setBarcodeFormats(
            Barcode.FORMAT_EAN_13, Barcode.FORMAT_EAN_8, Barcode.FORMAT_UPC_A, Barcode.FORMAT_UPC_E,
            Barcode.FORMAT_CODE_128, Barcode.FORMAT_CODE_39, Barcode.FORMAT_CODE_93, Barcode.FORMAT_ITF,
            Barcode.FORMAT_CODABAR, Barcode.FORMAT_QR_CODE, Barcode.FORMAT_DATA_MATRIX,
        ).build()
    )
    private val closed = AtomicBoolean(false)

    @OptIn(ExperimentalGetImage::class)
    override fun analyze(image: ImageProxy) {
        val media = image.image
        if (media == null || closed.get()) { image.close(); return }
        val rotation = image.imageInfo.rotationDegrees
        val w = if (rotation % 180 == 0) image.width else image.height
        val h = if (rotation % 180 == 0) image.height else image.width
        val input = InputImage.fromMediaImage(media, rotation)
        scanner.process(input)
            .addOnSuccessListener { list ->
                if (closed.get()) return@addOnSuccessListener
                val best = list.filter { !it.rawValue.isNullOrBlank() }.minByOrNull { b -> distance(b.boundingBox, w, h) }
                onResult(best?.rawValue)
            }
            .addOnCompleteListener { image.close() }
    }

    private fun distance(r: Rect?, w: Int, h: Int): Float {
        if (r == null) return Float.MAX_VALUE
        val dx = r.exactCenterX() - w / 2f
        val dy = r.exactCenterY() - h / 2f
        return dx * dx + dy * dy
    }

    fun close() {
        closed.set(true)
        scanner.close()
    }
}

/**
 * Kamera nəticələrini süzgəcdən keçirir:
 *  - (ixtiyari) eyni dəyər iki ardıcıl kadrda oxunmalıdır — səhv oxunmanın qarşısı alınır;
 *  - eyni barkod [repeatMs] müddətindən tez təkrar sayılmır (kamera üzərində saxladıqda 50 dəfə sayılmasın).
 */
class CameraScanGate(var repeatMs: Long = 1500, var doubleCheck: Boolean = true) {
    private var candidate: String? = null
    private var candidateAt = 0L
    private var lastAccepted: String? = null
    private var lastAcceptedAt = 0L

    fun offer(value: String?, now: Long): Boolean {
        if (value == null) { candidate = null; return false }
        if (doubleCheck) {
            if (candidate != value || now - candidateAt > 400) {
                candidate = value; candidateAt = now
                return false
            }
            candidateAt = now
        }
        if (value == lastAccepted && now - lastAcceptedAt < repeatMs) return false
        lastAccepted = value
        lastAcceptedAt = now
        candidate = null
        return true
    }

    fun reset() { candidate = null; lastAccepted = null }
}
