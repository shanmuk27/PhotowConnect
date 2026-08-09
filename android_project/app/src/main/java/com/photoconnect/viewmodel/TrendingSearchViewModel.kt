package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.SearchRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TrendingSearchViewModel @Inject constructor(
    private val searchRepo: SearchRepository,
) : ViewModel() {
    private val _trendingState = MutableLiveData<Result<TrendingSearchesResult>>()
    val trendingState: LiveData<Result<TrendingSearchesResult>> = _trendingState

    fun fetchTrendingSearches() {
        viewModelScope.launch {
            _trendingState.value = searchRepo.getTrendingSearches()
        }
    }

    fun recordSearchEvent(request: SearchEventRequest) {
        viewModelScope.launch {
            searchRepo.recordEvent(request)
        }
    }
}
