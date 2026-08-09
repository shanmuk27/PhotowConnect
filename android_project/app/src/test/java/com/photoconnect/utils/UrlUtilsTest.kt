package com.photoconnect.utils

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class UrlUtilsTest {

    @Test
    fun nullUrl_returnsNull() {
        val url: String? = null
        assertNull(url.toAbsoluteMediaUrl())
    }

    @Test
    fun blankUrl_returnsNull() {
        assertNull("".toAbsoluteMediaUrl())
        assertNull("   ".toAbsoluteMediaUrl())
    }

    @Test
    fun absoluteUrl_returnsAsIs() {
        val url = "https://cdn.example.com/img/photo.jpg"
        assertEquals(url, url.toAbsoluteMediaUrl())
    }

    @Test
    fun absoluteUrl_isReturnedVerbatim() {
        assertEquals("HTTP://cdn.example.com/a.jpg", "HTTP://cdn.example.com/a.jpg".toAbsoluteMediaUrl())
    }

    @Test
    fun relativePath_isPrefixedWithBaseUrl() {
        assertEquals(
            "https://dev.takerconnect.dpdns.org/phpapp/uploads/photo.jpg",
            "uploads/photo.jpg".toAbsoluteMediaUrl()
        )
    }

    @Test
    fun leadingSlash_doesNotDuplicateSeparator() {
        assertEquals(
            "https://dev.takerconnect.dpdns.org/phpapp/img/x.jpg",
            "/img/x.jpg".toAbsoluteMediaUrl()
        )
    }

    @Test
    fun whitespaceAroundPath_isTrimmed() {
        assertEquals(
            "https://dev.takerconnect.dpdns.org/phpapp/uploads/x.jpg",
            "  uploads/x.jpg  ".toAbsoluteMediaUrl()
        )
    }
}
