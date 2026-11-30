package az.sayim.barkod.data.repo

import androidx.room.withTransaction
import az.sayim.barkod.data.db.AppDatabase
import az.sayim.barkod.data.db.CountItemEntity
import az.sayim.barkod.data.db.EventType
import az.sayim.barkod.data.db.ProductEntity
import az.sayim.barkod.data.db.ScanEventEntity
import az.sayim.barkod.data.db.ScanSource
import az.sayim.barkod.data.db.SessionEntity
import az.sayim.barkod.data.db.SessionStatus
import az.sayim.barkod.data.db.UnknownBarcodeEntity
import az.sayim.barkod.util.BarcodeUtil
import az.sayim.barkod.util.Fmt

sealed interface ScanResult {
    data class Found(val product: ProductEntity, val quantity: Double, val source: String) : ScanResult
    data class NotFound(val barcode: String, val times: Int) : ScanResult
    data class Ignored(val reason: String) : ScanResult
}

class CountRepository(private val db: AppDatabase, private val products: ProductRepository) {
    private val sessions = db.sessionDao()
    private val counts = db.countDao()
    private val events = db.eventDao()

    // ---------- Sessiyalar ----------
    fun summaries(onlyCompleted: Boolean = false) = sessions.observeSummaries(onlyCompleted)
    fun session(id: Long) = sessions.observe(id)
    fun stats(id: Long) = sessions.observeStats(id)
    fun latestOpen() = sessions.observeLatestOpen()
    suspend fun latestOpenNow() = sessions.latestOpen()
    suspend fun getSession(id: Long) = sessions.get(id)

    fun defaultSessionName(): String = "${Fmt.date(System.currentTimeMillis())} – Sayım"

    suspend fun createSession(name: String): Long =
        sessions.insert(SessionEntity(name = name.trim().ifEmpty { defaultSessionName() }))

    suspend fun rename(id: Long, name: String) = sessions.rename(id, name.trim())
    suspend fun pause(id: Long) = sessions.setStatus(id, SessionStatus.PAUSED, null)
    suspend fun resume(id: Long) = sessions.setStatus(id, SessionStatus.ACTIVE, null)
    suspend fun complete(id: Long) = sessions.setStatus(id, SessionStatus.COMPLETED, System.currentTimeMillis())
    suspend fun deleteSession(id: Long) = sessions.delete(id)

    // ---------- Sayım ----------
    fun items(sessionId: Long) = counts.observeItems(sessionId)
    fun unknown(sessionId: Long) = counts.observeUnknown(sessionId)
    fun recentEvents(sessionId: Long) = events.observeRecent(sessionId)
    fun eventCount(sessionId: Long) = events.observeCount(sessionId)
    suspend fun itemsNow(sessionId: Long) = counts.items(sessionId)
    suspend fun unknownNow(sessionId: Long) = counts.unknown(sessionId)

    /** Barkod skanı: məhsul tapılırsa +1, tapılmırsa "tapılmayanlar" siyahısına yazılır. */
    suspend fun registerScan(sessionId: Long, raw: String, source: String): ScanResult {
        val code = BarcodeUtil.normalize(raw)
        if (code.isEmpty()) return ScanResult.Ignored("Boş barkod")
        val product = products.findByBarcode(code)
        val now = System.currentTimeMillis()
        return db.withTransaction {
            if (product == null) {
                if (counts.incrementUnknown(sessionId, code, 1, now) == 0) {
                    counts.insertUnknown(UnknownBarcodeEntity(sessionId = sessionId, barcode = code, count = 1, firstAt = now, lastAt = now))
                }
                events.insert(ScanEventEntity(sessionId = sessionId, productId = null, barcode = code, name = "", code = "",
                    price = 0.0, delta = 1.0, type = EventType.UNKNOWN, source = source, timestamp = now))
                sessions.touch(sessionId, now)
                ScanResult.NotFound(code, counts.getUnknown(sessionId, code)?.count ?: 1)
            } else {
                val qty = addInternal(sessionId, product, 1.0, 1, now)
                events.insert(ScanEventEntity(sessionId = sessionId, productId = product.id, barcode = product.barcode,
                    name = product.name, code = product.code, price = product.price, delta = 1.0,
                    type = EventType.SCAN, source = source, timestamp = now))
                sessions.touch(sessionId, now)
                ScanResult.Found(product, qty, source)
            }
        }
    }

    /** Axtarışdan seçilmiş məhsulu +1 artırır (barkodsuz məhsullar üçün də işləyir). */
    suspend fun addProduct(sessionId: Long, product: ProductEntity, source: String = ScanSource.SEARCH): ScanResult.Found {
        val now = System.currentTimeMillis()
        return db.withTransaction {
            val qty = addInternal(sessionId, product, 1.0, 1, now)
            events.insert(ScanEventEntity(sessionId = sessionId, productId = product.id, barcode = product.barcode,
                name = product.name, code = product.code, price = product.price, delta = 1.0,
                type = EventType.SCAN, source = source, timestamp = now))
            sessions.touch(sessionId, now)
            ScanResult.Found(product, qty, source)
        }
    }

    private suspend fun addInternal(sessionId: Long, p: ProductEntity, delta: Double, scanDelta: Int, now: Long): Double {
        if (counts.increment(sessionId, p.id, delta, scanDelta, now) == 0) {
            counts.insert(CountItemEntity(sessionId = sessionId, productId = p.id, barcode = p.barcode, name = p.name,
                code = p.code, price = p.price, quantity = delta, scanCount = scanDelta, firstScanAt = now, lastScanAt = now))
        }
        return counts.get(sessionId, p.id)?.quantity ?: delta
    }

    /** Miqdarı əl ilə təyin edir (geri qaytarıla bilən düzəliş kimi qeyd olunur). */
    suspend fun setQuantity(item: CountItemEntity, newQty: Double) = db.withTransaction {
        val now = System.currentTimeMillis()
        val q = if (newQty < 0) 0.0 else newQty
        val delta = q - item.quantity
        if (delta == 0.0) return@withTransaction
        counts.setQuantity(item.id, q, now)
        events.insert(adjustEvent(item, delta, now))
        sessions.touch(item.sessionId, now)
    }

    suspend fun changeBy(item: CountItemEntity, delta: Double) {
        val current = counts.get(item.sessionId, item.productId) ?: return
        setQuantity(current, current.quantity + delta)
    }

    suspend fun removeItem(item: CountItemEntity) = db.withTransaction {
        val now = System.currentTimeMillis()
        counts.delete(item.id)
        events.insert(adjustEvent(item, -item.quantity, now))
    }

    suspend fun resetAll(sessionId: Long) = db.withTransaction {
        val now = System.currentTimeMillis()
        for (it in counts.items(sessionId)) if (it.quantity != 0.0) events.insert(adjustEvent(it, -it.quantity, now))
        counts.resetAll(sessionId)
    }

    suspend fun deleteUnknown(sessionId: Long, barcode: String) = counts.deleteUnknown(sessionId, barcode)

    private fun adjustEvent(item: CountItemEntity, delta: Double, now: Long) = ScanEventEntity(
        sessionId = item.sessionId, productId = item.productId, barcode = item.barcode, name = item.name, code = item.code,
        price = item.price, delta = delta, type = EventType.ADJUST, source = ScanSource.EDIT, timestamp = now
    )

    /** Son əməliyyatı geri qaytarır. Geri qaytarılan hadisəni qaytarır (və ya null). */
    suspend fun undoLast(sessionId: Long): ScanEventEntity? = db.withTransaction {
        val e = events.last(sessionId) ?: return@withTransaction null
        val now = System.currentTimeMillis()
        when (e.type) {
            EventType.UNKNOWN -> {
                val bc = e.barcode ?: ""
                val u = counts.getUnknown(sessionId, bc)
                if (u != null) {
                    if (u.count <= 1) counts.deleteUnknown(sessionId, bc) else counts.incrementUnknown(sessionId, bc, -1, now)
                }
            }
            else -> {
                val pid = e.productId
                if (pid != null) {
                    val scanDelta = if (e.type == EventType.SCAN) -1 else 0
                    val item = counts.get(sessionId, pid)
                    if (item == null) {
                        // silinmiş sətir bərpa olunur
                        if (-e.delta > 0) counts.insert(CountItemEntity(sessionId = sessionId, productId = pid, barcode = e.barcode,
                            name = e.name, code = e.code, price = e.price, quantity = -e.delta, scanCount = 0,
                            firstScanAt = now, lastScanAt = now))
                    } else {
                        val newQty = item.quantity - e.delta
                        val newScans = item.scanCount + scanDelta
                        if (e.type == EventType.SCAN && newQty <= 0.0 && newScans <= 0) counts.delete(item.id)
                        else counts.increment(sessionId, pid, -e.delta, scanDelta, item.lastScanAt)
                    }
                }
            }
        }
        events.delete(e.id)
        e
    }

    /** Tapılmayan barkoddan məhsul yaradıldıqda, açıq sessiyalardakı skanları məhsula köçürür. */
    suspend fun transferUnknownToProduct(product: ProductEntity) {
        val bc = product.barcode ?: return
        db.withTransaction {
            val now = System.currentTimeMillis()
            for (u in counts.unknownInOpenSessions(bc)) {
                addInternal(u.sessionId, product, u.count.toDouble(), u.count, now)
                counts.deleteUnknown(u.sessionId, bc)
                events.insert(ScanEventEntity(sessionId = u.sessionId, productId = product.id, barcode = bc,
                    name = product.name, code = product.code, price = product.price, delta = u.count.toDouble(),
                    type = EventType.ADJUST, source = ScanSource.EDIT, timestamp = now))
            }
        }
    }
}
