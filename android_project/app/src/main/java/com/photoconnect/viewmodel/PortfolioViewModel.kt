package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.TakerRepository
import com.photoconnect.repository.Result
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class PortfolioViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _portfolioState = MutableLiveData<Result<PortfolioResult>>()
    val portfolioState: LiveData<Result<PortfolioResult>> = _portfolioState
    private val _portfolioUploadState = MutableLiveData<Result<PortfolioSample>>()
    val portfolioUploadState: LiveData<Result<PortfolioSample>> = _portfolioUploadState
    private val _portfolioDeleteState = MutableLiveData<Result<Boolean>>()
    val portfolioDeleteState: LiveData<Result<Boolean>> = _portfolioDeleteState

    fun fetchPortfolio(takerId: Int) {
        _portfolioState.value = Result.Loading
        viewModelScope.launch {
            _portfolioState.value = takerRepo.fetchPortfolio(takerId)
        }
    }

    fun uploadPortfolioSample(
        takerId: Int,
        caption: String?,
        imageUri: android.net.Uri,
        context: android.content.Context
    ) {
        _portfolioUploadState.value = Result.Loading
        viewModelScope.launch {
            _portfolioUploadState.value = takerRepo.uploadPortfolioSample(takerId, caption, imageUri, context)
        }
    }

    fun deletePortfolioSample(takerId: Int, sampleId: Int) {
        _portfolioDeleteState.value = Result.Loading
        viewModelScope.launch {
            _portfolioDeleteState.value = takerRepo.deletePortfolioSample(takerId, sampleId)
        }
    }
}