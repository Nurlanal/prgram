package az.qiymetcap.ui.scanner

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.util.Size
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.core.resolutionselector.ResolutionSelector
import androidx.camera.core.resolutionselector.ResolutionStrategy
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.FlashOff
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.SearchOff
import androidx.compose.runtime.collectAsState
import androidx.compose.material.icons.filled.FlashOn
import androidx.compose.material.icons.filled.Keyboard
import androidx.compose.material.icons.filled.NoPhotography
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size as GSize
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import az.qiymetcap.appContainer
import az.qiymetcap.ui.theme.Mint
import kotlinx.coroutines.launch
import java.util.concurrent.Executors

@Composable
fun ScannerScreen(
    pickMode: Boolean,
    onBack: () -> Unit,
    onResult: (String) -> Unit,
    queueMode: Boolean = false,
    onAddNew: (String) -> Unit = {},
) {
    val context = LocalContext.current
    val container = remember { context.appContainer() }
    var hasPermission by remember {
        mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
    }
    var askedOnce by remember { mutableStateOf(false) }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {
        hasPermission = it; askedOnce = true
    }
    LaunchedEffect(Unit) {
        if (!hasPermission) launcher.launch(Manifest.permission.CAMERA)
        ScanGuard.onScannerOpened()
    }

    var torch by remember { mutableStateOf(false) }
    var camera by remember { mutableStateOf<Camera?>(null) }
    var handled by remember { mutableStateOf(false) }
    var showManual by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val feedback = remember { ScanFeedback.get(context) }

    val currentOnResult by rememberUpdatedState(onResult)
    var last by remember { mutableStateOf<QueueScanResult?>(null) }
    val queueCount by container.repository.queueLabelCount.collectAsState(initial = 0)
    val handle: (String) -> Unit = handle@{ code ->
        if (handled) return@handle
        handled = true
        val s = container.settings.current
        feedback.play(s.beep, s.vibrate)
        if (pickMode) {
            currentOnResult(code)
        } else {
            scope.launch {
                val product = container.repository.lookup(code)
                container.repository.recordScan(code, product)
                val copies = if (product != null && (queueMode || s.autoAddToQueue)) {
                    container.repository.addToQueue(product.barcode)
                } else 0
                if (queueMode) {
                    // Fasiləsiz rejim: kamera açıq qalır
                    last = QueueScanResult(code, product, copies)
                    kotlinx.coroutines.delay(700)
                    handled = false
                } else {
                    currentOnResult(code)
                }
            }
        }
    }

    Box(Modifier.fillMaxSize().background(Color.Black)) {
        if (hasPermission) {
            CameraPreview(
                onCamera = { camera = it },
                onCode = { code -> if (!handled && ScanGuard.accept(code)) handle(code) },
            )
            ScanOverlay()
        } else {
            Column(
                Modifier.fillMaxSize().padding(32.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Icon(Icons.Filled.NoPhotography, null, tint = Color.White, modifier = Modifier.size(72.dp))
                Spacer(Modifier.height(16.dp))
                Text("Kamera icazəsi lazımdır", color = Color.White, fontSize = 20.sp, fontWeight = FontWeight.Bold)
                Text(
                    "Kamera yalnız barkod skan etmək üçün istifadə olunur.",
                    color = Color.White.copy(alpha = 0.8f), textAlign = TextAlign.Center,
                )
                Spacer(Modifier.height(20.dp))
                Button(onClick = { launcher.launch(Manifest.permission.CAMERA) }) { Text("İcazə ver") }
                if (askedOnce) {
                    Spacer(Modifier.height(8.dp))
                    Text("İcazə rədd edilibsə: Telefon Parametrləri → Proqramlar → Qiymət Çap → İcazələr", color = Color.White.copy(alpha = 0.7f), textAlign = TextAlign.Center, fontSize = 13.sp)
                }
            }
        }

        // Üst panel (şəkildəki kimi: geri və fənər)
        Row(
            Modifier.fillMaxWidth().statusBarsPadding().padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            RoundIcon(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Geri", tint = Color.White) }
            Spacer(Modifier.weight(1f))
            if (queueMode) {
                Surface(onClick = onBack, shape = RoundedCornerShape(50), color = MaterialTheme.colorScheme.primary) {
                    Text(
                        "Siyahı: $queueCount etiket", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 13.sp,
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp),
                    )
                }
                Spacer(Modifier.width(8.dp))
            }
            Surface(
                onClick = {
                    torch = !torch
                    camera?.cameraControl?.enableTorch(torch)
                },
                shape = RoundedCornerShape(50),
                color = Color.Black.copy(alpha = 0.45f),
            ) {
                Row(Modifier.padding(horizontal = 14.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(if (torch) Icons.Filled.FlashOn else Icons.Filled.FlashOff, null, tint = Color.White, modifier = Modifier.size(20.dp))
                    Spacer(Modifier.width(6.dp))
                    Text(if (torch) "Fənər açıq" else "Fənər bağlı", color = Color.White, fontSize = 13.sp)
                }
            }
        }

        // Alt panel
        Column(
            Modifier.align(Alignment.BottomCenter).fillMaxWidth().navigationBarsPadding().padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            last?.let { r -> LastScanCard(r, container.settings.current.currency, onAddNew = { onAddNew(r.code) }) }
            Text(
                when {
                    pickMode -> "Məhsulun barkodunu çərçivəyə yönəldin"
                    queueMode -> "Məhsulları bir-bir skan edin — çap siyahısına əlavə olunur"
                    else -> "Barkodu çərçivənin içinə yönəldin"
                },
                color = Color.White, fontWeight = FontWeight.SemiBold, textAlign = TextAlign.Center,
            )
            Spacer(Modifier.height(14.dp))
            Surface(
                onClick = { showManual = true },
                shape = RoundedCornerShape(18.dp),
                color = Color.White,
                modifier = Modifier.fillMaxWidth().height(56.dp),
            ) {
                Row(horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Filled.Keyboard, null, tint = Color(0xFF17211C))
                    Spacer(Modifier.width(10.dp))
                    Text("Barkodu əl ilə daxil et", color = Color(0xFF17211C), fontWeight = FontWeight.Bold, fontSize = 16.sp)
                }
            }
        }
    }

    if (showManual) {
        var text by remember { mutableStateOf("") }
        AlertDialog(
            onDismissRequest = { showManual = false },
            title = { Text("Barkodu daxil edin") },
            text = {
                OutlinedTextField(
                    value = text,
                    onValueChange = { text = it.trim() },
                    singleLine = true,
                    label = { Text("Barkod") },
                    keyboardOptions = KeyboardOptions(keyboardType = androidx.compose.ui.text.input.KeyboardType.Number, imeAction = ImeAction.Search),
                    keyboardActions = KeyboardActions(onSearch = { if (text.isNotBlank()) { showManual = false; handle(text) } }),
                )
            },
            confirmButton = {
                Button(enabled = text.isNotBlank(), onClick = { showManual = false; handle(text) }) { Text("Axtar") }
            },
            dismissButton = { TextButton(onClick = { showManual = false }) { Text("Ləğv et") } },
        )
    }
}

private data class QueueScanResult(val code: String, val product: az.qiymetcap.data.Product?, val copies: Int)

/** Fasiləsiz rejimdə son skan nəticəsi (şəkildəki kimi altda kart). */
@Composable
private fun LastScanCard(r: QueueScanResult, currency: String, onAddNew: () -> Unit) {
    Surface(
        shape = RoundedCornerShape(20.dp),
        color = MaterialTheme.colorScheme.surface,
        modifier = Modifier.fillMaxWidth().padding(bottom = 14.dp),
    ) {
        Row(Modifier.padding(14.dp), verticalAlignment = Alignment.CenterVertically) {
            val p = r.product
            Box(
                Modifier.size(48.dp).background(
                    (if (p != null) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error).copy(alpha = 0.15f),
                    RoundedCornerShape(14.dp),
                ),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    if (p != null) Icons.Filled.CheckCircle else Icons.Filled.SearchOff, null,
                    tint = if (p != null) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error,
                )
            }
            Spacer(Modifier.width(12.dp))
            Column(Modifier.weight(1f)) {
                Text(p?.name ?: "Məhsul tapılmadı", fontWeight = FontWeight.Bold, maxLines = 1, color = MaterialTheme.colorScheme.onSurface)
                Text(r.code, fontSize = 12.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (p != null) Text("Siyahıya əlavə edildi • ${r.copies} etiket", fontSize = 12.sp, color = MaterialTheme.colorScheme.primary)
            }
            if (p != null) {
                Text(
                    az.qiymetcap.util.Fmt.priceWithCurrency(p.price, currency),
                    fontWeight = FontWeight.ExtraBold, fontSize = 18.sp, color = MaterialTheme.colorScheme.primary,
                )
            } else {
                TextButton(onClick = onAddNew) { Text("Əlavə et") }
            }
        }
    }
}

@Composable
private fun RoundIcon(onClick: () -> Unit, content: @Composable () -> Unit) {
    Surface(onClick = onClick, shape = CircleShape, color = Color.Black.copy(alpha = 0.45f), modifier = Modifier.size(46.dp)) {
        Box(contentAlignment = Alignment.Center) { content() }
    }
}

@Composable
private fun CameraPreview(onCamera: (Camera) -> Unit, onCode: (String) -> Unit) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val currentOnCode by rememberUpdatedState(onCode)
    val executor = remember { Executors.newSingleThreadExecutor() }
    val analyzer = remember { BarcodeAnalyzer { code -> currentOnCode(code) } }
    val previewView = remember {
        PreviewView(context).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        }
    }

    DisposableEffect(lifecycleOwner) {
        val providerFuture = ProcessCameraProvider.getInstance(context)
        var provider: ProcessCameraProvider? = null
        providerFuture.addListener({
            val p = providerFuture.get()
            provider = p
            val preview = Preview.Builder().build().also { it.surfaceProvider = previewView.surfaceProvider }
            val analysis = ImageAnalysis.Builder()
                .setResolutionSelector(
                    ResolutionSelector.Builder()
                        .setResolutionStrategy(ResolutionStrategy(Size(1280, 720), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER))
                        .build()
                )
                .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                .build()
                .also { it.setAnalyzer(executor, analyzer) }
            try {
                p.unbindAll()
                val cam = p.bindToLifecycle(lifecycleOwner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
                onCamera(cam)
            } catch (e: Exception) {
                e.printStackTrace()
            }
        }, ContextCompat.getMainExecutor(context))
        onDispose {
            analyzer.enabled = false
            try { provider?.unbindAll() } catch (_: Exception) {}
        }
    }
    DisposableEffect(Unit) {
        onDispose {
            analyzer.close()
            executor.shutdown()
        }
    }
    AndroidView(factory = { previewView }, modifier = Modifier.fillMaxSize())
}

/** Qaraldılmış fon + künc xətləri olan çərçivə + hərəkət edən skan xətti. */
@Composable
private fun ScanOverlay() {
    val transition = rememberInfiniteTransition(label = "scan")
    val line by transition.animateFloat(
        initialValue = 0.08f, targetValue = 0.92f,
        animationSpec = infiniteRepeatable(tween(1600, easing = LinearEasing), RepeatMode.Reverse), label = "line",
    )
    Canvas(Modifier.fillMaxSize().graphicsLayer(compositingStrategy = CompositingStrategy.Offscreen)) {
        val fw = size.width * 0.8f
        val fh = (size.width * 0.55f).coerceAtMost(size.height * 0.4f)
        val left = (size.width - fw) / 2f
        val top = size.height * 0.42f - fh / 2f
        val rect = Rect(left, top, left + fw, top + fh)
        drawRect(Color.Black.copy(alpha = 0.5f))
        drawRoundRect(Color.Transparent, topLeft = rect.topLeft, size = GSize(fw, fh), cornerRadius = CornerRadius(24f, 24f), blendMode = BlendMode.Clear)
        val c = Color.White
        val len = fw * 0.12f
        val sw = 10f
        fun corner(x: Float, y: Float, dx: Float, dy: Float) {
            drawLine(c, Offset(x, y), Offset(x + dx * len, y), sw, StrokeCap.Round)
            drawLine(c, Offset(x, y), Offset(x, y + dy * len), sw, StrokeCap.Round)
        }
        corner(rect.left, rect.top, 1f, 1f)
        corner(rect.right, rect.top, -1f, 1f)
        corner(rect.left, rect.bottom, 1f, -1f)
        corner(rect.right, rect.bottom, -1f, -1f)
        val y = rect.top + fh * line
        drawLine(Mint, Offset(rect.left + 16f, y), Offset(rect.right - 16f, y), 5f, StrokeCap.Round)
    }
}

/** Səs siqnalı və vibrasiya (tətbiq boyu bir nüsxə). */
private class ScanFeedback private constructor(private val context: Context) {
    companion object {
        @Volatile private var instance: ScanFeedback? = null
        fun get(ctx: Context): ScanFeedback =
            instance ?: synchronized(this) { instance ?: ScanFeedback(ctx.applicationContext).also { instance = it } }
    }

    private val tone: ToneGenerator? = try { ToneGenerator(AudioManager.STREAM_MUSIC, 90) } catch (e: Exception) { null }

    fun play(beep: Boolean, vibrate: Boolean) {
        if (beep) try { tone?.startTone(ToneGenerator.TONE_PROP_BEEP, 150) } catch (_: Exception) {}
        if (vibrate) {
            @Suppress("DEPRECATION")
            val v = context.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
            try {
                if (Build.VERSION.SDK_INT >= 26) v?.vibrate(VibrationEffect.createOneShot(70, VibrationEffect.DEFAULT_AMPLITUDE))
                else @Suppress("DEPRECATION") v?.vibrate(70)
            } catch (_: Exception) {}
        }
    }
}
