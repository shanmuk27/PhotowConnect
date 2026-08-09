package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.TrustRepository
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerTrustViewModel @Inject constructor(
    private val trustRepo: TrustRepository,
) : ViewModel() {
    private val _trustStatusState = MutableLiveData<Result<TrustStatusResult>>()
    val trustStatusState: LiveData<Result<TrustStatusResult>> = _trustStatusState
    private val _studioVerificationState = MutableLiveData<Result<TrustActionResult>>()
    val studioVerificationState: LiveData<Result<TrustActionResult>> = _studioVerificationState
    private val _takerVerificationState = MutableLiveData<Result<TrustActionResult>>()
    val takerVerificationState: LiveData<Result<TrustActionResult>> = _takerVerificationState
    private val _endorsementState = MutableLiveData<Result<TrustActionResult>>()
    val endorsementState: LiveData<Result<TrustActionResult>> = _endorsementState
    private val _verificationDocumentState = MutableLiveData<Result<TrustActionResult>>()
    val verificationDocumentState: LiveData<Result<TrustActionResult>> = _verificationDocumentState

    fun fetchTrustStatus(takerId: Int? = null, clientId: Int? = null, force: Boolean = false) {
        _trustStatusState.value = Result.Loading
        viewModelScope.launch {
            _trustStatusState.value = trustRepo.getTrustStatus(
                takerId,
                clientId,
                cacheBust = if (force) System.currentTimeMillis() else null,
            )
        }
    }

    fun submitStudioVerification(
        clientId: Int,
        verificationPath: String,
        gstin: String? = null,
        googleMapsUrl: String? = null,
        ownerAadhaarSubmitted: Boolean = false,
    ) {
        _studioVerificationState.value = Result.Loading
        viewModelScope.launch {
            _studioVerificationState.value = trustRepo.submitStudioVerification(
                clientId = clientId,
                verificationPath = verificationPath,
                gstin = gstin,
                googleMapsUrl = googleMapsUrl,
                ownerAadhaarSubmitted = ownerAadhaarSubmitted,
            )
        }
    }

    fun submitTakerVerification(takerId: Int, socialUrl: String, portfolioUrl: String?, aadhaarSubmitted: Boolean) {
        _takerVerificationState.value = Result.Loading
        viewModelScope.launch {
            _takerVerificationState.value = trustRepo.submitTakerVerification(takerId, socialUrl, portfolioUrl, aadhaarSubmitted)
        }
    }

    fun toggleTakerEndorsement(takerId: Int, clientId: Int, endorse: Boolean, emailOtp: String? = null) {
        _endorsementState.value = Result.Loading
        viewModelScope.launch {
            _endorsementState.value = trustRepo.toggleTakerEndorsement(takerId, clientId, endorse, emailOtp)
        }
    }

    fun uploadVerificationDocument(
        targetRole: String,
        targetId: Int,
        documentType: String,
        documentUri: android.net.Uri,
        context: android.content.Context,
    ) {
        _verificationDocumentState.value = Result.Loading
        viewModelScope.launch {
            _verificationDocumentState.value = trustRepo.uploadVerificationDocument(
                targetRole = targetRole,
                targetId = targetId,
                documentType = documentType,
                documentUri = documentUri,
                context = context,
            )
        }
    }
}
