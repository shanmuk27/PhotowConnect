package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.SearchRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class SearchAlertViewModel @Inject constructor(
    private val searchRepo: SearchRepository,
) : ViewModel() {
    private val _searchAlertState = MutableLiveData<Result<SearchAlertData>>()
    val searchAlertState: LiveData<Result<SearchAlertData>> = _searchAlertState

    fun saveSearchAlert(request: SearchAlertRequest) {
        _searchAlertState.value = Result.Loading
        viewModelScope.launch {
            _searchAlertState.value = searchRepo.saveSearchAlert(request)
        }
    }
}
