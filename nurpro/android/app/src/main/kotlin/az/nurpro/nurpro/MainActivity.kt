package az.nurpro.nurpro

import android.content.Intent
import android.media.AudioFormat
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.ParcelFileDescriptor
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

/**
 * Native bridges used by Nurpro:
 *  - nurpro/speech : transcribes a 16 kHz mono WAV file with Android's SpeechRecognizer
 *                    (Android 13+ EXTRA_AUDIO_SOURCE; on-device recognizer preferred).
 *  - nurpro/share  : opens a specific app (TikTok, Instagram, YouTube, WhatsApp) with the video.
 */
class MainActivity : FlutterActivity() {
    private val main = Handler(Looper.getMainLooper())

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val messenger = flutterEngine.dartExecutor.binaryMessenger

        MethodChannel(messenger, "nurpro/speech").setMethodCallHandler { call, result ->
            when (call.method) {
                "isAvailable" -> result.success(
                    Build.VERSION.SDK_INT >= 33 && SpeechRecognizer.isRecognitionAvailable(this)
                )
                "transcribe" -> {
                    val path = call.argument<String>("path")
                    val locale = call.argument<String>("locale") ?: "en-US"
                    if (path == null) result.error("args", "path missing", null)
                    else transcribe(path, locale, result)
                }
                else -> result.notImplemented()
            }
        }

        MethodChannel(messenger, "nurpro/share").setMethodCallHandler { call, result ->
            if (call.method == "shareToPackage") {
                val path = call.argument<String>("path")
                val pkg = call.argument<String>("package")
                result.success(if (path != null && pkg != null) shareToPackage(path, pkg) else false)
            } else {
                result.notImplemented()
            }
        }
    }

    // ------------------------------------------------------------------ speech

    private fun transcribe(path: String, locale: String, result: MethodChannel.Result) {
        if (Build.VERSION.SDK_INT < 33) {
            result.error("unsupported", "Auto captions need Android 13 or newer", null)
            return
        }
        // Strip the 44-byte WAV header: the recognizer wants raw PCM.
        val wav = File(path)
        val pcm = File(cacheDir, "stt_${System.nanoTime()}.pcm")
        try {
            wav.inputStream().use { input ->
                input.skip(44)
                pcm.outputStream().use { input.copyTo(it) }
            }
        } catch (e: Exception) {
            result.error("io", e.message, null)
            return
        }
        val pfd = ParcelFileDescriptor.open(pcm, ParcelFileDescriptor.MODE_READ_ONLY)

        main.post {
            val recognizer = if (SpeechRecognizer.isOnDeviceRecognitionAvailable(this))
                SpeechRecognizer.createOnDeviceSpeechRecognizer(this)
            else
                SpeechRecognizer.createSpeechRecognizer(this)

            var replied = false
            fun finish(text: String) {
                if (replied) return
                replied = true
                try { recognizer.destroy() } catch (_: Exception) {}
                try { pfd.close() } catch (_: Exception) {}
                pcm.delete()
                result.success(text)
            }

            recognizer.setRecognitionListener(object : RecognitionListener {
                override fun onResults(results: Bundle?) {
                    val list = results?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                    finish(list?.firstOrNull() ?: "")
                }
                override fun onError(error: Int) = finish("")
                override fun onReadyForSpeech(params: Bundle?) {}
                override fun onBeginningOfSpeech() {}
                override fun onRmsChanged(rmsdB: Float) {}
                override fun onBufferReceived(buffer: ByteArray?) {}
                override fun onEndOfSpeech() {}
                override fun onPartialResults(partialResults: Bundle?) {}
                override fun onEvent(eventType: Int, params: Bundle?) {}
            })

            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true)
                putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE, pfd)
                putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT, 1)
                putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING, AudioFormat.ENCODING_PCM_16BIT)
                putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE, 16000)
            }
            recognizer.startListening(intent)
            // Safety timeout.
            main.postDelayed({ finish("") }, 25000)
        }
    }

    // ------------------------------------------------------------------- share

    private fun shareToPackage(path: String, pkg: String): Boolean {
        return try {
            val uri = FileProvider.getUriForFile(this, "$packageName.nurpro.fileprovider", File(path))
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = "video/mp4"
                putExtra(Intent.EXTRA_STREAM, uri)
                setPackage(pkg)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            if (intent.resolveActivity(packageManager) == null) return false
            startActivity(intent)
            true
        } catch (e: Exception) {
            false
        }
    }
}
