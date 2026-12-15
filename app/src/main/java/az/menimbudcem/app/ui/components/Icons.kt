package az.menimbudcem.app.ui.components

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.ui.graphics.vector.ImageVector
import az.menimbudcem.app.data.model.WalletType

/** Kateqoriya ikonlarının açar → ikon xəritəsi (istifadəçi öz kateqoriyası üçün seçə bilər). */
object CategoryIcons {
    val all: List<Pair<String, ImageVector>> = listOf(
        "cart" to Icons.Rounded.ShoppingCart,
        "restaurant" to Icons.Rounded.Restaurant,
        "fuel" to Icons.Rounded.LocalGasStation,
        "bus" to Icons.Rounded.DirectionsBus,
        "car" to Icons.Rounded.DirectionsCar,
        "clothes" to Icons.Rounded.Checkroom,
        "bolt" to Icons.Rounded.Bolt,
        "phone" to Icons.Rounded.PhoneAndroid,
        "wifi" to Icons.Rounded.Wifi,
        "game" to Icons.Rounded.SportsEsports,
        "movie" to Icons.Rounded.Movie,
        "health" to Icons.Rounded.LocalHospital,
        "home" to Icons.Rounded.Home,
        "school" to Icons.Rounded.School,
        "child" to Icons.Rounded.ChildCare,
        "pet" to Icons.Rounded.Pets,
        "coffee" to Icons.Rounded.LocalCafe,
        "travel" to Icons.Rounded.Flight,
        "sport" to Icons.Rounded.FitnessCenter,
        "beauty" to Icons.Rounded.Spa,
        "gift" to Icons.Rounded.CardGiftcard,
        "salary" to Icons.Rounded.AccountBalanceWallet,
        "work" to Icons.Rounded.Work,
        "star" to Icons.Rounded.Star,
        "payments" to Icons.Rounded.Payments,
        "savings" to Icons.Rounded.Savings,
        "more" to Icons.Rounded.MoreHoriz,
    )
    private val map = all.toMap()
    fun get(key: String): ImageVector = map[key] ?: Icons.Rounded.MoreHoriz

    val palette: List<Long> = listOf(
        0xFF22C55E, 0xFF16A34A, 0xFF14B8A6, 0xFF06B6D4, 0xFF0EA5E9, 0xFF3B82F6,
        0xFF6366F1, 0xFF8B5CF6, 0xFFD946EF, 0xFFEC4899, 0xFFF43F5E, 0xFFEF4444,
        0xFFF97316, 0xFFF59E0B, 0xFFEAB308, 0xFF64748B,
    )
}

fun walletIcon(type: WalletType): ImageVector = when (type) {
    WalletType.CASH -> Icons.Rounded.Payments
    WalletType.CARD -> Icons.Rounded.CreditCard
    WalletType.OTHER -> Icons.Rounded.AccountBalance
}

fun walletTypeLabel(type: WalletType): String = when (type) {
    WalletType.CASH -> "Nağd pul"
    WalletType.CARD -> "Bank kartı"
    WalletType.OTHER -> "Digər hesab"
}
