package az.qiymetcap.backup

import android.content.Context
import android.net.Uri
import android.util.JsonReader
import android.util.JsonToken
import android.util.JsonWriter
import az.qiymetcap.data.Product
import az.qiymetcap.data.ProductRepository
import az.qiymetcap.data.ScanRecord
import az.qiymetcap.data.SettingsStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.InputStreamReader
import java.io.OutputStreamWriter

data class BackupInfo(val products: Int, val history: Int, val createdAt: Long)

/** Lokal JSON backup / bərpa. Fayl yalnız istifadəçinin seçdiyi yerə yazılır (internetə göndərilmir). */
class BackupManager(
    private val context: Context,
    private val repo: ProductRepository,
    private val settings: SettingsStore,
) {
    suspend fun export(uri: Uri): BackupInfo = withContext(Dispatchers.IO) {
        val products = repo.allProducts()
        val history = repo.allHistory()
        val now = System.currentTimeMillis()
        val s = settings.current
        val os = context.contentResolver.openOutputStream(uri, "wt") ?: error("Fayl açılmadı")
        JsonWriter(OutputStreamWriter(os, Charsets.UTF_8)).use { w ->
            w.setIndent(" ")
            w.beginObject()
            w.name("app").value("QiymetCap")
            w.name("version").value(1)
            w.name("createdAt").value(now)
            w.name("settings").beginObject()
            w.name("storeName").value(s.storeName)
            w.name("currency").value(s.currency)
            w.endObject()
            w.name("products").beginArray()
            for (p in products) {
                w.beginObject()
                w.name("barcode").value(p.barcode)
                w.name("name").value(p.name)
                w.name("price").value(p.price)
                w.name("code").value(p.code)
                w.name("category").value(p.category)
                w.name("updatedAt").value(p.updatedAt)
                w.endObject()
            }
            w.endArray()
            w.name("history").beginArray()
            for (h in history) {
                w.beginObject()
                w.name("barcode").value(h.barcode)
                h.name?.let { w.name("name").value(it) }
                h.price?.let { w.name("price").value(it) }
                w.name("found").value(h.found)
                w.name("scannedAt").value(h.scannedAt)
                w.endObject()
            }
            w.endArray()
            w.endObject()
        }
        settings.update { it.copy(lastBackupAt = now) }
        BackupInfo(products.size, history.size, now)
    }

    data class Parsed(val products: List<Product>, val history: List<ScanRecord>, val createdAt: Long, val storeName: String?, val currency: String?)

    suspend fun read(uri: Uri): Parsed = withContext(Dispatchers.IO) {
        val ins = context.contentResolver.openInputStream(uri) ?: error("Fayl açılmadı")
        val products = ArrayList<Product>()
        val history = ArrayList<ScanRecord>()
        var createdAt = 0L
        var storeName: String? = null
        var currency: String? = null
        var isOurs = false
        JsonReader(InputStreamReader(ins, Charsets.UTF_8)).use { r ->
            r.beginObject()
            while (r.hasNext()) {
                when (r.nextName()) {
                    "app" -> isOurs = r.nextString() == "QiymetCap"
                    "createdAt" -> createdAt = r.nextLong()
                    "settings" -> {
                        r.beginObject()
                        while (r.hasNext()) when (r.nextName()) {
                            "storeName" -> storeName = r.nextString()
                            "currency" -> currency = r.nextString()
                            else -> r.skipValue()
                        }
                        r.endObject()
                    }
                    "products" -> {
                        r.beginArray()
                        while (r.hasNext()) {
                            var bc = ""; var name = ""; var price = 0.0; var code = ""; var cat = ""; var up = System.currentTimeMillis()
                            r.beginObject()
                            while (r.hasNext()) when (r.nextName()) {
                                "barcode" -> bc = r.nextString()
                                "name" -> name = r.nextString()
                                "price" -> price = r.nextDouble()
                                "code" -> code = r.nextString()
                                "category" -> cat = r.nextString()
                                "updatedAt" -> up = r.nextLong()
                                else -> r.skipValue()
                            }
                            r.endObject()
                            if (bc.isNotBlank() && name.isNotBlank()) products.add(Product(barcode = bc, name = name, price = price, code = code, category = cat, updatedAt = up))
                        }
                        r.endArray()
                    }
                    "history" -> {
                        r.beginArray()
                        while (r.hasNext()) {
                            var bc = ""; var name: String? = null; var price: Double? = null; var found = false; var at = 0L
                            r.beginObject()
                            while (r.hasNext()) when (r.nextName()) {
                                "barcode" -> bc = r.nextString()
                                "name" -> if (r.peek() == JsonToken.NULL) r.nextNull() else name = r.nextString()
                                "price" -> if (r.peek() == JsonToken.NULL) r.nextNull() else price = r.nextDouble()
                                "found" -> found = r.nextBoolean()
                                "scannedAt" -> at = r.nextLong()
                                else -> r.skipValue()
                            }
                            r.endObject()
                            if (bc.isNotBlank()) history.add(ScanRecord(barcode = bc, name = name, price = price, found = found, scannedAt = at))
                        }
                        r.endArray()
                    }
                    else -> r.skipValue()
                }
            }
            r.endObject()
        }
        if (!isOurs) error("Bu fayl Qiymət Çap backup faylı deyil")
        Parsed(products, history, createdAt, storeName, currency)
    }

    suspend fun restore(p: Parsed) {
        repo.restore(p.products, p.history)
        settings.update { s ->
            s.copy(
                storeName = p.storeName ?: s.storeName,
                currency = p.currency ?: s.currency,
            )
        }
    }
}
