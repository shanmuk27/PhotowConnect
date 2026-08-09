package com.photoconnect.utils

import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Context
import android.graphics.*
import android.view.LayoutInflater
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ScrollView
import android.widget.TextView
import androidx.core.widget.NestedScrollView
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.photoconnect.R

@SuppressLint("ViewConstructor")
class AppTourOverlayView(
    context: Context,
    private val activity: Activity,
    private val steps: List<AppTourManager.TourStep>,
    private val onComplete: () -> Unit
) : FrameLayout(context) {

    private val backgroundPaint = Paint().apply {
        color = Color.parseColor("#4D000000") // 30% opacity black
        isAntiAlias = true
    }

    private val spotlightPaint = Paint().apply {
        xfermode = PorterDuffXfermode(PorterDuff.Mode.CLEAR)
        isAntiAlias = true
    }

    private var currentStepIndex = 0
    private var renderGeneration = 0
    private var currentTargetView: View? = null
    private var currentTargetRect: RectF? = null
    private var animatedSpotlightRect = RectF()

    private val tooltipView: View
    private val tvTitle: TextView
    private val tvBody: TextView
    private val tvProgress: TextView
    private val btnSkip: View
    private val btnNext: View
    private val tvTapHint: View

    private var spotlightAnimator: ValueAnimator? = null
    private var pulseAnimator: ValueAnimator? = null
    private var pulseRadius = 0f
    private var finishing = false
    private val density = resources.displayMetrics.density
    private val originalBottomPadding = mutableMapOf<View, Int>()

    init {
        setWillNotDraw(false)
        setLayerType(LAYER_TYPE_HARDWARE, null)
        elevation = 100f // ensure it's on top
        isFocusableInTouchMode = true
        importantForAccessibility = IMPORTANT_FOR_ACCESSIBILITY_YES

        tooltipView = LayoutInflater.from(context).inflate(R.layout.layout_app_tour_tooltip, this, false)
        tvTitle = tooltipView.findViewById(R.id.tvTourTitle)
        tvBody = tooltipView.findViewById(R.id.tvTourBody)
        tvProgress = tooltipView.findViewById(R.id.tvTourProgress)
        btnSkip = tooltipView.findViewById(R.id.btnTourSkip)
        btnNext = tooltipView.findViewById(R.id.btnTourNext)
        tvTapHint = tooltipView.findViewById(R.id.tvTourTapHint)

        addView(tooltipView)

        btnSkip.setOnClickListener { finishTour() }
        btnNext.setOnClickListener { nextStep() }
    }

    fun start() {
        alpha = 0f
        animate().alpha(1f).setDuration(300).start()
        requestFocus()
        showStep(0)
    }

    private fun showStep(index: Int) {
        if (index >= steps.size) {
            finishTour()
            return
        }

        currentStepIndex = index
        renderGeneration++
        val generation = renderGeneration
        currentTargetView = null
        currentTargetRect = null
        val cx = width / 2f
        val cy = height / 2f
        animatedSpotlightRect.set(cx, cy, cx, cy)
        invalidate()
        val step = steps[index]

        tvTitle.text = context.getString(step.title, index + 1, steps.size)
        tvBody.text = context.getString(step.body)
        tvProgress.text = context.getString(R.string.tour_progress, index + 1, steps.size)
        announceForAccessibility("${tvTitle.text}. ${tvBody.text}")
        
        updateControls()

        val bottomNavClient = activity.findViewById<BottomNavigationView>(R.id.bottomNav)
        val bottomNavTaker = activity.findViewById<BottomNavigationView>(R.id.bottomNavTaker)
        val bottomNav = bottomNavClient ?: bottomNavTaker
        
        // If the step defines a tabId, switch to it
        if (step.tabId != null && bottomNav != null && bottomNav.selectedItemId != step.tabId && bottomNav.menu.findItem(step.tabId) != null) {
            bottomNav.selectedItemId = step.tabId
            // Post delay to let the fragment switch and layout
            postDelayed({ renderStepTarget(step, bottomNav, 0, generation) }, 350)
        } else {
            renderStepTarget(step, bottomNav, 0, generation)
        }
    }

    private fun renderStepTarget(
        step: AppTourManager.TourStep,
        bottomNav: BottomNavigationView?,
        attempt: Int,
        generation: Int,
    ) {
        if (generation != renderGeneration) return
        currentTargetView = resolveTarget(step, bottomNav)

        val target = currentTargetView
        if (target != null && target.isShown && target.width > 0 && target.height > 0 && attempt < 10) {
            val scrollResult = scrollTargetIntoSafeArea(target)
            if (scrollResult.scrolled) {
                postDelayed({ renderStepTarget(step, bottomNav, attempt + 1, generation) }, scrollResult.settleDelayMs)
                return
            }
        }

        if ((target == null || !target.isShown || target.width == 0 || target.height == 0) && attempt < 10) {
            postDelayed({ renderStepTarget(step, bottomNav, attempt + 1, generation) }, 80L)
            return
        }

        val targetAvailable = target != null && target.isShown && target.width > 0 && target.height > 0
        updateControls()
        if (!targetAvailable) currentTargetView = null

        val newTargetRect = if (target != null && targetAvailable) {
            val targetLoc = IntArray(2)
            target.getLocationInWindow(targetLoc)
            val overlayLoc = IntArray(2)
            this.getLocationInWindow(overlayLoc)

            val x = targetLoc[0] - overlayLoc[0]
            val y = targetLoc[1] - overlayLoc[1]

            // Ensure we got valid coordinates, otherwise center it
            if (target.width > 0 && target.height > 0) {
                val padding = 12 * density
                val rect = RectF(
                    x.toFloat() - padding,
                    y.toFloat() - padding,
                    x.toFloat() + target.width + padding,
                    y.toFloat() + target.height + padding
                )
                clampRectAboveBottomNav(rect)
            } else {
                null
            }
        } else {
            null
        }

        val finalTargetRect = newTargetRect ?: run {
            val cx = width / 2f
            val cy = height / 2f
            RectF(cx, cy, cx, cy)
        }

        animateSpotlight(currentTargetRect ?: finalTargetRect, finalTargetRect)
        currentTargetRect = finalTargetRect
        positionTooltip()
    }

    private fun clampRectAboveBottomNav(rect: RectF): RectF {
        val overlayLocation = IntArray(2)
        getLocationInWindow(overlayLocation)
        val navContainer = activity.findViewById<View>(R.id.navBarContainerTaker)
            ?: activity.findViewById(R.id.navBarContainer)
        val navTop = navContainer
            ?.takeIf { it.isShown && it.height > 0 }
            ?.let { nav ->
                val navLocation = IntArray(2)
                nav.getLocationInWindow(navLocation)
                (navLocation[1] - overlayLocation[1]).toFloat()
            }
            ?: height.toFloat()
        val maxBottom = navTop - 20f * density
        if (rect.bottom <= maxBottom) return rect
        return RectF(
            rect.left,
            rect.top,
            rect.right,
            maxBottom.coerceAtLeast(rect.top + 96f * density),
        )
    }

    /**
     * Moves a tour target clear of the floating bottom navigation before the
     * spotlight is measured. requestRectangleOnScreen() only guarantees that a
     * view is technically visible and does not account for overlaying controls.
     */
    private fun scrollTargetIntoSafeArea(target: View): SafeScrollResult {
        findHorizontalScrollParent(target)?.let { horizontalScrollView ->
            if (scrollHorizontalTargetIntoView(horizontalScrollView, target)) {
                return SafeScrollResult(scrolled = true, settleDelayMs = 32L)
            }
        }

        val overlayLocation = IntArray(2)
        getLocationInWindow(overlayLocation)
        val targetLocation = IntArray(2)
        target.getLocationInWindow(targetLocation)

        val edgeMargin = 20f * density
        val bottomNavClearance = 32f * density
        val safeTop = edgeMargin
        val navContainer = activity.findViewById<View>(R.id.navBarContainerTaker)
            ?: activity.findViewById(R.id.navBarContainer)
        val safeBottom = navContainer
            ?.takeIf { it.isShown && it.height > 0 }
            ?.let { nav ->
                val navLocation = IntArray(2)
                nav.getLocationInWindow(navLocation)
                (navLocation[1] - overlayLocation[1]).toFloat() - bottomNavClearance
            }
            ?: (height.toFloat() - edgeMargin)

        val targetTop = (targetLocation[1] - overlayLocation[1]).toFloat()
        val targetBottom = targetTop + target.height
        val safeHeight = (safeBottom - safeTop).coerceAtLeast(1f)
        val desiredTop = if (target.height > safeHeight) {
            safeTop
        } else {
            safeTop + (safeHeight - target.height) / 2f
        }
        val desiredBottom = desiredTop + target.height
        val scrollBy = when {
            targetTop < safeTop -> targetTop - desiredTop
            targetBottom > safeBottom -> targetBottom - desiredBottom
            else -> 0f
        }.toInt()

        if (scrollBy == 0) return SafeScrollResult(scrolled = false, settleDelayMs = 80L)

        var parent = target.parent
        var recyclerFallback: RecyclerView? = null
        while (parent is View) {
            when (parent) {
                is NestedScrollView -> {
                    scrollNestedTargetIntoSafeArea(parent, target, safeTop, safeBottom)
                    return SafeScrollResult(scrolled = true, settleDelayMs = 32L)
                }
                is ScrollView -> {
                    scrollViewTargetIntoSafeArea(parent, target, safeTop, safeBottom)
                    return SafeScrollResult(scrolled = true, settleDelayMs = 32L)
                }
                is RecyclerView -> if (recyclerFallback == null) {
                    recyclerFallback = parent
                }
            }
            parent = parent.parent
        }

        recyclerFallback?.scrollBy(0, scrollBy)
        return SafeScrollResult(scrolled = recyclerFallback != null, settleDelayMs = if (recyclerFallback != null) 32L else 80L)
    }

    private fun scrollNestedTargetIntoSafeArea(
        scrollView: NestedScrollView,
        target: View,
        safeTop: Float,
        safeBottom: Float,
    ) {
        ensureTourBottomScrollSlack(scrollView)
        val viewportTop = safeTopInViewport(scrollView, safeTop)
        val viewportBottom = safeTopInViewport(scrollView, safeBottom)
        val desiredScrollY = desiredScrollY(scrollView, target, viewportTop, viewportBottom)
        scrollView.scrollTo(0, desiredScrollY)
    }

    private fun findHorizontalScrollParent(target: View): HorizontalScrollView? {
        var parent = target.parent
        while (parent is View) {
            if (parent is HorizontalScrollView) return parent
            parent = parent.parent
        }
        return null
    }

    private fun scrollHorizontalTargetIntoView(
        scrollView: HorizontalScrollView,
        target: View,
    ): Boolean {
        val rect = Rect()
        target.getDrawingRect(rect)
        scrollView.offsetDescendantRectToMyCoords(target, rect)

        val margin = (16f * density).toInt()
        val visibleLeft = margin
        val visibleRight = scrollView.width - margin
        if (rect.left >= visibleLeft && rect.right <= visibleRight) return false

        val contentWidth = scrollView.getChildAt(0)?.width ?: return false
        val maxScroll = (contentWidth - scrollView.width).coerceAtLeast(0)
        val targetCenterInContent = rect.centerX() + scrollView.scrollX
        val nextScrollX = (targetCenterInContent - scrollView.width / 2)
            .coerceIn(0, maxScroll)

        if (nextScrollX == scrollView.scrollX) return false
        scrollView.scrollTo(nextScrollX, scrollView.scrollY)
        return true
    }

    private fun scrollViewTargetIntoSafeArea(
        scrollView: ScrollView,
        target: View,
        safeTop: Float,
        safeBottom: Float,
    ) {
        ensureTourBottomScrollSlack(scrollView)
        val viewportTop = safeTopInViewport(scrollView, safeTop)
        val viewportBottom = safeTopInViewport(scrollView, safeBottom)
        val desiredScrollY = desiredScrollY(scrollView, target, viewportTop, viewportBottom)
        scrollView.scrollTo(0, desiredScrollY)
    }

    private fun safeTopInViewport(scrollView: View, overlayY: Float): Float {
        val overlayLocation = IntArray(2)
        getLocationInWindow(overlayLocation)
        val scrollLocation = IntArray(2)
        scrollView.getLocationInWindow(scrollLocation)
        return overlayY + overlayLocation[1] - scrollLocation[1]
    }

    private fun desiredScrollY(
        scrollView: ViewGroup,
        target: View,
        viewportTop: Float,
        viewportBottom: Float,
    ): Int {
        val rect = Rect()
        target.getDrawingRect(rect)
        scrollView.offsetDescendantRectToMyCoords(target, rect)

        val safeHeight = (viewportBottom - viewportTop).coerceAtLeast(1f)
        val desiredViewportTop = if (target.height > safeHeight) {
            viewportTop
        } else {
            viewportBottom - target.height - 12f * density
        }.coerceAtLeast(viewportTop)

        val maxScroll = ((scrollView.getChildAt(0)?.height ?: 0) - scrollView.height).coerceAtLeast(0)
        return (rect.top - desiredViewportTop).toInt().coerceIn(0, maxScroll)
    }

    private fun ensureTourBottomScrollSlack(scrollView: ViewGroup) {
        val content = scrollView.getChildAt(0) ?: return
        if (!originalBottomPadding.containsKey(content)) {
            originalBottomPadding[content] = content.paddingBottom
        }
        val neededBottomPadding = ((activity.findViewById<View>(R.id.navBarContainerTaker)
            ?: activity.findViewById(R.id.navBarContainer))?.height ?: 0) + (260f * density).toInt()
        if (content.paddingBottom < neededBottomPadding) {
            content.setPadding(
                content.paddingLeft,
                content.paddingTop,
                content.paddingRight,
                neededBottomPadding,
            )
        }
    }

    private fun restoreTourBottomScrollSlack() {
        originalBottomPadding.forEach { (view, bottomPadding) ->
            view.setPadding(view.paddingLeft, view.paddingTop, view.paddingRight, bottomPadding)
        }
        originalBottomPadding.clear()
    }

    private data class SafeScrollResult(
        val scrolled: Boolean,
        val settleDelayMs: Long,
    )

    private fun nextStep() {
        showStep(currentStepIndex + 1)
    }

    private fun resolveTarget(
        step: AppTourManager.TourStep,
        bottomNav: BottomNavigationView?,
    ): View? {
        if (step.targetId == R.id.rvTakers) {
            fun firstCard(listId: Int): View? {
                val list = activity.findViewById<RecyclerView>(listId) ?: return null
                return list.findViewHolderForAdapterPosition(0)?.itemView ?: list.getChildAt(0)
            }
            return firstCard(R.id.rvTakers) ?: firstCard(R.id.rvFeatured)
        }
        if (step.targetId == R.id.btnSearchRadius) {
            val radiusButton = activity.findViewById<View>(R.id.btnSearchRadius)
            if (radiusButton?.isShown == true) return radiusButton
            return firstShownTarget(
                R.id.btnTrustFilter,
                R.id.btnRespondsFastFilter,
                R.id.btnCompareMode,
            )
        }
        val targetId = step.targetId ?: return null
        return bottomNav?.findViewById(targetId) ?: activity.findViewById(targetId)
    }

    private fun firstShownTarget(vararg targetIds: Int): View? {
        return targetIds
            .asSequence()
            .mapNotNull { activity.findViewById<View>(it) }
            .firstOrNull { it.isShown }
    }

    private fun updateControls() {
        btnNext.visibility = VISIBLE
        tvTapHint.visibility = GONE
        (btnNext as? TextView)?.text = context.getString(
            if (currentStepIndex == steps.lastIndex) R.string.tour_done else R.string.tour_next
        )
    }

    private fun finishTour() {
        if (finishing) return
        finishing = true
        spotlightAnimator?.cancel()
        pulseAnimator?.cancel()
        restoreTourBottomScrollSlack()
        animate().alpha(0f).setDuration(300).withEndAction {
            (parent as? ViewGroup)?.removeView(this)
            onComplete()
        }.start()
    }

    private fun animateSpotlight(from: RectF, to: RectF) {
        spotlightAnimator?.cancel()
        spotlightAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 160
            interpolator = DecelerateInterpolator()
            addUpdateListener { anim ->
                val fraction = anim.animatedFraction
                animatedSpotlightRect.left = from.left + (to.left - from.left) * fraction
                animatedSpotlightRect.top = from.top + (to.top - from.top) * fraction
                animatedSpotlightRect.right = from.right + (to.right - from.right) * fraction
                animatedSpotlightRect.bottom = from.bottom + (to.bottom - from.bottom) * fraction
                invalidate()
            }
            start()
        }
        
        pulseAnimator?.cancel()
        pulseAnimator = ValueAnimator.ofFloat(0f, 1f).apply {
            duration = 1500
            repeatCount = ValueAnimator.INFINITE
            repeatMode = ValueAnimator.RESTART
            addUpdateListener { anim ->
                pulseRadius = anim.animatedFraction * 32f * density
                invalidate()
            }
            start()
        }
        
        // Also animate tooltip opacity slightly for effect
        tooltipView.alpha = 0.5f
        tooltipView.animate().alpha(1f).setDuration(160).start()
    }

    private fun positionTooltip() {
        // Wait for layout to know sizes
        post {
            val horizontalMargin = (16 * density).toInt()
            val maxTooltipWidth = (360 * density).toInt()
            val params = tooltipView.layoutParams as LayoutParams
            val wantedWidth = (width - horizontalMargin * 2).coerceAtMost(maxTooltipWidth)
            if (wantedWidth > 0 && params.width != wantedWidth) {
                params.width = wantedWidth
                params.marginStart = horizontalMargin
                params.marginEnd = horizontalMargin
                tooltipView.layoutParams = params
                tooltipView.post { positionTooltip() }
                return@post
            }
            val target = currentTargetRect ?: RectF(width / 2f, height / 2f, width / 2f, height / 2f)
            val tooltipHeight = tooltipView.measuredHeight
            
            // Default to below the spotlight
            var topY = target.bottom + 16 * density
            
            // If it goes off-screen, put it above
            if (topY + tooltipHeight > height) {
                topY = target.top - tooltipHeight - 16 * density
            }
            
            // If it's a centered null target, center it
            if (currentTargetView == null) {
                topY = (height - tooltipHeight) / 2f
            }

            // Ensure tooltip doesn't go above screen
            if (topY < 0) {
                topY = 16 * density
            }

            topY = topY.coerceAtMost((height - tooltipHeight - 16 * density).coerceAtLeast(16 * density))

            tooltipView.animate()
                .y(topY)
                .setDuration(400)
                .setInterpolator(DecelerateInterpolator())
                .start()
        }
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        canvas.drawRect(0f, 0f, width.toFloat(), height.toFloat(), backgroundPaint)
        
        // Draw spotlight
        val radius = 24 * density
        canvas.drawRoundRect(animatedSpotlightRect, radius, radius, spotlightPaint)
        
        // Draw pulsing effect
        if (pulseRadius > 0f) {
            val pulsePaint = Paint().apply {
                color = Color.WHITE
                style = Paint.Style.STROKE
                strokeWidth = 2f * density
                alpha = (255 * (1f - pulseRadius / (32f * density))).toInt().coerceIn(0, 255)
                isAntiAlias = true
            }
            val pulseRect = RectF(
                animatedSpotlightRect.left - pulseRadius,
                animatedSpotlightRect.top - pulseRadius,
                animatedSpotlightRect.right + pulseRadius,
                animatedSpotlightRect.bottom + pulseRadius
            )
            canvas.drawRoundRect(pulseRect, radius + pulseRadius, radius + pulseRadius, pulsePaint)
        }
    }

    @SuppressLint("ClickableViewAccessibility")
    override fun onTouchEvent(event: MotionEvent): Boolean {
        // The tour uses one predictable Next button and blocks background actions.
        return true
    }

    override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            finishTour()
            return true
        }
        return super.onKeyUp(keyCode, event)
    }

    override fun onDetachedFromWindow() {
        spotlightAnimator?.cancel()
        pulseAnimator?.cancel()
        restoreTourBottomScrollSlack()
        super.onDetachedFromWindow()
    }
}
