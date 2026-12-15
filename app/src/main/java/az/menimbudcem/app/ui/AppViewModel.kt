package az.menimbudcem.app.ui

import android.app.Application
import android.net.Uri
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import az.menimbudcem.app.BudgetApplication
import az.menimbudcem.app.data.backup.BackupData
import az.menimbudcem.app.data.backup.CsvExporter
import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.Debt
import az.menimbudcem.app.data.model.DebtPayment
import az.menimbudcem.app.data.model.Transaction
import az.menimbudcem.app.data.model.Wallet
import az.menimbudcem.app.data.prefs.ThemeMode
import az.menimbudcem.app.data.repo.UserError
import az.menimbudcem.app.domain.Ledger
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.receiveAsFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/** Tətbiqin vəziyyəti: yüklənir / ilk quraşdırma / hazır. */
enum class AppStage { LOADING, ONBOARDING, READY }

class AppViewModel(app: Application) : AndroidViewModel(app) {
    private val budgetApp = app as BudgetApplication
    private val repo = budgetApp.repository
    val settingsStore = budgetApp.settings
    val settings = settingsStore.settings

    val ledger: StateFlow<Ledger?> = repo.ledger.stateIn(viewModelScope, SharingStarted.Eagerly, null)

    private val _stage = MutableStateFlow(AppStage.LOADING)
    val stage: StateFlow<AppStage> = _stage.asStateFlow()

    /** PIN aktivdirsə tətbiq kilidli başlayır. */
    private val _locked = MutableStateFlow(settingsStore.settings.value.pinEnabled)
    val locked: StateFlow<Boolean> = _locked.asStateFlow()

    private val _messages = Channel<String>(Channel.BUFFERED)
    val messages = _messages.receiveAsFlow()

    /** Hazırda saxlanma gedir – düymə təkrar basıla bilməz. */
    private val _busy = MutableStateFlow(false)
    val busy: StateFlow<Boolean> = _busy.asStateFlow()

    init {
        viewModelScope.launch {
            repo.ensureDefaultCategories()
            _stage.value = if (repo.hasWallets()) AppStage.READY else AppStage.ONBOARDING
        }
    }

    fun message(text: String) { _messages.trySend(text) }

    /**
     * Yazma əməliyyatını icra edir. Uğurlu olduqda [onSuccess], səhv olduqda mesaj göstərilir.
     * [busy] bayrağı eyni əməliyyatın iki dəfə göndərilməsinin qarşısını alır.
     */
    private fun write(success: String? = null, onSuccess: () -> Unit = {}, block: suspend () -> Unit) {
        if (_busy.value) return
        _busy.value = true
        viewModelScope.launch {
            try {
                block()
                success?.let { message(it) }
                onSuccess()
            } catch (e: UserError) {
                message(e.message ?: "Xəta baş verdi")
            } catch (e: Exception) {
                message("Xəta baş verdi: ${e.message ?: e.javaClass.simpleName}")
            } finally {
                _busy.value = false
            }
        }
    }

    fun finishOnboarding(cash: Long, card: Long?) = write(onSuccess = { _stage.value = AppStage.READY }) {
        repo.initialSetup(cash, card)
    }

    fun saveTransaction(tx: Transaction, onDone: () -> Unit) =
        write(if (tx.id == 0L) "Əməliyyat əlavə edildi" else "Dəyişikliklər saxlanıldı", onDone) { repo.saveTransaction(tx) }

    fun deleteTransaction(id: Long, onDone: () -> Unit = {}) = write("Əməliyyat silindi", onDone) { repo.deleteTransaction(id) }

    fun saveWallet(w: Wallet, onDone: () -> Unit) = write("Hesab saxlanıldı", onDone) { repo.saveWallet(w) }
    fun deleteWallet(id: Long) = write("Hesab silindi") { repo.deleteWallet(id) }

    fun saveCategory(c: Category, onDone: () -> Unit) = write("Kateqoriya saxlanıldı", onDone) { repo.saveCategory(c) }
    fun deleteCategory(id: Long) = write("Kateqoriya silindi") { repo.deleteCategory(id) }

    fun saveDebt(d: Debt, onDone: () -> Unit) = write("Borc saxlanıldı", onDone) { repo.saveDebt(d) }
    fun deleteDebt(id: Long, onDone: () -> Unit = {}) = write("Borc silindi", onDone) { repo.deleteDebt(id) }
    fun addDebtPayment(p: DebtPayment, onDone: () -> Unit) = write("Ödəniş qeydə alındı", onDone) { repo.addDebtPayment(p) }
    fun deleteDebtPayment(id: Long) = write("Ödəniş silindi") { repo.deleteDebtPayment(id) }

    fun wipeAll() = write("Bütün məlumatlar silindi", { _stage.value = AppStage.ONBOARDING }) { repo.wipeAll() }

    // ---------------- Fayllar ----------------

    fun exportJson(uri: Uri) = write("Ehtiyat nüsxə yaradıldı") {
        val text = BackupData.encode(repo.snapshot())
        writeText(uri, text)
    }

    fun exportCsv(uri: Uri) = write("CSV faylı yaradıldı") {
        val l = ledger.value ?: throw UserError("Məlumatlar hələ yüklənməyib")
        writeText(uri, CsvExporter.export(l))
    }

    fun importJson(uri: Uri) = write("Məlumatlar bərpa edildi", { _stage.value = AppStage.READY }) {
        val text = withContext(Dispatchers.IO) {
            getApplication<Application>().contentResolver.openInputStream(uri)?.use { it.readBytes().toString(Charsets.UTF_8) }
        } ?: throw UserError("Faylı oxumaq mümkün olmadı")
        val data = BackupData.decode(text) ?: throw UserError("Fayl zədəlidir və ya düzgün formatda deyil")
        repo.restore(data)
    }

    private suspend fun writeText(uri: Uri, text: String) = withContext(Dispatchers.IO) {
        val out = getApplication<Application>().contentResolver.openOutputStream(uri, "wt")
            ?: throw UserError("Faylı yazmaq mümkün olmadı")
        out.use { it.write(text.toByteArray(Charsets.UTF_8)) }
    }

    // ---------------- Təhlükəsizlik ----------------

    fun setTheme(mode: ThemeMode) = settingsStore.setTheme(mode)

    fun lock() { if (settings.value.pinEnabled) _locked.value = true }
    fun unlock() { _locked.value = false }

    /** PIN-i yoxlayır. Uğursuz cəhdlərdə müvəqqəti bloklama tətbiq olunur. */
    fun tryPin(pin: String): PinResult {
        val now = System.currentTimeMillis()
        if (settingsStore.lockedUntil > now) return PinResult.Blocked(((settingsStore.lockedUntil - now) / 1000).toInt() + 1)
        return if (settingsStore.checkPin(pin)) {
            settingsStore.failedAttempts = 0
            unlock()
            PinResult.Ok
        } else {
            val fails = settingsStore.failedAttempts + 1
            settingsStore.failedAttempts = fails
            if (fails % 5 == 0) {
                settingsStore.lockedUntil = now + 30_000
                PinResult.Blocked(30)
            } else PinResult.Wrong(5 - fails % 5)
        }
    }

    fun setPin(pin: String) { settingsStore.setPin(pin); message("PIN kod quruldu") }
    fun clearPin() { settingsStore.clearPin(); message("PIN kod söndürüldü") }
    fun setBiometric(enabled: Boolean) = settingsStore.setBiometric(enabled)
}

sealed interface PinResult {
    data object Ok : PinResult
    data class Wrong(val attemptsLeft: Int) : PinResult
    data class Blocked(val seconds: Int) : PinResult
}
