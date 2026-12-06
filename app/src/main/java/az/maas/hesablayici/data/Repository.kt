package az.maas.hesablayici.data

import android.content.Context
import android.util.AtomicFile
import az.maas.hesablayici.domain.AppData
import java.io.File

/** Lokal fayl əsaslı yaddaş. Yazma atomikdir — tətbiq qəfil bağlansa belə fayl pozulmur. */
class Repository(context: Context) {

    private val baseFile = File(context.filesDir, "maas_data.json")
    private val file = AtomicFile(baseFile)

    @Synchronized
    fun load(): AppData = try {
        val bytes = file.readFully()
        JsonCodec.decode(String(bytes, Charsets.UTF_8))
    } catch (e: java.io.FileNotFoundException) {
        AppData()
    } catch (e: Exception) {
        // Pozulmuş faylı üzərinə yazmadan əvvəl ayrıca saxla ki, məlumat itməsin.
        runCatching { baseFile.copyTo(File(baseFile.parentFile, "maas_data.corrupt-${System.currentTimeMillis()}.json")) }
        AppData()
    }

    @Synchronized
    fun save(data: AppData) {
        val out = file.startWrite()
        try {
            out.write(JsonCodec.encode(data).toByteArray(Charsets.UTF_8))
            file.finishWrite(out)
        } catch (e: Exception) {
            file.failWrite(out)
            throw e
        }
    }

    @Synchronized
    fun deleteAll() {
        file.delete()
    }
}
