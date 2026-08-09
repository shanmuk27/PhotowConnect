package com.photoconnect.db

import androidx.room.Room
import androidx.test.core.app.ApplicationProvider
import androidx.test.ext.junit.runners.AndroidJUnit4
import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PhotoConnectDatabaseDaoTest {

    private lateinit var db: PhotoConnectDatabase

    @Before
    fun setUp() {
        db = Room.inMemoryDatabaseBuilder(
            ApplicationProvider.getApplicationContext(),
            PhotoConnectDatabase::class.java
        ).allowMainThreadQueries().build()
    }

    @After
    fun tearDown() {
        db.close()
    }

    @Test
    fun takerDao_roundTrip() = runBlocking {
        val dao = db.takerDao()
        val taker = TakerEntity(
            id = 1,
            fullName = "Arjun Mehta",
            phone = "9999999999",
            email = "arjun@example.com",
            pincode = "560001",
            area = "Indiranagar",
            city = "Bangalore",
            state = "Karnataka",
            serviceTypes = "Photo,Video",
            cachedAt = 1_000L
        )

        dao.upsertAll(listOf(taker))

        val loaded = dao.getByIdSync(1)
        assertEquals("Arjun Mehta", loaded?.fullName)
        assertEquals("Photo,Video", loaded?.serviceTypes)

        val searchResults = dao.searchOnce(city = "Bangalore", serviceType = "Video", limit = 10)
        assertEquals(1, searchResults.size)
        assertEquals(1, searchResults.first().id)

        dao.deleteAll()
        assertNull(dao.getByIdSync(1))
    }

    @Test
    fun eventDao_roundTrip() = runBlocking {
        val dao = db.eventDao()
        val event = EventEntity(
            id = 1,
            createdByRole = "client",
            createdById = 7,
            title = "Wedding",
            eventDate = "2026-01-01",
            status = "Upcoming"
        )

        dao.upsert(event)

        val loaded = dao.getByIdOnce(1)
        assertEquals("Wedding", loaded?.title)
        assertEquals("Upcoming", loaded?.status)

        dao.updateStatusForBooking(bookingId = 0, status = "Completed", updatedAt = "2026-01-02")
        dao.deleteById(1)
        assertNull(dao.getByIdOnce(1))
    }

    @Test
    fun favoriteDao_roundTrip() = runBlocking {
        val dao = db.favoriteDao()

        dao.add(FavoriteEntity(userId = 5, takerId = 1))
        dao.add(FavoriteEntity(userId = 5, takerId = 2))

        val favorites = dao.getFavoritesOnce(5)
        assertEquals(2, favorites.size)

        dao.remove(userId = 5, takerId = 1)

        val remaining = dao.getFavoritesOnce(5)
        assertEquals(1, remaining.size)
        assertTrue(remaining.all { it.takerId != 1 })
    }
}
