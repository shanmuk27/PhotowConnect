package com.photoconnect.db

import androidx.room.migration.Migration
import androidx.room.testing.MigrationTestHelper
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class PhotoConnectDatabaseMigrationTest {

    private companion object {
        const val DB_NAME = "photo_connect_migration_test"
    }

    @get:Rule
    val helper = MigrationTestHelper(
        InstrumentationRegistry.getInstrumentation(),
        PhotoConnectDatabase::class.java
    )

    private fun migration(fieldName: String): Migration {
        val field = Class.forName("com.photoconnect.db.DatabaseKt").getDeclaredField(fieldName)
        field.isAccessible = true
        return field.get(null) as Migration
    }

    @Test
    fun migrate13To14_addsTakerPhoneColumn() {
        helper.createDatabase(DB_NAME, 13).use { db ->
            db.execSQL(
                """
                INSERT INTO events (id, createdByRole, createdById, title, eventDate)
                VALUES (1, 'client', 7, 'Wedding', '2026-01-01')
                """.trimIndent()
            )
        }

        val migrated = helper.runMigrationsAndValidate(
            DB_NAME,
            14,
            true,
            migration("MIGRATION_13_14")
        )
        migrated.query("SELECT * FROM events WHERE id = 1").use { cursor ->
            assertTrue(cursor.moveToFirst())
            val takerPhoneIndex = cursor.getColumnIndex("takerPhone")
            assertTrue("takerPhone column should exist after migration", takerPhoneIndex >= 0)
            assertTrue("new takerPhone value should be null", cursor.isNull(takerPhoneIndex))
        }
        migrated.close()
    }

    @Test
    fun migrate6To14_fullChain_preservesData() {
        helper.createDatabase(DB_NAME, 6).use { db ->
            db.execSQL(
                """
                INSERT INTO takers
                    (id, fullName, phone, email, pincode, area, city, state,
                     serviceTypes, yearsExperience, profileImageScope, avgRating,
                     reviewCount, isFeatured, cachedAt)
                VALUES (1, 'Preserved Taker', '9999999999', 'taker@example.com',
                        '560001', 'Indiranagar', 'Bangalore', 'Karnataka',
                        'Photo,Video', 3, 'public', 4.5, 10, 1, 1000)
                """.trimIndent()
            )
        }

        val migrated = helper.runMigrationsAndValidate(
            DB_NAME,
            14,
            true,
            migration("MIGRATION_6_7"),
            migration("MIGRATION_7_8"),
            migration("MIGRATION_8_9"),
            migration("MIGRATION_9_10"),
            migration("MIGRATION_10_11"),
            migration("MIGRATION_11_12"),
            migration("MIGRATION_12_13"),
            migration("MIGRATION_13_14")
        )
        migrated.query("SELECT fullName, trustStage, favoriteCount FROM takers WHERE id = 1").use { cursor ->
            assertTrue(cursor.moveToFirst())
            assertEquals("Preserved Taker", cursor.getString(0))
            assertEquals("unverified", cursor.getString(1))
            assertEquals(0, cursor.getInt(2))
        }
        migrated.close()
    }
}
