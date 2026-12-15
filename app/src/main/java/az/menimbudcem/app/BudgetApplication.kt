package az.menimbudcem.app

import android.app.Application
import az.menimbudcem.app.data.db.AppDatabase
import az.menimbudcem.app.data.prefs.SettingsStore
import az.menimbudcem.app.data.repo.BudgetRepository

/** Sadə asılılıq konteyneri. Heç bir şəbəkə və ya bulud xidməti yoxdur. */
class BudgetApplication : Application() {
    val database: AppDatabase by lazy { AppDatabase.create(this) }
    val repository: BudgetRepository by lazy { BudgetRepository(database) }
    val settings: SettingsStore by lazy { SettingsStore(this) }
}
