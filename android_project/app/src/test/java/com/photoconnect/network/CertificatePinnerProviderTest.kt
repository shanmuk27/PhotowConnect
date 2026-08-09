package com.photoconnect.network

import org.junit.Assert.assertNotNull
import org.junit.Test

class CertificatePinnerProviderTest {

    @Test
    fun get_returnsConfiguredPinner() {
        val pinner = CertificatePinnerProvider.get("example.com")
        assertNotNull(pinner)
    }

    @Test
    fun get_withNoPins_acceptsAnyPeer() {
        // In the dev debug build no pins are configured (BuildConfig.DEBUG == true),
        // so the built pinner must never reject a connection.
        val pinner = CertificatePinnerProvider.get("example.com")
        pinner.check("example.com", emptyList())
    }
}
