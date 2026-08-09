package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.TakerRepository
import com.photoconnect.repository.Result
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class ProfileImageViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _uploadImageState = MutableLiveData<Result<ProfileImageData>>()
    val uploadImageState: LiveData<Result<ProfileImageData>> = _uploadImageState
    private val _removeImageState = MutableLiveData<Result<DeleteData>>()
    val removeImageState: LiveData<Result<DeleteData>> = _removeImageState

    fun uploadProfileImage(takerId: Int, scope: String, imageUri: android.net.Uri, context: android.content.Context) {
        _uploadImageState.value = Result.Loading
        viewModelScope.launch {
            _uploadImageState.value = takerRepo.uploadProfileImage(takerId, scope, imageUri, context)
        }
    }

    fun uploadClientProfileImage(clientId: Int, imageUri: android.net.Uri, context: android.content.Context) {
        _uploadImageState.value = Result.Loading
        viewModelScope.launch {
            _uploadImageState.value = takerRepo.uploadClientProfileImage(clientId, imageUri, context)
        }
    }

    fun removeProfileImage(takerId: Int) {
        _removeImageState.value = Result.Loading
        viewModelScope.launch {
            _removeImageState.value = takerRepo.removeProfileImage(takerId)
        }
    }
}