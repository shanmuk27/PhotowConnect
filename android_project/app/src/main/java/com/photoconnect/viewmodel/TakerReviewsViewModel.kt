package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.model.*
import com.photoconnect.network.*
import com.photoconnect.repository.Result
import com.photoconnect.repository.ReviewRepository
import com.photoconnect.utils.FetchGate
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.launch
import javax.inject.Inject

@HiltViewModel
class TakerReviewsViewModel @Inject constructor(
    private val reviewRepo: ReviewRepository,
) : ViewModel() {
    private val _reviews = MutableLiveData<Result<ReviewsResult>>()
    val reviews: LiveData<Result<ReviewsResult>> = _reviews
    private val _addReview = MutableLiveData<Result<IdData>>()
    val addReview: LiveData<Result<IdData>> = _addReview
    private val reviewsGate = FetchGate(60_000L)

    fun fetchReviews(tid: Int, page: Int? = null, limit: Int = 10, force: Boolean = false) {
        val key = "$tid|${page ?: 0}|$limit"
        if (!reviewsGate.tryStart(key, force)) return
        viewModelScope.launch {
            _reviews.value = Result.Loading
            var success = false
            try {
                val result = reviewRepo.fetch(
                    tid,
                    page,
                    limit,
                    cacheBust = if (force) System.currentTimeMillis() else null,
                )
                success = result is Result.Success
                _reviews.value = result
            } finally {
                reviewsGate.finish(key, success)
            }
        }
    }

    fun fetchStudioReviews(clientId: Int, page: Int = 1, limit: Int = 10, force: Boolean = false) {
        val key = "studio|$clientId|$page|$limit"
        if (!reviewsGate.tryStart(key, force)) return
        viewModelScope.launch {
            _reviews.value = Result.Loading
            var success = false
            try {
                val result = reviewRepo.fetchStudio(
                    clientId,
                    page,
                    limit,
                    cacheBust = if (force) System.currentTimeMillis() else null,
                )
                success = result is Result.Success
                _reviews.value = result
            } finally {
                reviewsGate.finish(key, success)
            }
        }
    }

    fun submitReview(r: AddReviewRequest) {
        _addReview.value = Result.Loading
        viewModelScope.launch {
            _addReview.value = reviewRepo.add(r)
        }
    }
}
