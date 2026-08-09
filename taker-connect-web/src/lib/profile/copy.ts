/**
 * Profile + verification copy mirrored verbatim from the mobile app's
 * res/values/strings.xml (edit_profile_*, verification_*, delete_account_*,
 * photo_scope_*, profile_photo_*).
 */

// Profile page
export const PROFILE_TITLE = "Your profile";
export const PROFILE_DESCRIPTION = "Manage your account and preferences.";
export const ACCOUNT_SETTINGS = "Account Settings";
export const PROFILE_PHOTO_OPTIONS = "Profile photo";
export const CHANGE_PHOTO = "Change Photo";
export const REMOVE_PHOTO = "Remove Photo";
export const REMOVE_PROFILE_PHOTO_TITLE = "Remove profile photo?";
export const REMOVE_PROFILE_PHOTO_MESSAGE = "Your current profile photo will be removed from your creator profile.";
export const PROFILE_PHOTO_REMOVED = "Profile photo removed";
export const EDIT_PROFILE_NAME_EMAIL = "Name & email";
export const EDIT_PROFILE_SERVICES = "Services & experience";
export const EDIT_PROFILE_LANGUAGES = "Languages";
export const EDIT_PROFILE_ADDRESS = "Address";
export const EDIT_PROFILE_SOCIAL = "Social accounts";
export const EDIT_PROFILE_NONE = "None";
export const EDIT_PROFILE_SERVICES_YEARS = (summary: string, years: number) => `${summary} / ${years} Years`;
export const NOT_FOUND = "Not found";
export const PHONE_NUMBER = "Phone Number *";
export const VERIFY_EMAIL = "Verify Email";
export const VERIFY_PHONE = "Verify Phone";
export const ENTER_OTP_CODE = "Enter 6-digit code";
export const SAVE_CHANGES = "Save Changes";
export const SAVED_CHANGES = "Saved changes";
export const NAME_REQUIRED = "Name is required";
export const CLIENT_ACCOUNT_DEFAULT_NAME = "Studio account";
export const PHOTO_SCOPE_TITLE = "Who can see this photo?";
export const PHOTO_SCOPE_PUBLIC = "Public - visible to all clients";
export const PHOTO_SCOPE_PROFILE_ONLY = "Profile-only - visible only to you";
export const PROFILE_PHOTO_UPDATED = "Profile photo updated!";
export const PROFILE_PHOTO_UPLOAD_FAILED = (message: string) => `Upload failed: ${message}`;
export const ADD_CUSTOM_SERVICE = "Add custom service";
export const SERVICE_OTHER_HINT = "Specify service type";
export const SELECT_AT_LEAST_ONE_SERVICE = "Select at least one service";
export const SELECT_SERVICES = "Select services";
export const WEBSITE = "Website";
export const ADDITIONAL_LINK_HINT = "Additional link";
export const ADDITIONAL_LINK_2_HINT = "Additional link 2";
export const DONE = "Done";
export const CANCEL = "Cancel";
export const DELETE = "Delete";
export const DELETE_ACCOUNT_TITLE = "Delete account?";
export const DELETE_ACCOUNT_MESSAGE = "This will disable your taker account and sign you out.";
export const DELETE_CLIENT_ACCOUNT_MESSAGE = "This will delete your client account and sign you out.";
export const ACCOUNT_DELETED = "Account deleted";
export const UPLOAD = "Upload";

// Identity OTP dialog statuses
export const EDIT_PROFILE_SENDING_CODE_EMAIL = (identity: string) => `Sending code to ${identity}`;
export const EDIT_PROFILE_SENDING_CODE_PHONE = (identity: string) => `Sending code to phone ${identity}`;
export const EDIT_PROFILE_OTP_SENDING = "Sending OTP...";
export const EDIT_PROFILE_OTP_SENT_EMAIL = (identity: string) =>
  `OTP sent to ${identity}. Please check your spam folder also. Enter the 6-digit code.`;
export const EDIT_PROFILE_OTP_SENT_PHONE = (identity: string) => `OTP sent to phone ${identity}. Enter the 6-digit code.`;
export const EDIT_PROFILE_OTP_VERIFYING = "Verifying OTP...";
export const EDIT_PROFILE_OTP_VERIFIED = "Verified. Tap Save Changes.";
export const INVALID_OTP = "Invalid or expired OTP";
export const DEMO_OTP_HINT = "Demo: any 6-digit code works";

// Verification
export const VERIFICATION_TITLE = "Verification";
export const VERIFICATION_SUBMIT_BUTTON = "Submit Verification";
export const VERIFICATION_SUBMIT_LEAVE_TITLE = "Submit before leaving?";
export const VERIFICATION_SUBMIT_LEAVE_BODY = "You have completed the form. Do you want to submit it now?";
export const VERIFICATION_UNSAVED_CHANGES_TITLE = "Unsaved Changes";
export const VERIFICATION_UNSAVED_CHANGES_BODY =
  "You have unsaved changes. Do you want to save them as a draft or discard them?";
export const LEAVE = "Leave";
export const SAVE_DRAFT = "Save Draft";
export const DRAFT_SAVED = "Draft saved";
export const DISCARD = "Discard";
export const INVALID_GST_NUMBER = "Enter a valid GST number";
export const VERIFICATION_ALREADY_COMPLETE = "Verification is already complete";
export const VERIFICATION_ALREADY_COMPLETE_BODY =
  "You are already verified. You do not need to submit verification again.";
export const VERIFICATION_PENDING_REVIEW = "Verification is already pending review";
export const VERIFICATION_GST_HINT_OPTIONAL = "GST Number (Optional)";
export const VERIFICATION_MAPS_LINK_HINT = "Google Maps Link";
export const VERIFICATION_PORTFOLIO_HINT = "Portfolio / Social Link";
export const VERIFICATION_PORTFOLIO_HELPER_UI = "Required - Website, Drive, Instagram, etc.";
export const ACTION_UPLOAD = "Upload";
export const ACTION_REMOVE = "Remove";
export const VERIFICATION_AADHAAR_CARD_TITLE = "Aadhaar Card (Front & Back)";
export const VERIFICATION_OWNER_AADHAAR_TITLE = "Owner Aadhaar (Front & Back)";
export const VERIFICATION_BUSINESS_DOCUMENT_TITLE = "Business Document (Shop License & Signature Board)";
export const VERIFICATION_AADHAAR_READY = "Aadhaar Ready";
export const VERIFICATION_BUSINESS_DOCUMENT_READY = "Business Document Ready";
export const VERIFICATION_SUBMITTED_SUCCESS = "Verification Submitted successfully";
export const VERIFICATION_SHOP_LICENSE_NEXT = "Shop License captured. Now capture Signature Board.";
export const VERIFICATION_AADHAAR_NEXT_BACK = "Front captured. Now capture Back of Aadhaar.";
export const VERIFICATION_COLLAGING = "Collaging images...";
export const VERIFICATION_COLLAGE_FAILED = "Failed to collage images.";
export const VERIFICATION_STATUS_REQUIRED = "Required";
export const VERIFICATION_STATUS_PENDING = "Pending admin review";
export const VERIFICATION_STATUS_APPROVED = "Approved";
export const VERIFICATION_STATUS_REJECTED = "Rejected";
export const VERIFICATION_STATUS_NOT_SUBMITTED = "Not submitted";
export const VERIFICATION_SOCIAL_OR_PORTFOLIO = "Social profile OR portfolio link";
export const VERIFICATION_LINK_HELPER = "Use Instagram, YouTube, or your portfolio website.";
export const VERIFICATION_BUSINESS_PROOF_OPTIONS = "GSTIN OR Google Maps link OR uploaded proof document";
export const VERIFICATION_OWNER_AADHAAR_HELPER =
  "Upload this separately from the business proof if you want owner identity reviewed.";
export const TAKER_VERIFICATION_BODY =
  "Take a fresh Aadhaar photo for admin review. Keep the full ID inside the frame, crop tightly after capture, and make sure the QR code is sharp and readable. Add a social profile OR portfolio link when requested.";
export const STUDIO_VERIFICATION_BODY =
  "Studio verification is reviewed by admin. Submit one business proof. Owner Aadhaar can also be uploaded for trusted studio checks. Upload JPG, PNG, WebP, or PDF under 5 MB.";
export const AND_WORD = "AND";
export const CAMERA_PICKER_TITLE = "Add document image";
export const GALLERY = "Gallery";
export const PHOTO_PICK_CAMERA = "Camera";
export const PHOTO_PICK_GALLERY = "Gallery";

// Privacy
export const PRIVACY = "Privacy";
export const PRIVACY_BODY = `TakerConnect privacy basics:

Profile visibility - Creator profile details, photos, services, ratings, verification badges, city, and public portfolio are shown to clients so they can choose and book. Client account details are not shown as a public profile.

Contact details - Phone and email are used for sign in, OTP verification, booking updates, support, and account recovery. They are not shown on public creator cards.

Bookings and events - Booking requests, event details, dates, status, and messages are shared only with the client, creator, and TakerConnect support or admin when needed to run the booking.

Posts, saved items, and likes - Creator posts are public. Your saved posts, liked posts, and favorite creators stay in your account and are used to personalize your experience.

Reviews - Reviews from completed bookings may appear on creator profiles. Anonymous review cards hide the reviewer name wherever the app shows them as anonymous.

Search, location, and filters - Nearby search uses the place or pincode you enter and the selected radius to rank creators. It does not make your exact live location public.

Notifications - Push notifications are used for OTP verification, booking updates, reviews, saved searches, and important account activity. Device tokens are used only to deliver those notifications.

Cache and offline data - The app may keep temporary images, profiles, bookings, events, and logs on this phone so screens open faster and offline notes work. Signing out clears local app data on this device.

Verification and documents - Studio proof and identity documents are sent for admin review only. They are used to verify trust badges and are not shown publicly.

Support and logs - If you contact support or open sync and app logs, diagnostic details may be used to fix account, upload, booking, or notification problems.

Account deletion - Deleting a creator account removes creator profile data, posts, portfolio images, cached image variants, empty folders, and related creator records handled by the server. Some booking, payment, dispute, or legal records may be retained when required.`;
