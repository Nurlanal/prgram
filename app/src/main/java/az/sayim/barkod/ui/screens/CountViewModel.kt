package az.sayim.barkod.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import az.sayim.barkod.AppContainer
import az.sayim.barkod.data.db.CountItemEntity
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.db.SessionStats
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.data.repo.ProductRepository
import az.sayim.barkod.data.repo.ScanResult
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flowOn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

enum class SortMode(val title: String) {
    RECENT("Son skan"), NAME("Ad (A-Z)"), QTY_DESC("Miqdar (çox → az)"), QTY_ASC("Miqdar (az → çox)"),
    AMOUNT("Məbləğ"), BARCODE("Barkod"),
}

data class LastScan(val result: ScanResult, val at: Long, val seq: Long)

class CountViewModel(private val c: AppContainer, val sessionId: Long) : ViewModel() {
    private val repo = c.counts
    private val feedback = c.feedback

    val session = repo.session(sessionId).stateIn(viewModelScope, SharingStarted.Eagerly, null)
    val stats: StateFlow<SessionStats> = repo.stats(sessionId)
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), SessionStats(0, 0.0, 0.0, 0, 0))
    val query = MutableStateFlow("")
    val sort = MutableStateFlow(SortMode.RECENT)

    val items: StateFlow<List<CountItemEntity>> = combine(repo.items(sessionId), query, sort) { list, q, s ->
        val t = q.trim()
        val f = if (t.isEmpty()) list else list.filter {
            it.name.contains(t, true) || (it.barcode?.contains(t) == true) || it.code.contains(t, true)
        }
        when (s) {
            SortMode.RECENT -> f.sortedByDescending { it.lastScanAt }
            SortMode.NAME -> f.sortedBy { it.name.lowercase() }
            SortMode.QTY_DESC -> f.sortedByDescending { it.quantity }
            SortMode.QTY_ASC -> f.sortedBy { it.quantity }
            SortMode.AMOUNT -> f.sortedByDescending { it.quantity * it.price }
            SortMode.BARCODE -> f.sortedBy { it.barcode ?: "" }
        }
    }.flowOn(Dispatchers.Default).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val unknown = repo.unknown(sessionId).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val events = repo.recentEvents(sessionId).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())
    val canUndo = repo.eventCount(sessionId).map { it > 0 }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), false)

    private val _last = MutableStateFlow<LastScan?>(null)
    val last: StateFlow<LastScan?> = _last
    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 8)
    val messages: SharedFlow<String> = _messages
    private var seq = 0L

    private data class Req(val code: String?, val product: ProductEntity?, val source: String)
    private val queue = Channel<Req>(Channel.UNLIMITED)

    init {
        // Skanlar ardıcıl emal olunur — sürətli scanner-lərdə belə heç bir skan itmir və sıra pozulmur.
        viewModelScope.launch {
            for (r in queue) runCatching { process(r) }.onFailure { msg("Xəta: ${it.message}") }
        }
    }

    fun onScan(code: String, source: String) { queue.trySend(Req(code, null, source)) }
    fun addProduct(p: ProductEntity) { queue.trySend(Req(null, p, az.sayim.barkod.data.db.ScanSource.SEARCH)) }

    private suspend fun process(r: Req) {
        val s = session.value ?: repo.getSession(sessionId)
        if (s == null) return
        if (s.status != SessionStatus.ACTIVE) {
            feedback.error()
            msg(if (s.status == SessionStatus.PAUSED) "Sayım dayandırılıb. Davam etmək üçün ▶ basın" else "Sayım tamamlanıb. Yenidən açın")
            return
        }
        val result = if (r.product != null) repo.addProduct(sessionId, r.product) else repo.registerScan(sessionId, r.code!!, r.source)
        when (result) {
            is ScanResult.Found -> feedback.success()
            is ScanResult.NotFound -> feedback.error()
            is ScanResult.Ignored -> return
        }
        _last.value = LastScan(result, System.currentTimeMillis(), ++seq)
    }

    private fun msg(s: String) { _messages.tryEmit(s) }

    fun undo() = viewModelScope.launch {
        val e = repo.undoLast(sessionId)
        if (e == null) msg("Geri qaytarılacaq əməliyyat yoxdur")
        else {
            feedback.light()
            msg("Geri qaytarıldı: ${e.name.ifEmpty { e.barcode ?: "" }}")
            _last.value = null
        }
    }

    fun inc(item: CountItemEntity) = viewModelScope.launch { repo.changeBy(item, 1.0); feedback.light() }
    fun dec(item: CountItemEntity) = viewModelScope.launch { repo.changeBy(item, -1.0); feedback.light() }
    fun setQty(item: CountItemEntity, q: Double) = viewModelScope.launch { repo.setQuantity(item, q) }
    fun remove(item: CountItemEntity) = viewModelScope.launch { repo.removeItem(item); msg("Silindi: ${item.name}") }
    fun resetAll() = viewModelScope.launch { repo.resetAll(sessionId); msg("Bütün miqdarlar sıfırlandı") }
    fun deleteUnknown(bc: String) = viewModelScope.launch { repo.deleteUnknown(sessionId, bc) }

    fun pause() = viewModelScope.launch { repo.pause(sessionId) }
    fun resume() = viewModelScope.launch { repo.resume(sessionId) }
    fun complete() = viewModelScope.launch { repo.complete(sessionId); msg("Sayım tamamlandı") }
    fun rename(n: String) = viewModelScope.launch { if (n.isNotBlank()) repo.rename(sessionId, n) }

    /** Sayımdakı məhsulları "Qiymət çapı" bölməsinə köçürür. */
    fun moveToPrint(byQuantity: Boolean, remove: Boolean) = viewModelScope.launch {
        val n = c.print.moveFromCount(sessionId, byQuantity, remove)
        if (remove) _last.value = null
        msg(if (n == 0) "Köçürüləcək məhsul yoxdur" else "$n məhsul qiymət çapına köçürüldü")
    }

    fun addToPrint(item: CountItemEntity) = viewModelScope.launch {
        val p = c.products.get(item.productId)
        if (p != null) { c.print.addProduct(p); msg("Qiymət çapına əlavə edildi: ${p.name}") }
    }

    suspend fun product(id: Long) = c.products.get(id)

    /** Sayımdakı məhsulun redaktəsi: baza, açıq sayımlar və çap siyahısı birlikdə yenilənir. */
    suspend fun saveProduct(p: ProductEntity): String? = when (val r = c.products.save(p)) {
        is ProductRepository.SaveResult.Ok -> { msg("Məhsul yeniləndi: ${p.name}"); _last.value = null; null }
        is ProductRepository.SaveResult.DuplicateBarcode -> "Bu barkod artıq \"${r.other.name}\" məhsuluna aiddir"
        ProductRepository.SaveResult.EmptyName -> "Məhsul adı boş ola bilməz"
    }

    suspend fun search(q: String) = c.products.search(q, 80)

    /** Tapılmayan barkoddan yeni məhsul yaradılır və həmin barkodun skanları məhsula köçürülür. */
    suspend fun createProduct(p: ProductEntity): String? = when (val r = c.products.save(p)) {
        is ProductRepository.SaveResult.Ok -> {
            c.products.get(r.id)?.let { repo.transferUnknownToProduct(it) }
            msg("Məhsul yaradıldı: ${p.name}")
            _last.value = null
            null
        }
        is ProductRepository.SaveResult.DuplicateBarcode -> "Bu barkod artıq \"${r.other.name}\" məhsuluna aiddir"
        ProductRepository.SaveResult.EmptyName -> "Məhsul adı boş ola bilməz"
    }
}
