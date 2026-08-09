package com.photoconnect.utils

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class BookingReferenceTest {

    @Test
    fun nullBookingId_returnsNewReference() {
        assertEquals("PC-NEW", publicBookingReference(null))
    }

    @Test
    fun nonPositiveBookingId_returnsNewReference() {
        assertEquals("PC-NEW", publicBookingReference(0))
        assertEquals("PC-NEW", publicBookingReference(-5))
    }

    @Test
    fun bookingReference_hasExpectedShape() {
        val ref = publicBookingReference(123)
        assertTrue(ref.startsWith("PC-"))
        assertEquals(9, ref.length)
        val suffix = ref.removePrefix("PC-")
        assertTrue(suffix.all { it in 'A'..'Z' || it in '0'..'9' })
    }

    @Test
    fun bookingReference_isDeterministic() {
        assertEquals(publicBookingReference(42), publicBookingReference(42))
    }

    @Test
    fun distinctBookingIds_generateDistinctReferences() {
        assertNotEquals(publicBookingReference(1), publicBookingReference(2))
    }

    @Test
    fun nullEventId_returnsNewReference() {
        assertEquals("EV-NEW", publicEventReference(null))
    }

    @Test
    fun nonPositiveEventId_returnsNewReference() {
        assertEquals("EV-NEW", publicEventReference(0))
        assertEquals("EV-NEW", publicEventReference(-1))
    }

    @Test
    fun eventReference_hasExpectedShape() {
        val ref = publicEventReference(7)
        assertTrue(ref.startsWith("EV-"))
        assertEquals(9, ref.length)
        val suffix = ref.removePrefix("EV-")
        assertTrue(suffix.all { it in 'A'..'Z' || it in '0'..'9' })
    }

    @Test
    fun eventReference_isDeterministic() {
        assertEquals(publicEventReference(7), publicEventReference(7))
    }

    @Test
    fun distinctEventIds_generateDistinctReferences() {
        assertNotEquals(publicEventReference(1), publicEventReference(2))
    }
}
