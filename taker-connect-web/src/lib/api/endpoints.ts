/**
 * Endpoint map matching the PHP API consumed by the mobile app.
 * Paths are relative to NEXT_PUBLIC_API_BASE_URL (the php_api origin).
 */
export const endpoints = {
  auth: {
    login: "login.php",
    refreshToken: "refreshToken.php",
    registerTaker: "registerTaker.php",
    registerClient: "registerClient.php",
    sendOtp: "sendOtp.php",
    verifyOtp: "verifyOtp.php",
    sendEmailOtp: "sendEmailOtp.php",
    verifyEmailOtp: "verifyEmailOtp.php",
    resetPassword: "resetPassword.php",
    googleAuth: "googleAuth.php",
  },
  profile: {
    updateTaker: "updateTakerProfile.php",
    updateClient: "updateClientProfile.php",
    uploadProfileImage: "uploadProfileImage.php",
    uploadClientProfileImage: "uploadClientProfileImage.php",
    removeProfileImage: "removeProfileImage.php",
    deleteAccount: "deleteTakerAccount.php",
  },
  search: {
    searchTakers: "searchTakers.php",
    trending: "getTrendingSearches.php",
    recordEvent: "recordSearchEvent.php",
    saveAlert: "saveSearchAlert.php",
  },
  taker: {
    profile: "getTakerProfile.php",
    updateAvailability: "updateAvailability.php",
    availability: "getAvailability.php",
    trustStatus: "getTrustStatus.php",
    portfolio: "getPortfolio.php",
    uploadPortfolioSample: "uploadPortfolioSample.php",
  },
  booking: {
    book: "bookTaker.php",
    updateStatus: "updateBookingStatus.php",
    list: "getBookings.php",
  },
  events: {
    list: "getEvents.php",
    create: "createEvent.php",
    update: "updateEvent.php",
    delete: "deleteEvent.php",
  },
  reviews: {
    add: "addReview.php",
    addStudio: "addStudioReview.php",
    list: "getReviews.php",
    studioList: "getStudioReviews.php",
  },
  trust: {
    submitStudio: "submitStudioVerification.php",
    submitTaker: "submitTakerVerification.php",
    toggleEndorsement: "toggleTakerEndorsement.php",
    uploadDocument: "uploadVerificationDocument.php",
  },
  favorites: {
    status: "getFavoriteStatus.php",
    toggle: "toggleFavorite.php",
  },
  notifications: {
    list: "getNotifications.php",
    markRead: "markNotificationRead.php",
    registerDevice: "registerDeviceToken.php",
  },
  posts: {
    upload: "uploadTakerPost.php",
    list: "getTakerPosts.php",
    accountActivity: "getAccountPostActivity.php",
    toggleLike: "toggleTakerPostLike.php",
    toggleImageLike: "toggleTakerPostImageLike.php",
    toggleSave: "toggleTakerPostSave.php",
    recordView: "recordTakerPostView.php",
    update: "updateTakerPost.php",
  },
  support: {
    submitTicket: "submitHelpTicket.php",
    submitReport: "submitUserReport.php",
    listTickets: "getHelpTickets.php",
  },
  identity: {
    check: "identityCheck.php",
  },
} as const;

export type EndpointGroup = keyof typeof endpoints;
