package az.qiymetcap

import android.app.Application
import android.content.Context
import az.qiymetcap.backup.BackupManager
import az.qiymetcap.data.AppDatabase
import az.qiymetcap.data.ProductRepository
import az.qiymetcap.data.SettingsStore
import az.qiymetcap.print.PrinterManager

class QiymetCapApp : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        container = AppContainer(this)
    }
}

class AppContainer(context: Context) {
    val database: AppDatabase = AppDatabase.create(context)
    val settings = SettingsStore(context)
    val repository = ProductRepository(database)
    val printerManager = PrinterManager(context, settings)
    val backupManager = BackupManager(context, repository, settings)
}

fun Context.appContainer(): AppContainer = (applicationContext as QiymetCapApp).container
