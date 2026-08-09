package com.photoconnect.utils

import android.content.Context
import android.content.res.Configuration
import android.graphics.Color

/**
 * Returns true when the device is currently in night (dark) mode.
 */
fun Context.isNightMode(): Boolean =
    (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) ==
        Configuration.UI_MODE_NIGHT_YES

/**
 * Returns (textColor, backgroundColor) for a creator trust-stage badge.
 * Dark mode uses solid, high-contrast colors; light mode uses the original soft pastels.
 *
 * Stages: "pro_verified", "trusted", "verified", anything else = unverified
 */
fun trustBadgeColors(ctx: Context, stage: String): Pair<Int, Int> {
    val dark = ctx.isNightMode()
    return when (stage.lowercase()) {
        "pro_verified" -> if (dark)
            Color.parseColor("#EDE9FE") to Color.parseColor("#5B21B6")   // light lavender text / deep violet bg
        else
            Color.parseColor("#312E81") to Color.parseColor("#E0E7FF")   // dark indigo text / light indigo bg

        "trusted" -> if (dark)
            Color.parseColor("#D1FAE5") to Color.parseColor("#065F46")   // light mint text / deep emerald bg
        else
            Color.parseColor("#064E3B") to Color.parseColor("#D1FAE5")   // dark green text / light green bg

        "verified" -> if (dark)
            Color.parseColor("#CCFBF1") to Color.parseColor("#0F766E")   // light teal text / deep teal bg
        else
            Color.parseColor("#042F2E") to Color.parseColor("#CCFBF1")   // dark teal text / light teal bg

        else -> if (dark)
            Color.parseColor("#FEE2E2") to Color.parseColor("#991B1B")   // light pink text / deep red bg
        else
            Color.parseColor("#7F1D1D") to Color.parseColor("#FEE2E2")   // dark red text / light pink bg
    }
}

/**
 * Returns (textColor, backgroundColor) for a booking / event status badge.
 * Dark mode uses solid saturated backgrounds; light mode uses the original pastels.
 *
 * Statuses: "Confirmed", "Upcoming", "Completed", "Cancelled", anything else = Pending/amber
 */
fun statusBadgeColors(ctx: Context, status: String): Pair<Int, Int> {
    val dark = ctx.isNightMode()
    return when (status) {
        "Confirmed", "Upcoming" -> if (dark)
            Color.parseColor("#D1FAE5") to Color.parseColor("#065F46")   // light mint text / deep emerald bg
        else
            Color.parseColor("#166534") to Color.parseColor("#DCFCE7")   // dark green text / light green bg

        "Cancelled" -> if (dark)
            Color.parseColor("#FEE2E2") to Color.parseColor("#991B1B")   // light pink text / deep red bg
        else
            Color.parseColor("#B91C1C") to Color.parseColor("#FEE2E2")   // dark red text / light pink bg

        "Completed" -> if (dark)
            Color.parseColor("#DBEAFE") to Color.parseColor("#1E40AF")   // light blue text / deep blue bg
        else
            Color.parseColor("#1D4ED8") to Color.parseColor("#DBEAFE")   // dark blue text / light blue bg

        else -> if (dark)
            // Pending / amber
            Color.parseColor("#FEF3C7") to Color.parseColor("#92400E")   // light amber text / deep amber bg
        else
            Color.parseColor("#92400E") to Color.parseColor("#FEF3C7")   // dark amber text / light amber bg
    }
}

/**
 * Returns (textColor, backgroundColor) for the availability badge overlaid on card images.
 * These sit on top of photos so they always use semi-transparent solid backgrounds.
 */
fun availabilityBadgeColors(ctx: Context, status: String): Pair<Int, Int> {
    // Text is always light (badge is on a photo); only the bg tint changes.
    return when (status) {
        "Available"    -> Color.parseColor("#F0FDF4") to Color.parseColor("#CC166534")
        "Booked"       -> Color.parseColor("#FEF2F2") to Color.parseColor("#CC991B1B")
        else           -> Color.parseColor("#F8FAFC") to Color.parseColor("#CC334155")
    }
}

/**
 * Returns the tint color for the verified check-mark drawable next to the taker name
 * on the detail screen.
 */
fun verifiedCheckTint(ctx: Context): Int =
    if (ctx.isNightMode())
        Color.parseColor("#34D399")   // bright emerald — visible on dark bg
    else
        Color.parseColor("#166534")   // dark green — visible on light bg
