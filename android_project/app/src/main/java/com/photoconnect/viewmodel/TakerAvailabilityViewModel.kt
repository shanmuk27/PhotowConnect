package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.AvailabilityRepository
import com.photoconnect.repository.Result
import com.photoconnect.utils.FetchGate
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerAvailabilityViewModel @Inject constructor(
    private val availRepo: AvailabilityRepository,
) : ViewModel() {
    private val _avail = MutableLiveData<Result<AvailabilityResult>>()
    val avail: LiveData<Result<AvailabilityResult>> = _avail
    private val availabilityGate = FetchGate(60_000L)

    fun fetchAvailability(tid: Int, month: String? = null, force: Boolean = false) {
        val key = "$tid|${month.orEmpty()}"
        if (!availabilityGate.tryStart(key, force)) return
        viewModelScope.launch {
            _avail.value = Result.Loading
            var success = false
            try {
                val result = availRepo.fetch(tid, month)
                success = result is Result.Success
                _avail.value = result
            } finally {
                availabilityGate.finish(key, success)
            }
        }
    }

    fun cachedAvailability(tid: Int) = availRepo.getCached(tid)
}
