package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.TakerRepository
import com.photoconnect.utils.FetchGate
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class HomeSearchViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _state = MutableLiveData<Result<SearchResult>>()
    val state: LiveData<Result<SearchResult>> = _state
    private var loc: String? = null; private var date: String? = null; private var svc: String? = null
    private var serviceTypes: List<String> = emptyList()
    private var serviceMatchMode: String = "smart"
    private var trustFilter: String? = null
    private var respondsFastOnly: Boolean = false
    private var availOnly: Boolean = false
    private var latitude: Double? = null
    private var longitude: Double? = null
    private var radiusKm: Double? = null
    private var fetchJob: Job? = null
    private var lastFetchKey: String? = null
    private val fetchGate = FetchGate(45_000L)
    private var currentPage = 0
    private var totalPages = 1
    private var accumulatedTakers: List<Taker> = emptyList()
    private var accumulatedFeatured: List<Taker> = emptyList()

    fun fetch(
        location: String? = loc,
        date_: String? = date,
        service: String? = svc,
        serviceTypes: List<String> = this.serviceTypes,
        serviceMatchMode: String = this.serviceMatchMode,
        trustFilter: String? = this.trustFilter,
        respondsFastOnly: Boolean = this.respondsFastOnly,
        availOnly: Boolean = this.availOnly,
        latitude: Double? = this.latitude,
        longitude: Double? = this.longitude,
        radiusKm: Double? = this.radiusKm,
        force: Boolean = false,
    ) {
        loc = location
        date = date_
        svc = service
        this.serviceTypes = serviceTypes.distinct()
        this.serviceMatchMode = serviceMatchMode
        this.trustFilter = trustFilter
        this.respondsFastOnly = respondsFastOnly
        this.availOnly = availOnly
        this.latitude = latitude
        this.longitude = longitude
        this.radiusKm = radiusKm
        val fetchKey = listOf(
            location.orEmpty().lowercase(),
            date_.orEmpty(),
            service.orEmpty(),
            this.serviceTypes.joinToString(","),
            serviceMatchMode,
            trustFilter.orEmpty(),
            respondsFastOnly.toString(),
            availOnly.toString(),
            latitude?.let { "%.4f".format(java.util.Locale.US, it) }.orEmpty(),
            longitude?.let { "%.4f".format(java.util.Locale.US, it) }.orEmpty(),
            radiusKm?.let { "%.1f".format(java.util.Locale.US, it) }.orEmpty(),
        ).joinToString("|")
        currentPage = 0
        totalPages = 1
        accumulatedTakers = emptyList()
        accumulatedFeatured = emptyList()
        fetchPage(fetchKey, page = 1, append = false, force = force)
    }

    fun canLoadMoreRemote(): Boolean =
        currentPage > 0 && currentPage < totalPages && fetchJob?.isActive != true

    fun loadNextPage() {
        val fetchKey = lastFetchKey ?: return
        if (!canLoadMoreRemote()) return
        fetchPage(fetchKey, page = currentPage + 1, append = true, force = true)
    }

    private fun fetchPage(fetchKey: String, page: Int, append: Boolean, force: Boolean) {
        if (fetchKey == lastFetchKey && fetchJob?.isActive == true) return
        val gateKey = "$fetchKey|page:$page"
        if (!fetchGate.tryStart(gateKey, force)) return
        lastFetchKey = fetchKey
        if (!append) fetchJob?.cancel()
        fetchJob = viewModelScope.launch {
            var success = false
            try {
                var showedCached = false
                if (!append) {
                    val canUseCachedSearch = loc.isNullOrBlank() && latitude == null && longitude == null && radiusKm == null
                    val cached = if (canUseCachedSearch) takerRepo.cachedSearch(loc, svc) else emptyList()
                    if (cached.isNotEmpty()) {
                        showedCached = true
                        _state.value = Result.Success(
                            SearchResult(
                                takers = cached,
                                featured = cached.filter { it.isFeatured == 1 }.ifEmpty { cached.take(6) },
                                total = cached.size,
                                page = 1,
                                totalPages = 1,
                                searchRadiusKm = radiusKm,
                                maxRadiusKm = radiusKm,
                            )
                        )
                    }
                }
                if (!showedCached) {
                    _state.value = Result.Loading
                }
                val result = takerRepo.fetchAndCache(
                    loc = loc,
                    date = date,
                    svc = svc,
                    serviceTypes = serviceTypes,
                    serviceMatchMode = serviceMatchMode,
                    trustFilter = trustFilter,
                    respondsFastOnly = respondsFastOnly,
                    availOnly = availOnly,
                    latitude = latitude,
                    longitude = longitude,
                    radiusKm = radiusKm,
                    page = page,
                )
                success = result is Result.Success
                _state.value = when (result) {
                    is Result.Success -> {
                        currentPage = result.data.page
                        totalPages = result.data.totalPages
                        accumulatedTakers = if (append) {
                            (accumulatedTakers + result.data.takers).distinctBy { it.id }
                        } else {
                            result.data.takers
                        }
                        accumulatedFeatured = if (append && accumulatedFeatured.isNotEmpty()) {
                            accumulatedFeatured
                        } else {
                            result.data.featured
                        }
                        Result.Success(
                            result.data.copy(
                                takers = accumulatedTakers,
                                featured = accumulatedFeatured,
                            )
                        )
                    }
                    else -> result
                }
            } finally {
                fetchGate.finish(gateKey, success)
            }
        }
    }

    fun clearFilters() = fetch(
        location = null,
        date_ = null,
        service = null,
        serviceTypes = emptyList(),
        serviceMatchMode = "smart",
        trustFilter = null,
        respondsFastOnly = false,
        availOnly = false,
    )

    fun hasFilters() = loc != null || date != null || svc != null || availOnly || latitude != null || longitude != null ||
        serviceTypes.isNotEmpty() || !trustFilter.isNullOrBlank() || respondsFastOnly
}
