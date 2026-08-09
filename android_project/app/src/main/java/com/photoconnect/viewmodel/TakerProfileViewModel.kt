package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.db.toModel
import com.photoconnect.model.*
import com.photoconnect.network.*
import com.photoconnect.repository.*
import com.photoconnect.utils.FetchGate
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerProfileViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _takerState = MutableLiveData<Result<Taker>>()
    val takerState: LiveData<Result<Taker>> = _takerState
    private val _updateState = MutableLiveData<Result<IdData>>()
    val updateState: LiveData<Result<IdData>> = _updateState
    private val takerGate = FetchGate(60_000L)

    fun fetchTakerProfile(takerId: Int, force: Boolean = false) {
        val key = takerId.toString()
        if (!takerGate.tryStart(key, force)) return
        _takerState.value = Result.Loading
        viewModelScope.launch {
            var success = false
            try {
                val result = takerRepo.fetchTakerProfile(
                    takerId,
                    cacheBust = if (force) System.currentTimeMillis() else null,
                )
                success = result is Result.Success
                _takerState.value = result
            } finally {
                takerGate.finish(key, success)
            }
        }
    }

    fun updateProfile(r: UpdateTakerRequest) {
        _updateState.value = Result.Loading
        viewModelScope.launch {
            val result = takerRepo.updateProfile(r)
            _updateState.value = result
            if (result is Result.Success) {
                fetchTakerProfile(r.takerId, force = true)
            }
        }
    }

    fun updateClientProfile(r: UpdateClientProfileRequest) {
        _updateState.value = Result.Loading
        viewModelScope.launch {
            _updateState.value = takerRepo.updateClientProfile(r)
        }
    }

    fun cachedTaker(tid: Int) = takerRepo.getTaker(tid).map { it?.toModel() }
}