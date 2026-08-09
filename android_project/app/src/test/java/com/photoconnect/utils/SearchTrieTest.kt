package com.photoconnect.utils

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SearchTrieTest {

    @Test
    fun emptyTrie_returnsNothing() {
        val trie = SearchTrie<String>()
        assertEquals(emptyList<String>(), trie.search("photo"))
    }

    @Test
    fun shortPrefix_returnsNothing() {
        val trie = SearchTrie<String>()
        trie.put("Photo", "payload")
        assertEquals(emptyList<String>(), trie.search("p"))
    }

    @Test
    fun prefixSearch_findsMatchingEntries() {
        val trie = SearchTrie<String>()
        trie.put("Photographer", "photo")
        trie.put("Videographer", "video")
        assertEquals(listOf("photo"), trie.search("photo"))
        assertEquals(listOf("video"), trie.search("video"))
    }

    @Test
    fun search_isCaseInsensitive() {
        val trie = SearchTrie<String>()
        trie.put("PHOTOGRAPHER", "photo")
        assertEquals(listOf("photo"), trie.search("Photo"))
        assertEquals(listOf("photo"), trie.search("PHOTO"))
    }

    @Test
    fun search_ignoresPunctuationAndWhitespace() {
        val trie = SearchTrie<String>()
        trie.put("John-Doe's Studio", "studio")
        assertEquals(listOf("studio"), trie.search("john doe's"))
        assertEquals(listOf("studio"), trie.search("john--doe"))
    }

    @Test
    fun rank_ordersResultsDescending() {
        val trie = SearchTrie<String>()
        trie.put("Bride", "low", rank = 1)
        trie.put("Bridal", "high", rank = 10)
        assertEquals(listOf("high", "low"), trie.search("bri"))
    }

    @Test
    fun limit_capsNumberOfResults() {
        val trie = SearchTrie<String>()
        repeat(5) { index -> trie.put("Actor $index", "actor$index") }
        val results = trie.search("actor", limit = 3)
        assertEquals(3, results.size)
    }

    @Test
    fun aliases_registerAdditionalSearchKeys() {
        val trie = SearchTrie<String>()
        trie.put("Candid", "c", aliases = listOf("lifestyle", "natural"))
        assertTrue(trie.search("cand").contains("c"))
        assertTrue(trie.search("lifestyle").contains("c"))
        assertTrue(trie.search("natural").contains("c"))
    }

    @Test
    fun duplicatePut_samePayloadAndLabel_isIgnored() {
        val trie = SearchTrie<String>()
        trie.put("Photo", "p")
        trie.put("Photo", "p")
        assertEquals(listOf("p"), trie.search("photo"))
    }

    @Test
    fun distinctByPayload_returnsUniquePayloads() {
        val trie = SearchTrie<String>()
        trie.put("Wedding", "w")
        trie.put("Weddings", "w")
        assertEquals(1, trie.search("wed").size)
    }

    @Test
    fun labelsShorterThanTwoCharacters_areFilteredOut() {
        val trie = SearchTrie<String>()
        trie.put("a", "single-char")
        trie.put("ab", "two-chars")
        assertEquals(emptyList<String>(), trie.search("a"))
        assertEquals(listOf("two-chars"), trie.search("ab"))
    }

    @Test
    fun moreThanMaxNodeEntries_keepsTopRankedOnly() {
        val trie = SearchTrie<String>()
        repeat(30) { index -> trie.put("Ph$index", "payload$index", rank = index) }
        val results = trie.search("ph", limit = 16)
        assertEquals(16, results.size)
        assertTrue("highest ranked entry should be kept", results.contains("payload29"))
        assertFalse("lowest ranked entry should be trimmed", results.contains("payload0"))
    }
}
