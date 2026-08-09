package com.photoconnect.ui.activities

import android.annotation.SuppressLint
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.LinearInterpolator
import androidx.appcompat.app.AppCompatActivity
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.photoconnect.debug.DebugAgentLog
import com.photoconnect.databinding.ActivitySplashBinding
import com.photoconnect.utils.SessionManager
import dagger.hilt.android.AndroidEntryPoint
import javax.inject.Inject

@SuppressLint("CustomSplashScreen")
@AndroidEntryPoint
class SplashActivity : AppCompatActivity() {
    
    @Inject lateinit var session: SessionManager
    private lateinit var binding: ActivitySplashBinding
    
    override fun onCreate(s: Bundle?) {
        installSplashScreen()
        super.onCreate(s)
        session.applyTheme()
        binding = ActivitySplashBinding.inflate(layoutInflater)
        setContentView(binding.root)

        val dest = if (session.isTaker()) TakerMainActivity::class.java else MainActivity::class.java
        // #region agent log
        DebugAgentLog.log(
            hypothesisId = "H3",
            location = "SplashActivity.kt:onCreate",
            message = "splash_navigate",
            data = mapOf(
                "dest" to dest.simpleName,
                "isTaker" to session.isTaker(),
            ),
        )
        // #endregion

        startLoadingAnimation()
        Handler(Looper.getMainLooper()).postDelayed({
            openNextScreen(dest)
        }, 2800L)
    }

    private fun startLoadingAnimation() {
        binding.splashGlow.alpha = 0f
        binding.ivSplashPoster.alpha = 0f
        binding.ivSplashPoster.scaleX = 0.94f
        binding.ivSplashPoster.scaleY = 0.94f
        binding.splashCaption.alpha = 0f
        binding.splashCaption.translationY = 16f
        binding.splashLoadingText.alpha = 0f
        binding.splashLoadingText.translationY = 16f
        binding.loadingTrack.alpha = 0f

        val enter = AnimatorSet().apply {
            playTogether(
                ObjectAnimator.ofFloat(binding.splashGlow, "alpha", 0f, 0f),
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "alpha", 0f, 1f),
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "scaleX", 0.94f, 1f),
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "scaleY", 0.94f, 1f),
                ObjectAnimator.ofFloat(binding.splashCaption, "alpha", 0f, 1f),
                ObjectAnimator.ofFloat(binding.splashCaption, "translationY", 16f, 0f),
                ObjectAnimator.ofFloat(binding.splashLoadingText, "alpha", 0f, 1f),
                ObjectAnimator.ofFloat(binding.splashLoadingText, "translationY", 16f, 0f),
                ObjectAnimator.ofFloat(binding.loadingTrack, "alpha", 0f, 1f),
            )
            duration = 700L
            interpolator = AccelerateDecelerateInterpolator()
        }
        val breathe = AnimatorSet().apply {
            playTogether(
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "scaleX", 1f, 1.018f, 1f),
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "scaleY", 1f, 1.018f, 1f),
                ObjectAnimator.ofFloat(binding.ivSplashPoster, "alpha", 1f, 0.96f, 1f),
                ObjectAnimator.ofFloat(binding.splashGlow, "scaleX", 1f, 1.08f, 1f),
                ObjectAnimator.ofFloat(binding.splashGlow, "scaleY", 1f, 1.08f, 1f),
                ObjectAnimator.ofFloat(binding.splashGlow, "alpha", 0f, 0f, 0f),
                ObjectAnimator.ofFloat(binding.splashLoadingText, "alpha", 1f, 0.62f, 1f),
            )
            duration = 1400L
            interpolator = AccelerateDecelerateInterpolator()
        }
        AnimatorSet().apply {
            playSequentially(enter, breathe)
            start()
        }
        ObjectAnimator.ofFloat(binding.splashGlow, "rotation", 0f, 360f).apply {
            duration = 2600L
            interpolator = LinearInterpolator()
            repeatCount = ValueAnimator.INFINITE
            start()
        }
    }

    private fun openNextScreen(dest: Class<*>) {
        val nextIntent = Intent(this, dest).apply {
            // BUG FIX: Carry over any deep link data, actions, or push notification extras
            // so they don't get destroyed when we clear the task.
            intent.extras?.let { putExtras(it) }
            action = intent.action
            data = intent.data
            
            // Clear the backstack so the user can't press 'back' to return to the splash screen
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TASK
        }
        
        startActivity(nextIntent)
        finish()
    }
}
