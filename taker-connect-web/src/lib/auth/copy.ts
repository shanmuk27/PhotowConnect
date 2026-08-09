/**
 * Auth copy mirrored verbatim from the mobile app's res/values/strings.xml
 * (login_*, register_*, otp_*, reset_*, login_support_*, verify_*).
 */

// Login
export const WELCOME_BACK = "Welcome back";
export const TAGLINE = "Find the best photographers near you";
export const LOGIN_AUTO_ROLE_HINT =
  "Sign in with your phone or email and password. We'll open the right home for you (client or creator) based on your account.";
export const LOGIN_IDENTITY_HINT = "Phone or email";
export const LOGIN_IDENTITY_REQUIRED = "Enter phone/email and password";
export const LOGIN_PASSWORD_REQUIRED = "Enter your password";
export const LOGIN = "Sign In";
export const OR_CONTINUE_WITH = "or continue with";
export const CONTINUE_WITH_GOOGLE = "Continue with Google";
export const GOOGLE_SIGN_IN_NOT_CONFIGURED = "Google sign-in is not configured yet.";
export const GUEST_BROWSE = "Browse as Guest";
export const LOGIN_SUPPORT_BUTTON = "Contact support";
export const NEW_TO_PHOTOCONNECT = "New to TakerConnect?";
export const SIGN_UP = "Create Account";
export const PASSWORD = "Password *";
export const FORGOT_PASSWORD = "Forgot Password?";
export const WELCOME_DEMO_SIGNED_IN = "Signed in";
export const GUEST_MODE = "Browsing as guest";

// Forgot password
export const FORGOT_PASSWORD_TITLE = "Reset your password";
export const FORGOT_PASSWORD_BODY =
  "Enter your registered phone or email. We will send a one-time code to confirm it is you.";
export const RESET_IDENTITY_HINT = "Phone or email";
export const SEND_RESET_CODE = "Send reset code";
export const RESET_CODE_SENT = "Code sent. Enter it below with your new password.";
export const RESET_CODE_SENT_EMAIL =
  "Code sent. Enter it below with your new password. Please check your spam folder also.";
export const RESET_OTP_HINT = "6-digit code";
export const RESET_PASSWORD = "Reset password";
export const RESET_PASSWORD_SENDING_CODE = "Sending reset code...";
export const RESET_PASSWORD_VERIFYING_CODE = "Verifying code...";
export const RESET_PASSWORD_CODE_VERIFIED = "Code verified. Enter your new password.";
export const RESET_PASSWORD_VERIFY_CODE_FIRST = "Verify the 6-digit code first";
export const RESET_PASSWORD_UPDATING = "Updating password...";
export const RESET_PASSWORD_SUCCESS = "Password updated. Please sign in.";

// Support
export const LOGIN_SUPPORT_TITLE = "Contact support";
export const LOGIN_SUPPORT_BODY =
  "Can't sign in or need help? Enter an email or phone number, describe the problem, and we'll receive your message with safe diagnostic logs.";
export const LOGIN_SUPPORT_CONTACT_HINT = "Email or phone";
export const LOGIN_SUPPORT_PROBLEM_HINT = "What happened?";
export const LOGIN_SUPPORT_CONTACT_REQUIRED = "Enter an email or phone number";
export const LOGIN_SUPPORT_CONTACT_INVALID = "Enter a valid email or 10-digit phone number";
export const LOGIN_SUPPORT_PROBLEM_REQUIRED = "Please describe the problem";
export const HELP_SUPPORT_SEND = "Send";
export const LOGIN_SUPPORT_SENDING = "Sending support request...";
export const LOGIN_SUPPORT_SENT = "Support request sent. We'll contact you soon.";
export const LOGIN_SUPPORT_FAILED = "Could not send support request. Please try again.";
export const CANCEL = "Cancel";

// Shared validation / OTP
export const ERROR_PHONE = "Enter a valid 10-digit mobile number";
export const ERROR_EMAIL = "Enter a valid email address";
export const ERROR_PASSWORD_SHORT = "Password must be at least 6 characters";
export const ERROR_PASSWORDS_NO_MATCH = "Passwords do not match";
export const INVALID_OTP = "Invalid or expired OTP";
export const OTP_TIMER = "Code expires in ";
export const OTP_EXPIRED = "Code expired. Tap Verify to send again.";
export const OTP_SEND_FAILED_RETRY =
  "Could not send OTP to this number. Please check the number and try again.";
export const VERIFY = "Verify";
export const REENTER = "Re-enter";
export const VERIFIED = "Verified";

// Demo hint (web-only, no SMS/email in this demo)
export const DEMO_OTP_HINT = "Demo: any 6-digit code works";

// Register
export const REGISTER_FLOW_TITLE = "Join TakerConnect";
export const REGISTER_FLOW_SUBTITLE = "A simple setup for your TakerConnect account";
export const REGISTER_STEP_COUNTER = "Step {current} of {total}";
export const REGISTER_STEP_ROLE_TITLE = "Choose your path";
export const REGISTER_STEP_ROLE_DESC =
  "Tell us whether you are here to book creators or offer your work.";
export const REGISTER_ROLE_CLIENT = "I want to hire";
export const REGISTER_ROLE_CREATOR = "I am a creator";
export const REGISTER_ROLE_FOOTER = "Choose how you plan to use the platform.";
export const REGISTER_STEP_CONTACT_TITLE = "Your contact details";
export const REGISTER_STEP_CONTACT_DESC =
  "Verify your phone and email so your account stays protected.";
export const FULL_NAME = "Full Name *";
export const PHONE_NUMBER = "Phone Number *";
export const PHONE_OTP_HINT = "Enter 6-digit phone OTP";
export const EMAIL_ADDRESS = "Email Address *";
export const EMAIL_OTP_HINT = "Enter 6-digit email OTP";
export const PHONE_OTP_SENT = "Verification code sent to your phone";
export const EMAIL_OTP_SENT =
  "Verification code sent to your email. Please check your spam folder also.";
export const PHONE_VERIFIED_SUCCESS = "Phone verified successfully";
export const EMAIL_VERIFIED_SUCCESS = "Email verified successfully";
export const VERIFY_PHONE_FIRST = "Please verify your phone number first";
export const VERIFY_EMAIL_FIRST = "Please verify your email first";
export const NAME_REQUIRED = "Name is required";
export const EMAIL_REQUIRED = "Email is required";
export const REGISTER_STEP_SECURITY_TITLE = "Create a secure password";
export const REGISTER_STEP_SECURITY_DESC =
  "Use a password you can remember and others cannot guess.";
export const REGISTER_SECURITY_FOOTER =
  "Use at least 6 characters. Mix letters, numbers, and symbols when you can.";
export const CONFIRM_PASSWORD = "Confirm Password *";
export const REGISTER_STEP_LOCATION_TITLE = "Where are you based?";
export const REGISTER_STEP_LOCATION_DESC =
  "Enter your pincode and we will fill the correct city and state.";
export const REGISTER_PINCODE_REQUIRED = "Pincode *";
export const REGISTER_PINCODE_INVALID = "Enter a valid 6-digit pincode";
export const REGISTER_AREA_REQUIRED = "Area / locality *";
export const REGISTER_CITY_REQUIRED = "City *";
export const REGISTER_STATE_REQUIRED = "State *";
export const REGISTER_CITY_MISSING = "City is required";
export const REGISTER_STATE_MISSING = "State is required";
export const LOCATION_LOOKUP_FAILED = "Could not find this pincode";
export const LOCATION_MATCH_REQUIRED = "Use the city and state found for this pincode";
export const REGISTER_STEP_SERVICE_TITLE = "Show your work style";
export const REGISTER_STEP_SERVICE_DESC =
  "Pick your services and add the links clients should see first.";
export const REGISTER_SERVICE_TYPES_HINT = "Service types *";
export const REGISTER_YEARS_EXP_HINT = "Years of experience *";
export const REGISTER_LANGUAGES_HINT = "Languages spoken (Optional)";
export const PORTFOLIO_URL = "Portfolio URL (optional)";
export const ADD_ANOTHER_LINK = "Add another link";
export const REGISTER_MAX_LINKS = "Maximum 3 links allowed";
export const SELECT_AT_LEAST_ONE_SERVICE = "Select at least one service";
export const SELECT_SERVICES = "Select services";
export const SERVICE_PICKER_SEARCH_HINT = "Search services";
export const RESET_FILTERS = "Reset";
export const DONE = "Done";
export const ADD_CUSTOM_SERVICE = "Add custom service";
export const SERVICE_OTHER_HINT = "Specify service type";
export const NEXT = "Next";
export const BACK = "Back";
export const REGISTER = "Complete Registration";
export const ALREADY_HAVE_ACCOUNT = "Already have an account? Sign In";
export const REGISTER_SUCCESS_SIGN_IN = "Registered! Please sign in.";

// Language picker
export const AUTH_LANGUAGE_BUTTON = "Language";
export const LANGUAGE_SYSTEM_DEFAULT = "System default";
export const LANGUAGE_SEARCH_HINT = "Search languages...";
export const LANGUAGE_INDIA_SUPPORT_NOTE =
  "Supports major Indian languages with English fallback for missing translations.";
export const ACCOUNT_FEATURE_COMING_SOON = "This section is coming soon.";
