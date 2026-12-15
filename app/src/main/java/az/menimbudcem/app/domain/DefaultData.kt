package az.menimbudcem.app.domain

import az.menimbudcem.app.data.model.Category
import az.menimbudcem.app.data.model.CategoryType

/**
 * İlk açılışda yaradılan standart kateqoriyalar.
 * Bunlar demo məlumat deyil, sadəcə seçim üçün kateqoriya siyahısıdır –
 * heç bir əməliyyat və ya məbləğ avtomatik yaradılmır.
 */
object DefaultData {
    const val OTHER_EXPENSE = "Digər"
    const val OTHER_INCOME = "Digər gəlir"

    val expenseCategories = listOf(
        Triple("Market", "cart", 0xFF22C55E),
        Triple("Yemək", "restaurant", 0xFFF97316),
        Triple("Yanacaq", "fuel", 0xFFEF4444),
        Triple("Nəqliyyat", "bus", 0xFF3B82F6),
        Triple("Geyim", "clothes", 0xFFEC4899),
        Triple("Kommunal", "bolt", 0xFFEAB308),
        Triple("Telefon və internet", "phone", 0xFF06B6D4),
        Triple("Əyləncə", "game", 0xFF8B5CF6),
        Triple("Sağlamlıq", "health", 0xFFF43F5E),
        Triple("Ev xərcləri", "home", 0xFF14B8A6),
        Triple(OTHER_EXPENSE, "more", 0xFF64748B),
    )

    val incomeCategories = listOf(
        Triple("Maaş", "salary", 0xFF16A34A),
        Triple("Əlavə iş", "work", 0xFF0EA5E9),
        Triple("Bonus", "star", 0xFFF59E0B),
        Triple("Hədiyyə", "gift", 0xFFD946EF),
        Triple(OTHER_INCOME, "payments", 0xFF64748B),
    )

    fun categories(): List<Category> =
        expenseCategories.map { (n, i, c) -> Category(name = n, type = CategoryType.EXPENSE, iconKey = i, color = c, isDefault = true) } +
            incomeCategories.map { (n, i, c) -> Category(name = n, type = CategoryType.INCOME, iconKey = i, color = c, isDefault = true) }

    fun otherNameFor(type: CategoryType) = if (type == CategoryType.EXPENSE) OTHER_EXPENSE else OTHER_INCOME
}
