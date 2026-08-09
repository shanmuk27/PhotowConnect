package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.repository.FavoriteRepository
import com.photoconnect.repository.Result
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerFavoritesViewModel @Inject constructor(
    private val favRepo: FavoriteRepository,
) : ViewModel() {
    private val _favoriteStatusState = MutableLiveData<Result<FavoriteStatusData>>()
    val favoriteStatusState: LiveData<Result<FavoriteStatusData>> = _favoriteStatusState
    private val _toggleFavoriteState = MutableLiveData<Result<FavoriteStatusData>>()
    val toggleFavoriteState: LiveData<Result<FavoriteStatusData>> = _toggleFavoriteState

    fun fetchFavoriteStatus(takerId: Int, actorRole: String, actorId: Int) {
        _favoriteStatusState.value = Result.Loading
        viewModelScope.launch {
            _favoriteStatusState.value = favRepo.fetchFavoriteStatus(takerId, actorRole, actorId)
        }
    }

    fun toggleFavoriteRemote(takerId: Int, actorRole: String, actorId: Int, favorite: Boolean) {
        _toggleFavoriteState.value = Result.Loading
        favRepo.toggleFavoriteDurable(takerId, actorRole, actorId, favorite) { result ->
            _toggleFavoriteState.postValue(result)
        }
    }

    fun isFavorite(uid: Int, tid: Int) = favRepo.isFavorite(uid, tid)

    fun toggleFavorite(uid: Int, tid: Int, isFav: Boolean) {
        viewModelScope.launch {
            if (isFav) favRepo.removeFavorite(uid, tid) else favRepo.addFavorite(uid, tid)
        }
    }
}
