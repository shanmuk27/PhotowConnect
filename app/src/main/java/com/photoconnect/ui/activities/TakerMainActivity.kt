package com.photoconnect.ui.activities
import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import androidx.navigation.fragment.NavHostFragment
import androidx.navigation.ui.setupWithNavController
import com.photoconnect.R
import com.photoconnect.databinding.ActivityTakerMainBinding
import com.photoconnect.repository.AuthRepository
import com.photoconnect.utils.SessionManager
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.launch
import javax.inject.Inject

@AndroidEntryPoint
class TakerMainActivity : AppCompatActivity() {
    @Inject lateinit var session: SessionManager
    @Inject lateinit var authRepository: AuthRepository
    private lateinit var b: ActivityTakerMainBinding

    companion object {
        private const val KEY_SELECTED_TAB = "selected_bottom_tab"
    }

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) {
        syncPushToken()
    }

    override fun onCreate(s: Bundle?) {
        super.onCreate(s)
        session.applyTheme()
        b = ActivityTakerMainBinding.inflate(layoutInflater); setContentView(b.root)
        val nav = (supportFragmentManager.findFragmentById(R.id.nav_host_fragment_taker) as NavHostFragment).navController
        b.bottomNavTaker.setupWithNavController(nav)
        val restoredTabId = s?.getInt(KEY_SELECTED_TAB, 0) ?: 0
        if (restoredTabId != 0) {
            b.bottomNavTaker.selectedItemId = restoredTabId
        }
        requestNotificationPermissionAndSyncToken()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putInt(KEY_SELECTED_TAB, b.bottomNavTaker.selectedItemId)
    }

    private fun requestNotificationPermissionAndSyncToken() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
        } else {
            syncPushToken()
        }
    }

    private fun syncPushToken() {
        if (!session.isLoggedIn()) return
        lifecycleScope.launch { authRepository.registerDeviceForPush() }
    }
}
