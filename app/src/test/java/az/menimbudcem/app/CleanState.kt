package az.menimbudcem.app

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import az.menimbudcem.app.data.db.AppDatabase
import org.junit.rules.ExternalResource

/** UI testləri bir-birindən asılı olmasın deyə Activity açılmadan əvvəl məlumatları təmizləyir. */
class CleanState : ExternalResource() {
    override fun before() {
        val ctx = ApplicationProvider.getApplicationContext<Context>()
        ctx.deleteDatabase(AppDatabase.NAME)
        ctx.getSharedPreferences("settings", Context.MODE_PRIVATE).edit().clear().commit()
    }
}
