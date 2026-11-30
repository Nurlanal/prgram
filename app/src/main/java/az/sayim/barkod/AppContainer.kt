package az.sayim.barkod

import android.app.Application
import az.sayim.barkod.backup.BackupManager
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.repo.CountRepository
import az.sayim.barkod.data.repo.PrintRepository
import az.sayim.barkod.data.repo.ProductRepository
import az.sayim.barkod.data.repo.SettingsRepository
import az.sayim.barkod.export.ExportService
import az.sayim.barkod.importer.ImportService
import az.sayim.barkod.scanner.HardwareScanner
import az.sayim.barkod.scanner.ScanFeedback
import kotlinx.coroutines.MainScope
import kotlinx.coroutines.launch

/** Sadə əl ilə asılılıq konteyneri (DI). */
class AppContainer(app: Application) {
    val appScope = MainScope()
    val db: AppDatabase by lazy { AppDatabase.build(app) }
    val products by lazy { ProductRepository(db) }
    val counts by lazy { CountRepository(db, products) }
    val print by lazy { PrintRepository(db) }
    val labels by lazy { az.sayim.barkod.export.LabelService(app) }
    val btPrinter by lazy { az.sayim.barkod.printer.BluetoothPrinter(app) }
    val settings = SettingsRepository(app)
    val importer by lazy { ImportService(app, db) }
    val exporter by lazy { ExportService(app, db) }
    val backup by lazy { BackupManager(app) { db } }
    val feedback by lazy { ScanFeedback(app) }
    val hardwareScanner = HardwareScanner(appScope)

    init {
        appScope.launch {
            settings.settings.collect {
                feedback.soundEnabled = it.sound
                feedback.vibrationEnabled = it.vibration
                hardwareScanner.autoSubmit = it.scannerAutoSubmit
            }
        }
    }
}

class BarkodApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}
