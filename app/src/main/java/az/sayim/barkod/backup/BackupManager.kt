package az.sayim.barkod.backup

import android.content.Context
import android.content.Intent
import android.database.sqlite.SQLiteDatabase
import android.net.Uri
import az.sayim.barkod.data.db.AppDatabase
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File

/** Verilənlər bazasının lokal ehtiyat nüsxəsi (fayl şəklində) və bərpası. Heç bir bulud istifadə olunmur. */
class BackupManager(private val context: Context, private val dbProvider: () -> AppDatabase) {

    suspend fun backup(target: Uri) = withContext(Dispatchers.IO) {
        val db = dbProvider()
        // WAL məlumatlarını əsas fayla köçür
        db.openHelper.writableDatabase.query("PRAGMA wal_checkpoint(FULL)").use { it.moveToFirst() }
        val file = context.getDatabasePath(AppDatabase.NAME)
        context.contentResolver.openOutputStream(target, "w")?.use { out ->
            file.inputStream().use { it.copyTo(out) }
        } ?: throw IllegalStateException("Fayl yazıla bilmədi")
    }

    /** Ehtiyat nüsxəni yoxlayır və bərpa edir. Uğurlu olduqda proqram yenidən başladılmalıdır. */
    suspend fun restore(source: Uri) = withContext(Dispatchers.IO) {
        val tmp = File(context.cacheDir, "restore.db")
        context.contentResolver.openInputStream(source)?.use { input -> tmp.outputStream().use { input.copyTo(it) } }
            ?: throw IllegalStateException("Fayl açıla bilmədi")
        val header = ByteArray(16)
        tmp.inputStream().use { it.read(header) }
        if (String(header, Charsets.US_ASCII) != "SQLite format 3\u0000") {
            tmp.delete(); throw IllegalStateException("Bu fayl Barkod Sayım ehtiyat nüsxəsi deyil")
        }
        val ok = runCatching {
            SQLiteDatabase.openDatabase(tmp.path, null, SQLiteDatabase.OPEN_READONLY).use { d ->
                d.rawQuery("SELECT COUNT(*) FROM sqlite_master WHERE name IN ('products','sessions','count_items')", null).use {
                    it.moveToFirst() && it.getInt(0) == 3
                }
            }
        }.getOrDefault(false)
        if (!ok) { tmp.delete(); throw IllegalStateException("Ehtiyat nüsxəsi zədəlidir və ya uyğun deyil") }

        dbProvider().close()
        val dbFile = context.getDatabasePath(AppDatabase.NAME)
        File(dbFile.path + "-wal").delete()
        File(dbFile.path + "-shm").delete()
        tmp.copyTo(dbFile, overwrite = true)
        tmp.delete()
    }

    fun restartApp() {
        val pm = context.packageManager
        val launch = pm.getLaunchIntentForPackage(context.packageName) ?: return
        val restart = Intent.makeRestartActivityTask(launch.component)
        context.startActivity(restart)
        Runtime.getRuntime().exit(0)
    }
}
