package az.neontetris.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.atomic.AtomicIntegerArray
import kotlin.concurrent.thread
import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.min

enum class Sfx { MOVE, ROTATE, LOCK, HARD_DROP, HOLD, CLEAR, TETRIS, LEVEL_UP, GAME_OVER }

/**
 * Səs effektləri tətbiqin içində sintez olunur (retro "chiptune" tonları),
 * keş qovluğuna WAV kimi yazılır və SoundPool ilə aşağı gecikmə ilə oxunur.
 * Heç bir xarici fayl və ya şəbəkə lazım deyil.
 */
class SoundFx(context: Context) {

    private val pool: SoundPool = SoundPool.Builder()
        .setMaxStreams(6)
        .setAudioAttributes(
            AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_GAME)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build()
        )
        .build()

    private val ids = AtomicIntegerArray(Sfx.entries.size)

    @Volatile
    private var released = false

    init {
        val dir = File(context.cacheDir, "sfx")
        thread(name = "sfx-synth", isDaemon = true) {
            try {
                dir.mkdirs()
                for (s in Sfx.entries) {
                    if (released) break
                    val f = File(dir, "${s.name.lowercase()}_v1.wav")
                    if (!f.exists() || f.length() < 64) f.writeBytes(toWav(synth(s)))
                    if (!released) ids.set(s.ordinal, pool.load(f.absolutePath, 1))
                }
            } catch (_: Throwable) {
                // Səs yaradıla bilməsə oyun səssiz davam edir.
            }
        }
    }

    fun play(s: Sfx) {
        if (released) return
        val id = ids.get(s.ordinal)
        if (id == 0) return
        try {
            pool.play(id, 1f, 1f, 1, 0, 1f)
        } catch (_: Throwable) {
        }
    }

    fun release() {
        released = true
        try {
            pool.release()
        } catch (_: Throwable) {
        }
    }

    // ------------------------------------------------------------- sintez

    private enum class Wave { SQUARE, TRIANGLE }

    private class Seg(val f0: Float, val f1: Float, val ms: Int)

    private fun synth(s: Sfx): ShortArray = when (s) {
        Sfx.MOVE -> gen(listOf(Seg(520f, 520f, 26)), 0.12f, Wave.SQUARE)
        Sfx.ROTATE -> gen(listOf(Seg(620f, 980f, 55)), 0.28f, Wave.TRIANGLE)
        Sfx.LOCK -> gen(listOf(Seg(240f, 120f, 70)), 0.40f, Wave.TRIANGLE)
        Sfx.HARD_DROP -> gen(listOf(Seg(520f, 70f, 130)), 0.30f, Wave.SQUARE)
        Sfx.HOLD -> gen(listOf(Seg(760f, 760f, 45), Seg(560f, 560f, 60)), 0.26f, Wave.TRIANGLE)
        Sfx.CLEAR -> gen(
            listOf(Seg(523f, 523f, 70), Seg(659f, 659f, 70), Seg(784f, 784f, 140)),
            0.22f, Wave.SQUARE
        )
        Sfx.TETRIS -> gen(
            listOf(
                Seg(523f, 523f, 70), Seg(659f, 659f, 70), Seg(784f, 784f, 70),
                Seg(1047f, 1047f, 90), Seg(784f, 784f, 60), Seg(1047f, 1047f, 260)
            ),
            0.24f, Wave.SQUARE
        )
        Sfx.LEVEL_UP -> gen(
            listOf(
                Seg(392f, 392f, 70), Seg(523f, 523f, 70), Seg(659f, 659f, 70),
                Seg(784f, 784f, 70), Seg(1047f, 1047f, 220)
            ),
            0.22f, Wave.TRIANGLE
        )
        Sfx.GAME_OVER -> gen(
            listOf(
                Seg(392f, 392f, 170), Seg(330f, 330f, 170), Seg(262f, 262f, 170),
                Seg(196f, 120f, 520)
            ),
            0.30f, Wave.TRIANGLE
        )
    }

    private fun gen(segs: List<Seg>, volume: Float, wave: Wave): ShortArray {
        val total = segs.sumOf { SAMPLE_RATE * it.ms / 1000 }
        val out = ShortArray(total)
        var idx = 0
        var phase = 0.0
        val attack = SAMPLE_RATE * 0.004f
        segs.forEachIndexed { si, seg ->
            val n = SAMPLE_RATE * seg.ms / 1000
            val last = si == segs.lastIndex
            for (i in 0 until n) {
                val t = i.toFloat() / n
                val f = seg.f0 + (seg.f1 - seg.f0) * t
                phase += f / SAMPLE_RATE
                val frac = (phase - floor(phase)).toFloat()
                val v = when (wave) {
                    Wave.SQUARE -> if (frac < 0.5f) 1f else -1f
                    Wave.TRIANGLE -> 4f * abs(frac - 0.5f) - 1f
                }
                val att = min(1f, i / attack)
                val env = if (last) att * (1f - t) else att * (1f - 0.35f * t)
                val sample = (v * env * volume * 32767f).toInt().coerceIn(-32768, 32767)
                if (idx < out.size) out[idx++] = sample.toShort()
            }
        }
        return out
    }

    private fun toWav(pcm: ShortArray): ByteArray {
        val dataBytes = pcm.size * 2
        val buf = ByteBuffer.allocate(44 + dataBytes).order(ByteOrder.LITTLE_ENDIAN)
        buf.put("RIFF".toByteArray(Charsets.US_ASCII))
        buf.putInt(36 + dataBytes)
        buf.put("WAVE".toByteArray(Charsets.US_ASCII))
        buf.put("fmt ".toByteArray(Charsets.US_ASCII))
        buf.putInt(16)                 // PCM chunk ölçüsü
        buf.putShort(1)                // PCM format
        buf.putShort(1)                // mono
        buf.putInt(SAMPLE_RATE)
        buf.putInt(SAMPLE_RATE * 2)    // byte rate
        buf.putShort(2)                // block align
        buf.putShort(16)               // bit/sample
        buf.put("data".toByteArray(Charsets.US_ASCII))
        buf.putInt(dataBytes)
        for (s in pcm) buf.putShort(s)
        return buf.array()
    }

    private companion object {
        const val SAMPLE_RATE = 22050
    }
}
