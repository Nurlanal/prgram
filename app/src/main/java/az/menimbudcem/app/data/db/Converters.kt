package az.menimbudcem.app.data.db

import androidx.room.TypeConverter
import az.menimbudcem.app.data.model.CategoryType
import az.menimbudcem.app.data.model.DebtDirection
import az.menimbudcem.app.data.model.TxType
import az.menimbudcem.app.data.model.WalletType

class Converters {
    @TypeConverter fun txTypeToString(v: TxType): String = v.name
    @TypeConverter fun stringToTxType(v: String): TxType = TxType.valueOf(v)
    @TypeConverter fun catTypeToString(v: CategoryType): String = v.name
    @TypeConverter fun stringToCatType(v: String): CategoryType = CategoryType.valueOf(v)
    @TypeConverter fun walletTypeToString(v: WalletType): String = v.name
    @TypeConverter fun stringToWalletType(v: String): WalletType = WalletType.valueOf(v)
    @TypeConverter fun debtDirToString(v: DebtDirection): String = v.name
    @TypeConverter fun stringToDebtDir(v: String): DebtDirection = DebtDirection.valueOf(v)
}
