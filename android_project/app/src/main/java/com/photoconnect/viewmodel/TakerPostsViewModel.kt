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
class TakerPostsViewModel @Inject constructor(
    private val takerRepo: TakerRepository,
) : ViewModel() {
    private val _takerPostsState = MutableLiveData<Result<TakerPostsResult>>()
    val takerPostsState: LiveData<Result<TakerPostsResult>> = _takerPostsState
    private val _accountPostActivityState = MutableLiveData<Result<AccountPostActivityResult>>()
    val accountPostActivityState: LiveData<Result<AccountPostActivityResult>> = _accountPostActivityState
    private val _createPostState = MutableLiveData<Result<TakerPostData>>()
    val createPostState: LiveData<Result<TakerPostData>> = _createPostState
    private val _togglePostLikeState = MutableLiveData<Result<ToggleTakerPostLikeData>>()
    val togglePostLikeState: LiveData<Result<ToggleTakerPostLikeData>> = _togglePostLikeState
    private val _togglePostImageLikeState = MutableLiveData<Result<ToggleTakerPostImageLikeData>>()
    val togglePostImageLikeState: LiveData<Result<ToggleTakerPostImageLikeData>> = _togglePostImageLikeState
    private val _togglePostSaveState = MutableLiveData<Result<ToggleTakerPostSaveData>>()
    val togglePostSaveState: LiveData<Result<ToggleTakerPostSaveData>> = _togglePostSaveState
    private val _recordPostViewState = MutableLiveData<Result<TakerPostViewData>>()
    val recordPostViewState: LiveData<Result<TakerPostViewData>> = _recordPostViewState
    private val _deletePostState = MutableLiveData<Result<Boolean>>()
    val deletePostState: LiveData<Result<Boolean>> = _deletePostState
    private val _updatePostState = MutableLiveData<Result<IdData>>()
    val updatePostState: LiveData<Result<IdData>> = _updatePostState

    fun fetchTakerPosts(
        takerId: Int,
        viewerRole: String? = null,
        viewerId: Int? = null,
        page: Int = 1,
        limit: Int = 12,
        forceNetwork: Boolean = false,
    ) {
        _takerPostsState.value = Result.Loading
        viewModelScope.launch {
            _takerPostsState.value = takerRepo.fetchTakerPosts(
                takerId,
                viewerRole,
                viewerId,
                page,
                limit,
                cacheBust = if (forceNetwork) System.currentTimeMillis() else null,
            )
        }
    }

    fun fetchAccountPostActivity(
        actorRole: String,
        actorId: Int,
        collection: String? = null,
        page: Int = 1,
        limit: Int = 12,
        forceNetwork: Boolean = false,
    ) {
        _accountPostActivityState.value = Result.Loading
        viewModelScope.launch {
            _accountPostActivityState.value = takerRepo.fetchAccountPostActivity(
                actorRole,
                actorId,
                collection,
                page,
                limit,
                cacheBust = if (forceNetwork) System.currentTimeMillis() else null,
            )
        }
    }

    fun uploadTakerPost(
        takerId: Int,
        caption: String?,
        imageUris: List<android.net.Uri>,
        context: android.content.Context,
    ) {
        _createPostState.value = Result.Loading
        viewModelScope.launch {
            _createPostState.value = takerRepo.uploadTakerPost(takerId, caption, imageUris, context)
        }
    }

    fun toggleTakerPostLike(postId: Int, actorRole: String, actorId: Int, like: Boolean) {
        _togglePostLikeState.value = Result.Loading
        viewModelScope.launch {
            _togglePostLikeState.value = takerRepo.toggleTakerPostLike(postId, actorRole, actorId, like)
        }
    }

    fun toggleTakerPostImageLike(imageId: Int, actorRole: String, actorId: Int, like: Boolean) {
        _togglePostImageLikeState.value = Result.Loading
        viewModelScope.launch {
            _togglePostImageLikeState.value = takerRepo.toggleTakerPostImageLike(imageId, actorRole, actorId, like)
        }
    }

    fun toggleTakerPostSave(postId: Int, actorRole: String, actorId: Int, save: Boolean) {
        _togglePostSaveState.value = Result.Loading
        viewModelScope.launch {
            _togglePostSaveState.value = takerRepo.toggleTakerPostSave(postId, actorRole, actorId, save)
        }
    }

    fun recordTakerPostView(postId: Int, viewerRole: String, viewerId: Int) {
        _recordPostViewState.value = Result.Loading
        viewModelScope.launch {
            _recordPostViewState.value = takerRepo.recordTakerPostView(postId, viewerRole, viewerId)
        }
    }

    fun deleteTakerPost(takerId: Int, postId: Int) {
        _deletePostState.value = Result.Loading
        viewModelScope.launch {
            _deletePostState.value = takerRepo.deleteTakerPost(takerId, postId)
        }
    }

    fun updateTakerPost(
        takerId: Int,
        postId: Int,
        caption: String?,
        keepImageIds: List<Int>,
        newImageUris: List<android.net.Uri>,
        context: android.content.Context,
    ) {
        _updatePostState.value = Result.Loading
        viewModelScope.launch {
            _updatePostState.value = takerRepo.updateTakerPost(
                takerId = takerId,
                postId = postId,
                caption = caption,
                keepImageIds = keepImageIds,
                newImageUris = newImageUris,
                context = context,
            )
        }
    }
}
