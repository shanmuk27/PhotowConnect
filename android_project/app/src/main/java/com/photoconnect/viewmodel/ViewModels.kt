package com.photoconnect.viewmodel

import androidx.lifecycle.*
import com.photoconnect.db.toModel
import com.photoconnect.model.*
import com.photoconnect.network.*
import com.photoconnect.repository.*
import com.photoconnect.utils.FetchGate
import com.photoconnect.utils.SessionManager
import dagger.hilt.android.lifecycle.HiltViewModel
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch
import java.util.UUID
import javax.inject.Inject

@HiltViewModel
class AuthViewModel @Inject constructor(
    private val authRepo: AuthRepository,
    private val session: SessionManager,
) : ViewModel() {
    private val _loginState = MutableLiveData<Result<LoginData>>()
    val loginState: LiveData<Result<LoginData>> = _loginState
    private val _regTakerState = MutableLiveData<Result<IdData>>()
    val regTakerState: LiveData<Result<IdData>> = _regTakerState
    private val _regClientState = MutableLiveData<Result<IdData>>()
    val regClientState: LiveData<Result<IdData>> = _regClientState
    private val _identityState = MutableLiveData<Result<IdentityTakenData>>()
    val identityState: LiveData<Result<IdentityTakenData>> = _identityState

    fun login(role: String, identity: String, password: String) {
        _loginState.value = Result.Loading
        viewModelScope.launch {
            val r = authRepo.login(role, identity, password)
            if (r is Result.Success) {
                val data = r.data
                fun profileString(profile: Map<String, Any?>?, key: String): String? =
                    profile?.get(key)?.toString()?.takeIf { it.isNotBlank() && it != "null" }
                val firstTaker = data.profiles.takers.firstOrNull()
                val firstClient = data.profiles.clients.firstOrNull()
                val displayName = data.user.name?.takeIf { it.isNotBlank() }
                    ?: profileString(firstTaker, "full_name")
                    ?: profileString(firstClient, "name")
                    ?: ""
                session.saveSession(
                    role = role, // Assuming role comes from the request for backwards compatibility
                    userId = data.user.id,
                    name = displayName,
                    phone = data.user.phone ?: "",
                    email = data.user.email ?: "",
                    takerProfileId = firstTaker?.get("id")?.toString()?.toDoubleOrNull()?.toInt() ?: 0,
                    clientProfileId = firstClient?.get("id")?.toString()?.toDoubleOrNull()?.toInt() ?: 0,
                    profileImageUrl = profileString(firstTaker ?: firstClient, "profile_image_url"),
                    profileThumbUrl = profileString(firstTaker ?: firstClient, "profile_thumb_url"),
                    accessToken = data.accessToken,
                    refreshToken = data.refreshToken,
                )
                viewModelScope.launch { authRepo.registerDeviceForPush() }
            }
            _loginState.value = r
        }
    }

    /** Role is resolved on the server (`auto`). */
    fun loginAuto(identity: String, password: String) = login("auto", identity, password)

    fun googleLogin(idToken: String) {
        _loginState.value = Result.Loading
        viewModelScope.launch {
            val r = authRepo.googleLogin(idToken)
            if (r is Result.Success) {
                val data = r.data
                fun profileString(profile: Map<String, Any?>?, key: String): String? =
                    profile?.get(key)?.toString()?.takeIf { it.isNotBlank() && it != "null" }
                val firstTaker = data.profiles.takers.firstOrNull()
                val firstClient = data.profiles.clients.firstOrNull()
                val displayName = data.user.name?.takeIf { it.isNotBlank() }
                    ?: profileString(firstTaker, "full_name")
                    ?: profileString(firstClient, "name")
                    ?: ""
                session.saveSession(
                    role = "auto", // the user will need to select if they have multiple, but for now just auto
                    userId = data.user.id,
                    name = displayName,
                    phone = data.user.phone ?: "",
                    email = data.user.email ?: "",
                    takerProfileId = firstTaker?.get("id")?.toString()?.toDoubleOrNull()?.toInt() ?: 0,
                    clientProfileId = firstClient?.get("id")?.toString()?.toDoubleOrNull()?.toInt() ?: 0,
                    profileImageUrl = profileString(firstTaker ?: firstClient, "profile_image_url"),
                    profileThumbUrl = profileString(firstTaker ?: firstClient, "profile_thumb_url"),
                    accessToken = data.accessToken,
                    refreshToken = data.refreshToken,
                )
                viewModelScope.launch { authRepo.registerDeviceForPush() }
            }
            _loginState.value = r
        }
    }

    fun checkIdentityForRegistration(phone: String, email: String?) {
        _identityState.value = Result.Loading
        viewModelScope.launch { _identityState.value = authRepo.checkIdentity(phone, email) }
    }

    fun registerTaker(r: RegisterTakerRequest) {
        _regTakerState.value = Result.Loading
        viewModelScope.launch { _regTakerState.value = authRepo.registerTaker(r) }
    }
    fun registerClient(r: RegisterClientRequest) {
        _regClientState.value = Result.Loading
        viewModelScope.launch { _regClientState.value = authRepo.registerClient(r) }
    }

    private val _sendOtpState = MutableLiveData<Result<SendOtpData>>()
    val sendOtpState: LiveData<Result<SendOtpData>> = _sendOtpState

    private val _verifyOtpState = MutableLiveData<Result<OtpVerificationData>>()
    val verifyOtpState: LiveData<Result<OtpVerificationData>> = _verifyOtpState

    private val _sendEmailOtpState = MutableLiveData<Result<SendOtpData>>()
    val sendEmailOtpState: LiveData<Result<SendOtpData>> = _sendEmailOtpState

    private val _verifyEmailOtpState = MutableLiveData<Result<OtpVerificationData>>()
    val verifyEmailOtpState: LiveData<Result<OtpVerificationData>> = _verifyEmailOtpState

    private val _resetPasswordState = MutableLiveData<Result<ResetPasswordData>>()
    val resetPasswordState: LiveData<Result<ResetPasswordData>> = _resetPasswordState

    fun sendOtp(phone: String, purpose: String = "registration") {
        _sendOtpState.value = Result.Loading
        viewModelScope.launch { _sendOtpState.value = authRepo.sendOtp(phone, purpose) }
    }

    fun verifyOtp(phone: String, otp: String) {
        _verifyOtpState.value = Result.Loading
        viewModelScope.launch { _verifyOtpState.value = authRepo.verifyOtp(phone, otp) }
    }

    fun sendEmailOtp(email: String, purpose: String = "registration") {
        _sendEmailOtpState.value = Result.Loading
        viewModelScope.launch { _sendEmailOtpState.value = authRepo.sendEmailOtp(email, purpose) }
    }

    fun verifyEmailOtp(email: String, otp: String) {
        _verifyEmailOtpState.value = Result.Loading
        viewModelScope.launch { _verifyEmailOtpState.value = authRepo.verifyEmailOtp(email, otp) }
    }

    fun resetPassword(
        identity: String,
        otp: String,
        newPassword: String,
        phoneVerificationToken: String? = null,
    ) {
        _resetPasswordState.value = Result.Loading
        viewModelScope.launch {
            _resetPasswordState.value = authRepo.resetPassword(identity, otp, newPassword, phoneVerificationToken)
        }
    }
}

@HiltViewModel
class NotificationViewModel @Inject constructor(
    private val repo: NotificationRepository,
    private val session: SessionManager,
) : ViewModel() {
    private val _notificationsState = MutableLiveData<Result<NotificationsResult>>()
    val notificationsState: LiveData<Result<NotificationsResult>> = _notificationsState
    private val notificationsGate = FetchGate(45_000L)

    private val _markReadState = MutableLiveData<Result<NotificationReadData>>()
    val markReadState: LiveData<Result<NotificationReadData>> = _markReadState

    private data class NotificationTarget(val role: String, val profileId: Int)

    private fun notificationTargets(): List<NotificationTarget> {
        val targets = mutableListOf<NotificationTarget>()
        fun add(role: String, profileId: Int) {
            if (role !in setOf(SessionManager.ROLE_CLIENT, SessionManager.ROLE_TAKER)) return
            if (profileId <= 0) return
            if (targets.none { it.role == role && it.profileId == profileId }) {
                targets += NotificationTarget(role, profileId)
            }
        }

        when (session.getRole()) {
            SessionManager.ROLE_TAKER -> add(SessionManager.ROLE_TAKER, session.getTakerActorId())
            SessionManager.ROLE_CLIENT -> add(SessionManager.ROLE_CLIENT, session.getClientActorId())
        }
        add(SessionManager.ROLE_TAKER, session.getTakerProfileId())
        add(SessionManager.ROLE_CLIENT, session.getClientProfileId())
        return targets
    }

    fun fetchNotifications(force: Boolean = false) {
        if (!session.isLoggedIn() || session.isGuest()) {
            _notificationsState.value = Result.Success(
                NotificationsResult(
                    notifications = emptyList(),
                    total = 0,
                    unreadCount = 0,
                )
            )
            return
        }
        val key = "notifications:${session.getRole()}:${session.getUserId()}:${session.getTakerProfileId()}:${session.getClientProfileId()}"
        if (!notificationsGate.tryStart(key, force)) return
        _notificationsState.value = Result.Loading
        viewModelScope.launch {
            var success = false
            try {
                val targets = notificationTargets()
                val result = if (targets.isEmpty()) {
                    repo.fetchAll()
                } else {
                    val allNotifications = mutableListOf<NotificationItem>()
                    var total = 0
                    var unreadCount = 0
                    var firstError: Result.Error? = null

                    targets.forEach { target ->
                        when (val targetResult = repo.fetchAll(target.role, target.profileId)) {
                            is Result.Success -> {
                                allNotifications += targetResult.data.notifications
                                total += targetResult.data.total
                                unreadCount += targetResult.data.unreadCount
                            }
                            is Result.Error -> {
                                if (firstError == null) firstError = targetResult
                            }
                            Result.Loading -> Unit
                        }
                    }

                    if (allNotifications.isEmpty() && firstError != null) {
                        firstError
                    } else {
                        Result.Success(
                            NotificationsResult(
                                notifications = allNotifications
                                    .distinctBy { "${it.recipientRole}:${it.id}" }
                                    .sortedWith(
                                        compareBy<NotificationItem> { it.isRead }
                                            .thenByDescending { it.createdAt }
                                            .thenByDescending { it.id }
                                    ),
                                total = total,
                                unreadCount = unreadCount,
                                page = 1,
                                limit = allNotifications.size.coerceAtLeast(1),
                                totalPages = 1,
                            )
                        )
                    }
                }
                success = result is Result.Success
                _notificationsState.value = result
            } finally {
                notificationsGate.finish(key, success)
            }
        }
    }

    fun markRead(notification: NotificationItem) {
        markRead(notification.id, notification.recipientRole, notification.recipientId)
    }

    fun markRead(notificationId: Int, recipientRole: String? = null, recipientId: Int? = null) {
        if (!session.isLoggedIn() || session.isGuest()) {
            _markReadState.value = Result.Error("Notification profile not available")
            return
        }
        _markReadState.value = Result.Loading
        notificationsGate.invalidate()
        viewModelScope.launch {
            _markReadState.value = repo.markRead(notificationId, recipientRole, recipientId)
        }
    }

    fun markAllRead() {
        if (!session.isLoggedIn() || session.isGuest()) {
            _markReadState.value = Result.Error("Notification profile not available")
            return
        }
        _markReadState.value = Result.Loading
        notificationsGate.invalidate()
        viewModelScope.launch {
            val targets = notificationTargets()
            if (targets.isEmpty()) {
                _markReadState.value = repo.markAllRead()
                return@launch
            }

            var updatedCount = 0
            var firstError: Result.Error? = null
            targets.forEach { target ->
                when (val result = repo.markAllRead(target.role, target.profileId)) {
                    is Result.Success -> updatedCount += result.data.updatedCount
                    is Result.Error -> if (firstError == null) firstError = result
                    Result.Loading -> Unit
                }
            }
            _markReadState.value = if (firstError != null && updatedCount == 0) {
                firstError
            } else {
                Result.Success(
                    NotificationReadData(
                        notificationId = 0,
                        isRead = true,
                        updatedCount = updatedCount,
                        markAll = true,
                    )
                )
            }
        }
    }
}

@HiltViewModel
class BookingViewModel @Inject constructor(
    private val repo: BookingRepository,
    private val session: SessionManager,
    private val trustRepo: TrustRepository,
) : ViewModel() {
    private val _bookState = MutableLiveData<Result<BookingData>>()
    val bookState: LiveData<Result<BookingData>> = _bookState
    private val _placedState = MutableLiveData<Result<BookingsResult>>()
    val placedState: LiveData<Result<BookingsResult>> = _placedState
    private val _receivedState = MutableLiveData<Result<BookingsResult>>()
    val receivedState: LiveData<Result<BookingsResult>> = _receivedState
    private val _updateState = MutableLiveData<Result<BookingStatusData>>()
    val updateState: LiveData<Result<BookingStatusData>> = _updateState
    private val _studioReviewState = MutableLiveData<Result<TrustActionResult>>()
    val studioReviewState: LiveData<Result<TrustActionResult>> = _studioReviewState
    private val placedBookingsGate = FetchGate(30_000L)
    private val receivedBookingsGate = FetchGate(30_000L)
    private var bookJob: Job? = null
    private var updateJob: Job? = null

    fun book(
        takerId: Int,
        date: String,
        svc: String,
        dayPart: String = "full_day",
        loc: String? = null,
        notes: String? = null,
        takerName: String? = null,
    ) {
        if (bookJob?.isActive == true) return
        val clientProfileId = session.getClientProfileId()
        if (clientProfileId == 0) {
            _bookState.value = Result.Error("Client profile not available for booking")
            return
        }
        _bookState.value = Result.Loading
        placedBookingsGate.invalidate()
        bookJob = viewModelScope.launch {
            _bookState.value = repo.book(
                BookTakerRequest(
                    clientId = clientProfileId,
                    takerId = takerId,
                    bookingDate = date,
                    serviceType = svc,
                    dayPart = dayPart,
                    eventLocation = loc,
                    notes = notes,
                    takerName = takerName,
                )
            )
        }
    }
    fun fetchPlacedBookings(force: Boolean = false) {
        if (!session.hasClientFeatures()) {
            _placedState.value = Result.Success(BookingsResult(emptyList(), 0))
            return
        }
        val key = "placed:${session.getClientProfileId()}"
        if (!placedBookingsGate.tryStart(key, force)) return
        _placedState.value = Result.Loading
        viewModelScope.launch {
            var success = false
            try {
                val result = repo.fetchAll(clientId = session.getClientProfileId())
                success = result is Result.Success
                _placedState.value = result
            } finally {
                placedBookingsGate.finish(key, success)
            }
        }
    }
    fun fetchReceivedBookings(force: Boolean = false) {
        if (!session.isTaker()) return
        val takerId = session.getTakerActorId()
        val key = "received:$takerId"
        if (!receivedBookingsGate.tryStart(key, force)) return
        _receivedState.value = Result.Loading
        viewModelScope.launch {
            var success = false
            try {
                val result = repo.fetchAll(takerId = takerId)
                success = result is Result.Success
                _receivedState.value = result
            } finally {
                receivedBookingsGate.finish(key, success)
            }
        }
    }
    fun updateBookingStatus(bookingId: Int, status: String, asTaker: Boolean) {
        if (updateJob?.isActive == true) return
        val actorId = if (asTaker) session.getTakerActorId() else session.getClientActorId()
        if (actorId == 0) {
            _updateState.value = Result.Error("This account cannot update that booking")
            return
        }
        _updateState.value = Result.Loading
        placedBookingsGate.invalidate()
        receivedBookingsGate.invalidate()
        updateJob = viewModelScope.launch {
            _updateState.value = repo.updateStatus(
                UpdateBookingStatusRequest(
                    bookingId = bookingId,
                    status = status,
                    actorRole = if (asTaker) SessionManager.ROLE_TAKER else SessionManager.ROLE_CLIENT,
                    actorId = actorId,
                )
            )
        }
    }

    fun submitStudioReview(clientId: Int, rating: Int, comment: String?) {
        val takerId = session.getTakerActorId()
        if (clientId <= 0 || takerId <= 0) {
            _studioReviewState.value = Result.Error("Studio review needs a completed booking")
            return
        }
        _studioReviewState.value = Result.Loading
        viewModelScope.launch {
            _studioReviewState.value = trustRepo.addStudioReview(clientId, takerId, rating, comment)
        }
    }

    fun cachedPlacedBookings() = repo.getByClient(session.getClientProfileId())
    fun cachedReceivedBookings() = repo.getByTaker(session.getTakerActorId())
}

@HiltViewModel
class EventViewModel @Inject constructor(
    private val repo: EventRepository,
    private val session: SessionManager,
) : ViewModel() {
    private val _eventsState = MutableLiveData<Result<EventsResult>>()
    val eventsState: LiveData<Result<EventsResult>> = _eventsState
    private val _saveState = MutableLiveData<Result<EventIdData>>()
    val saveState: LiveData<Result<EventIdData>> = _saveState
    private val _deleteState = MutableLiveData<Result<DeleteData>>()
    val deleteState: LiveData<Result<DeleteData>> = _deleteState
    private val eventsGate = FetchGate(30_000L)
    private var saveJob: Job? = null
    private var deleteJob: Job? = null

    private fun actorIdForCurrentRole(): Int =
        if (session.isTaker()) session.getTakerActorId() else session.getClientActorId()

    fun cachedEvents() = repo.getCached(session.getRole(), actorIdForCurrentRole(), session.getClientProfileId())

    fun fetchEvents(scope: String = "all", force: Boolean = false) {
        val actorId = actorIdForCurrentRole()
        val key = "events:${session.getRole()}:$actorId:${session.getClientProfileId()}:$scope"
        if (!eventsGate.tryStart(key, force)) return
        _eventsState.value = Result.Loading
        viewModelScope.launch {
            var success = false
            try {
                val result = repo.fetchAll(
                    session.getRole(),
                    actorId,
                    scope,
                    session.getClientProfileId(),
                )
                success = result is Result.Success
                _eventsState.value = result
            } finally {
                eventsGate.finish(key, success)
            }
        }
    }

    fun saveEvent(request: UpsertEventRequest) {
        if (saveJob?.isActive == true) return
        _saveState.value = Result.Loading
        eventsGate.invalidate()
        val requestToSave = if ((request.eventId ?: 0) <= 0 && request.clientRequestId.isNullOrBlank()) {
            request.copy(clientRequestId = UUID.randomUUID().toString())
        } else {
            request
        }
        saveJob = viewModelScope.launch {
            _saveState.value = if ((requestToSave.eventId ?: 0) > 0) {
                repo.update(
                    requestToSave,
                    session.getRole(),
                    actorIdForCurrentRole(),
                    session.getClientProfileId(),
                )
            } else {
                repo.create(
                    requestToSave,
                    session.getRole(),
                    actorIdForCurrentRole(),
                    session.getClientProfileId(),
                )
            }
        }
    }

    fun deleteEvent(eventId: Int) {
        if (deleteJob?.isActive == true) return
        _deleteState.value = Result.Loading
        eventsGate.invalidate()
        deleteJob = viewModelScope.launch {
            _deleteState.value = repo.delete(eventId)
        }
    }

    fun clearOfflineNotes() {
        viewModelScope.launch { repo.clearOfflineNotes() }
    }
}

@HiltViewModel
class AvailabilityViewModel @Inject constructor(
    private val availRepo: AvailabilityRepository,
    private val bookRepo: BookingRepository,
    private val session: SessionManager,
) : ViewModel() {
    private val _avail  = MutableLiveData<Result<AvailabilityResult>>()
    val avail: LiveData<Result<AvailabilityResult>> = _avail
    private val _update = MutableLiveData<Result<CountData>>()
    val update: LiveData<Result<CountData>> = _update
    val takerBookings = bookRepo.getByTaker(session.getTakerActorId())
    private val availabilityGate = FetchGate(45_000L)
    private val bookingsGate = FetchGate(30_000L)
    private var updateJob: Job? = null

    fun fetch(month: String? = null, force: Boolean = false) {
        val takerId = session.getTakerActorId()
        val key = "$takerId|${month.orEmpty()}"
        if (!availabilityGate.tryStart(key, force)) return
        viewModelScope.launch {
            _avail.value = Result.Loading
            var success = false
            try {
                val result = availRepo.fetch(takerId, month)
                success = result is Result.Success
                _avail.value = result
            } finally {
                availabilityGate.finish(key, success)
            }
        }
    }
    fun cached() = availRepo.getCached(session.getTakerActorId())
    fun fetchBookings(force: Boolean = false) {
        if (!session.isTaker()) return
        val takerId = session.getTakerActorId()
        val key = "dashboard-bookings:$takerId"
        if (!bookingsGate.tryStart(key, force)) return
        viewModelScope.launch {
            var success = false
            try {
                success = bookRepo.fetchAll(takerId = takerId) is Result.Success
            } finally {
                bookingsGate.finish(key, success)
            }
        }
    }
    fun updateDates(entries: List<AvailabilityEntry>, refreshMonth: String? = null) {
        if (updateJob?.isActive == true) return
        _update.value = Result.Loading
        availabilityGate.invalidate()
        bookingsGate.invalidate()
        updateJob = viewModelScope.launch {
            val takerId = session.getTakerActorId()
            availRepo.applyLocal(takerId, entries)
            when (val remote = availRepo.syncRemote(takerId, entries)) {
                is Result.Success -> {
                    _update.value = remote
                    if (remote.data.skippedBookedCount > 0) {
                        availRepo.discardLocalOverrides(takerId, entries)
                        refreshMonth?.let { fetch(it, force = true) }
                    }
                }
                is Result.Error -> {
                    _update.value = remote
                    availRepo.discardLocalOverrides(takerId, entries)
                    refreshMonth?.let { fetch(it, force = true) }
                }
                Result.Loading -> Unit
            }
        }
    }
}

@HiltViewModel
class PincodeViewModel @Inject constructor(private val repo: PincodeRepository) : ViewModel() {
    private val _result = MutableLiveData<List<PostOffice>>()
    val result: LiveData<List<PostOffice>> = _result
    private val _loading = MutableLiveData(false)
    val loading: LiveData<Boolean> = _loading
    private val cache = mutableMapOf<String, List<PostOffice>>()

    fun lookup(pincode: String) {
        if (pincode.length != 6) return
        val key = "pin:${pincode.trim()}"
        cache[key]?.let {
            _loading.value = false
            _result.value = it
            return
        }
        _loading.value = true
        viewModelScope.launch {
            val rows = repo.lookup(pincode)
            if (rows.isNotEmpty()) cache[key] = rows
            _result.value = rows
            _loading.value = false
        }
    }

    fun searchPlace(place: String) {
        val clean = place.trim()
        if (clean.length < 3) return
        val key = "place:${clean.lowercase()}"
        cache[key]?.let {
            _loading.value = false
            _result.value = it
            return
        }
        _loading.value = true
        viewModelScope.launch {
            val rows = repo.searchPlace(clean)
            if (rows.isNotEmpty()) cache[key] = rows
            _result.value = rows
            _loading.value = false
        }
    }
}

@HiltViewModel
class PlaceSuggestionViewModel @Inject constructor(private val repo: PlaceSuggestionRepository) : ViewModel() {
    private val _places = MutableLiveData<List<NominatimPlace>>()
    val places: LiveData<List<NominatimPlace>> = _places
    private val cache = mutableMapOf<String, List<NominatimPlace>>()

    fun searchPlaces(query: String) {
        val clean = query.trim()
        if (clean.length < 3) return
        val key = clean.lowercase()
        cache[key]?.let {
            _places.value = it
            return
        }
        viewModelScope.launch {
            val rows = repo.searchPlaces(clean)
            cache[key] = rows
            _places.value = rows
        }
    }
}

private fun Map<String, Any?>.number(key: String): Int =
    when (val value = this[key]) {
        is Double -> value.toInt()
        is Int -> value
        is Long -> value.toInt()
        else -> 0
    }

private fun Map<String, Any?>.text(key: String): String =
    (this[key] as? String)?.trim().orEmpty()
