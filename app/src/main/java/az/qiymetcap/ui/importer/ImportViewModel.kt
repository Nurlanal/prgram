package az.qiymetcap.ui.importer

import android.app.Application
import android.net.Uri
import android.provider.OpenableColumns
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import az.qiymetcap.appContainer
import az.qiymetcap.data.ImportResult
import az.qiymetcap.importer.ColumnMapping
import az.qiymetcap.importer.ForcedMapping
import az.qiymetcap.importer.RawSheet
import az.qiymetcap.importer.ImportException
import az.qiymetcap.importer.ImportOptions
import az.qiymetcap.importer.ParseOutcome
import az.qiymetcap.importer.ParsedRow
import az.qiymetcap.importer.ProductImportParser
import az.qiymetcap.importer.SpreadsheetReader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class RowStatus { NEW, UPDATE, SAME }

data class PreviewRow(val row: ParsedRow, val status: RowStatus, val oldPrice: Double?, val oldName: String?)

sealed interface ImportUiState {
    data object Idle : ImportUiState
    data class Loading(val message: String) : ImportUiState
    data class Preview(
        val fileName: String,
        val format: String,
        val sheetName: String,
        val outcome: ParseOutcome,
        val rows: List<PreviewRow>,
        val newCount: Int,
        val updateCount: Int,
        val sameCount: Int,
        val existingTotal: Int,
    ) : ImportUiState
    data class Done(val fileName: String, val result: ImportResult, val errors: Int, val duplicates: Int, val replaced: Boolean) : ImportUiState
    data class Failed(val message: String) : ImportUiState
}

class ImportViewModel(app: Application) : AndroidViewModel(app) {
    private val container = app.appContainer()
    private val _state = MutableStateFlow<ImportUiState>(ImportUiState.Idle)
    val state: StateFlow<ImportUiState> = _state

    private var sheet: RawSheet? = null
    private var fileName: String = ""

    fun reset() { _state.value = ImportUiState.Idle; sheet = null }

    private fun options(): ImportOptions {
        val s = container.settings.current
        return ImportOptions(
            hasHeader = s.importHasHeader,
            autoDetect = s.importAutoDetect,
            manual = ColumnMapping(
                name = s.colName - 1, barcode = s.colBarcode - 1, price = s.colPrice - 1,
                code = s.colCode - 1, category = s.colCategory - 1,
            ),
            fixLeadingZeros = s.importFixLeadingZeros,
        )
    }

    @androidx.annotation.VisibleForTesting
    internal fun loadSheet(sheet: RawSheet, name: String) {
        this.sheet = sheet; fileName = name
        viewModelScope.launch { buildPreview(sheet, null) }
    }

    /** İstifadəçi sütunları əl ilə seçdikdə yenidən yoxla (və seçimi yadda saxla). */
    fun remap(forced: ForcedMapping) {
        val sh = sheet ?: return
        viewModelScope.launch {
            _state.value = ImportUiState.Loading("Məhsullar yoxlanılır…")
            val m = forced.mapping
            container.settings.update {
                it.copy(
                    colName = m.name + 1, colBarcode = m.barcode + 1, colPrice = m.price + 1,
                    colCode = m.code + 1, colCategory = m.category + 1,
                    importHasHeader = forced.headerRowIndex != null,
                )
            }
            buildPreview(sh, forced)
        }
    }

    private suspend fun buildPreview(sheet: RawSheet, forced: ForcedMapping?) {
        try {
            val outcome = withContext(Dispatchers.Default) { ProductImportParser.parse(sheet, options(), forced) }
            val existing = withContext(Dispatchers.IO) { container.repository.allProducts() }.associateBy { it.barcode }
            val rows = outcome.items.map { r ->
                val ex = existing[r.barcode]
                val status = when {
                    ex == null -> RowStatus.NEW
                    ex.name == r.name && ex.price == r.price &&
                        (r.code.isBlank() || r.code == ex.code) && (r.category.isBlank() || r.category == ex.category) -> RowStatus.SAME
                    else -> RowStatus.UPDATE
                }
                PreviewRow(r, status, ex?.price, ex?.name)
            }
            _state.value = ImportUiState.Preview(
                fileName = fileName,
                format = sheet.format,
                sheetName = sheet.name,
                outcome = outcome,
                rows = rows,
                newCount = rows.count { it.status == RowStatus.NEW },
                updateCount = rows.count { it.status == RowStatus.UPDATE },
                sameCount = rows.count { it.status == RowStatus.SAME },
                existingTotal = existing.size,
            )
        } catch (e: ImportException) {
            _state.value = ImportUiState.Failed(e.message ?: "Import xətası")
        }
    }

    fun load(uri: Uri) {
        viewModelScope.launch {
            _state.value = ImportUiState.Loading("Fayl oxunur…")
            try {
                val app = getApplication<Application>()
                val fileName = withContext(Dispatchers.IO) { queryName(app, uri) }
                val sheet = withContext(Dispatchers.IO) {
                    app.contentResolver.openInputStream(uri)?.use { SpreadsheetReader.read(it, fileName) }
                        ?: throw ImportException("Fayl açılmadı")
                }
                _state.value = ImportUiState.Loading("Məhsullar yoxlanılır…")
                this@ImportViewModel.sheet = sheet
                this@ImportViewModel.fileName = fileName
                buildPreview(sheet, null)
            } catch (e: ImportException) {
                _state.value = ImportUiState.Failed(e.message ?: "Import xətası")
            } catch (e: OutOfMemoryError) {
                _state.value = ImportUiState.Failed("Fayl çox böyükdür. Faylı hissələrə bölün.")
            } catch (e: Exception) {
                _state.value = ImportUiState.Failed("Fayl oxunmadı: ${e.message ?: e.javaClass.simpleName}")
            }
        }
    }

    fun confirm(replaceAll: Boolean) {
        val p = _state.value as? ImportUiState.Preview ?: return
        viewModelScope.launch {
            _state.value = ImportUiState.Loading("Bazaya yazılır…")
            try {
                val result = withContext(Dispatchers.IO) {
                    container.repository.applyImport(p.outcome.items, replaceAll)
                }
                container.settings.update { it.copy(lastImportAt = System.currentTimeMillis(), lastImportFile = p.fileName) }
                _state.value = ImportUiState.Done(p.fileName, result, p.outcome.errors.size, p.outcome.duplicates.size, replaceAll)
            } catch (e: Exception) {
                _state.value = ImportUiState.Failed("Bazaya yazmaq alınmadı: ${e.message}")
            }
        }
    }

    private fun queryName(app: Application, uri: Uri): String {
        try {
            app.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { c ->
                if (c.moveToFirst()) return c.getString(0) ?: "fayl"
            }
        } catch (_: Exception) {}
        return uri.lastPathSegment ?: "fayl"
    }
}
