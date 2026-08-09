package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.network.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.TakerRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerAccountViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _deleteAccountState = MutableLiveData<Result<Boolean>>()
    val deleteAccountState: LiveData<Result<Boolean>> = _deleteAccountState
    private val _reportUserState = MutableLiveData<Result<IdData>>()
    val reportUserState: LiveData<Result<IdData>> = _reportUserState

    fun deleteTakerAccount(takerId: Int) {
        _deleteAccountState.value = Result.Loading
        viewModelScope.launch {
            _deleteAccountState.value = when (val result = takerRepo.deleteTakerAccount(takerId)) {
                is Result.Success -> Result.Success(result.data.deleted)
                is Result.Error -> result
                Result.Loading -> Result.Loading
            }
        }
    }

    fun deleteClientAccount(clientId: Int) {
        _deleteAccountState.value = Result.Loading
        viewModelScope.launch {
            _deleteAccountState.value = when (val result = takerRepo.deleteClientAccount(clientId)) {
                is Result.Success -> Result.Success(result.data.deleted)
                is Result.Error -> result
                Result.Loading -> Result.Loading
            }
        }
    }

    fun submitUserReport(
        targetRole: String,
        targetId: Int,
        reason: String,
        details: String? = null,
        contextType: String? = null,
        contextId: Int? = null,
    ) {
        _reportUserState.value = Result.Loading
        viewModelScope.launch {
            _reportUserState.value = takerRepo.submitUserReport(
                SubmitUserReportRequest(
                    targetRole = targetRole,
                    targetId = targetId,
                    reason = reason,
                    details = details,
                    contextType = contextType,
                    contextId = contextId,
                )
            )
        }
    }
}
