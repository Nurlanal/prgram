package az.sayim.barkod.ui.components

import android.Manifest
import android.content.pm.PackageManager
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
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.FlashlightOff
import androidx.compose.material.icons.filled.FlashlightOn
import androidx.compose.material.icons.filled.NoPhotography
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size as GSize
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import az.sayim.barkod.scanner.CameraBarcodeAnalyzer
import az.sayim.barkod.scanner.CameraScanGate
import java.util.concurrent.Executors

@Composable
fun rememberCameraPermission(): Pair<Boolean, () -> Unit> {
    val context = LocalContext.current
    var granted by remember {
        mutableStateOf(ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED)
    }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted = it }
    return granted to { launcher.launch(Manifest.permission.CAMERA) }
}

/**
 * Daim açıq qalan kamera önizləməsi + ML Kit analizatoru. Hər oxunan (və ya oxunmayan) kadr üçün
 * [onFrame] çağırılır; süzgəcləmə [CameraScanGate] ilə edilir.
 */
@Composable
fun CameraPreview(
    modifier: Modifier,
    torch: Boolean,
    flashColor: Color?,
    onFrame: (String?) -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val onFrameState by rememberUpdatedState(onFrame)
    val previewView = remember {
        PreviewView(context).apply {
            scaleType = PreviewView.ScaleType.FILL_CENTER
            implementationMode = PreviewView.ImplementationMode.COMPATIBLE
        }
    }
    var camera by remember { mutableStateOf<Camera?>(null) }
    var error by remember { mutableStateOf<String?>(null) }

    DisposableEffect(lifecycleOwner) {
        val executor = Executors.newSingleThreadExecutor()
        val analyzer = CameraBarcodeAnalyzer { onFrameState(it) }
        val future = ProcessCameraProvider.getInstance(context)
        var provider: ProcessCameraProvider? = null
        val preview = Preview.Builder().build()
        val analysis = ImageAnalysis.Builder()
            .setResolutionSelector(
                ResolutionSelector.Builder().setResolutionStrategy(
                    ResolutionStrategy(Size(1280, 720), ResolutionStrategy.FALLBACK_RULE_CLOSEST_HIGHER_THEN_LOWER)
                ).build()
            )
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .build()
        future.addListener({
            try {
                val p = future.get()
                provider = p
                preview.setSurfaceProvider(previewView.surfaceProvider)
                analysis.setAnalyzer(executor, analyzer)
                p.unbind(preview, analysis)
                camera = p.bindToLifecycle(lifecycleOwner, CameraSelector.DEFAULT_BACK_CAMERA, preview, analysis)
            } catch (e: Exception) {
                error = "Kamera açıla bilmədi: ${e.message}"
            }
        }, ContextCompat.getMainExecutor(context))
        onDispose {
            runCatching { provider?.unbind(preview, analysis) }
            analysis.clearAnalyzer()
            analyzer.close()
            executor.shutdown()
            camera = null
        }
    }

    LaunchedEffect(camera, torch) {
        camera?.let { c -> if (c.cameraInfo.hasFlashUnit()) c.cameraControl.enableTorch(torch) }
    }

    Box(modifier.clip(RoundedCornerShape(16.dp)).background(Color.Black)) {
        AndroidView(factory = { previewView }, modifier = Modifier.fillMaxSize())
        ScanOverlay(flashColor)
        error?.let {
            Text(it, color = Color.White, modifier = Modifier.align(Alignment.Center).padding(16.dp), textAlign = TextAlign.Center)
        }
    }
}

@Composable
private fun ScanOverlay(flashColor: Color?) {
    Canvas(Modifier.fillMaxSize().graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }) {
        val w = size.width * 0.82f
        val h = (size.height * 0.62f).coerceAtMost(w * 0.6f)
        val left = (size.width - w) / 2
        val top = (size.height - h) / 2
        drawRect(Color.Black.copy(alpha = 0.35f))
        drawRoundRect(Color.Transparent, Offset(left, top), GSize(w, h), CornerRadius(24f), blendMode = BlendMode.Clear)
        val c = flashColor ?: Color.White
        drawRoundRect(c, Offset(left, top), GSize(w, h), CornerRadius(24f), style = Stroke(width = if (flashColor != null) 8f else 4f))
        drawLine(Color(0xFFFF5252), Offset(left + 16, top + h / 2), Offset(left + w - 16, top + h / 2), strokeWidth = 3f)
    }
}

@Composable
fun TorchButton(torch: Boolean, onToggle: () -> Unit, modifier: Modifier = Modifier) {
    FilledTonalIconButton(onClick = onToggle, modifier = modifier) {
        Icon(if (torch) Icons.Default.FlashlightOff else Icons.Default.FlashlightOn, "Fənər")
    }
}

@Composable
fun CameraPermissionBox(modifier: Modifier, onRequest: () -> Unit) {
    Box(modifier.clip(RoundedCornerShape(16.dp)).background(MaterialTheme.colorScheme.surfaceContainerHighest),
        contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.padding(16.dp)) {
            Icon(Icons.Default.NoPhotography, null)
            Text("Kamera ilə skan üçün icazə lazımdır", textAlign = TextAlign.Center)
            Button(onClick = onRequest) { Text("İcazə ver") }
        }
    }
}

/** Bir dəfəlik barkod oxuma dialoqu (məs. məhsula barkod təyin etmək üçün). */
@Composable
fun ScanOnceDialog(onResult: (String) -> Unit, onDismiss: () -> Unit) {
    val (granted, request) = rememberCameraPermission()
    LaunchedEffect(Unit) { if (!granted) request() }
    var torch by remember { mutableStateOf(false) }
    val gate = remember { CameraScanGate(repeatMs = 100_000, doubleCheck = true) }
    var done by remember { mutableStateOf(false) }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Barkodu kameraya tutun") },
        text = {
            Box(Modifier.fillMaxWidth().height(260.dp)) {
                if (granted) {
                    CameraPreview(Modifier.fillMaxSize(), torch, null) { v ->
                        if (!done && gate.offer(v, System.currentTimeMillis())) { done = true; onResult(v!!) }
                    }
                    TorchButton(torch, { torch = !torch }, Modifier.align(Alignment.TopEnd).padding(8.dp))
                } else CameraPermissionBox(Modifier.fillMaxSize(), request)
            }
        },
        confirmButton = {},
        dismissButton = { TextButton(onClick = onDismiss) { Text("Bağla") } },
    )
}
