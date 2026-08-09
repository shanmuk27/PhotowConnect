package com.photoconnect.utils

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FetchGateTest {

    @Test
    fun firstStart_isAllowed() {
        val gate = FetchGate(ttlMs = 0)
        assertTrue(gate.tryStart("photos"))
    }

    @Test
    fun secondStartWhileInFlight_isBlocked() {
        val gate = FetchGate(ttlMs = 0)
        assertTrue(gate.tryStart("photos"))
        assertFalse(gate.tryStart("photos"))
    }

    @Test
    fun differentKeys_doNotBlockEachOther() {
        val gate = FetchGate(ttlMs = 0)
        assertTrue(gate.tryStart("a"))
        assertTrue(gate.tryStart("b"))
    }

    @Test
    fun finishWithFailure_allowsImmediateRestart() {
        val gate = FetchGate(ttlMs = 60_000)
        assertTrue(gate.tryStart("photos"))
        gate.finish("photos", success = false)
        assertTrue(gate.tryStart("photos"))
    }

    @Test
    fun finishWithSuccess_startsFreshnessWindow() {
        val gate = FetchGate(ttlMs = 60_000)
        assertTrue(gate.tryStart("photos"))
        gate.finish("photos", success = true)
        assertFalse(gate.tryStart("photos"))
    }

    @Test
    fun force_bypassesFreshnessWindow() {
        val gate = FetchGate(ttlMs = 60_000)
        assertTrue(gate.tryStart("photos"))
        gate.finish("photos", success = true)
        assertTrue(gate.tryStart("photos", force = true))
    }

    @Test
    fun invalidate_clearsFreshnessWindowForAllKeys() {
        val gate = FetchGate(ttlMs = 60_000)
        assertTrue(gate.tryStart("photos"))
        gate.finish("photos", success = true)
        assertFalse(gate.tryStart("photos"))
        gate.invalidate()
        assertTrue(gate.tryStart("photos"))
    }

    @Test
    fun invalidateWithPrefix_clearsOnlyMatchingKeys() {
        val gate = FetchGate(ttlMs = 60_000)
        assertTrue(gate.tryStart("photos/1"))
        gate.finish("photos/1", success = true)
        assertTrue(gate.tryStart("events/2"))
        gate.finish("events/2", success = true)

        gate.invalidate("photos")

        assertTrue("matching prefix should be invalidated", gate.tryStart("photos/1"))
        assertFalse("unrelated key should keep its freshness window", gate.tryStart("events/2"))
    }
}
