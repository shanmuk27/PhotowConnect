/**
 * Posts copy mirrored verbatim from the mobile app's res/values/strings.xml
 * (account_*, post_*, photo_source_error_message, write_caption_hint,
 * add_more_images, download_*).
 */

export const APP_NAME = "TakerConnect";

// Account tabs
export const ACCOUNT_POSTS = "Posts";
export const ACCOUNT_SAVED = "Saved";
export const ACCOUNT_LIKED = "Liked";
export const ACCOUNT_REVIEWS = "Reviews";
export const ACCOUNT_NEW_POST = "New Post";
export const ACCOUNT_NEW_BADGE = "New";
export const ACCOUNT_POST_HINT = "Show your best shoots with carousels, likes, and views.";

// Empty states
export const ACCOUNT_EMPTY_POSTS = "No posts yet. Create your first account post to build trust fast.";
export const ACCOUNT_EMPTY_POSTS_BODY =
  "Upload a sharp carousel, add a helpful caption, and let clients understand your style instantly.";
export const ACCOUNT_EMPTY_SAVED = "No saved posts yet";
export const ACCOUNT_EMPTY_SAVED_BODY = "Posts you save will appear here for quick access.";
export const ACCOUNT_EMPTY_LIKED = "No liked posts yet";
export const ACCOUNT_EMPTY_LIKED_BODY = "Posts and images you like will be grouped here.";
export const ACCOUNT_EMPTY_REVIEWS = "No reviews yet";
export const ACCOUNT_EMPTY_REVIEWS_BODY = "Reviews from completed bookings will appear here.";

// Create / edit post
export const EDIT_POST = "Edit Post";
export const SAVE_CHANGES = "Save Changes";
export const DELETE_POST = "Delete Post";
export const DELETE_POST_MESSAGE = "This post will be deleted permanently.";
export const POST_DELETED = "Post deleted";
export const POST_UPDATED = "Post updated";
export const SHARE_POST_ACTION = "Share Post";
export const WRITE_CAPTION_HINT = "Write a caption";
export const ADD_MORE_IMAGES = "Add More";
export const SELECTED_COUNT = (count: number) => `${count} selected`;
export const ONLY_8_IMAGES_ALLOWED = "Only 8 images are allowed in one post";
export const SELECT_IMAGES_TO_CREATE_POST = "Select images to create a post";
export const SELECT_AT_LEAST_ONE_IMAGE = "Select at least one image";
export const PHOTO_SOURCE_ERROR_MESSAGE = (count: number) =>
  `${count} file(s) skipped. Use photos with original camera metadata, including DSLR images shared as documents.`;
export const POST_UPLOAD_QUEUED = "Post upload started in background";
export const POST_UPLOAD_QUEUE_FAILED = "Could not start background upload";
export const POST_UPLOAD_PENDING = "This post is still uploading";
export const SHARE_POST_SIGN_IN_REQUIRED = "Sign in to TakerConnect to create a post from shared photos";
export const SHARE_POST_TAKER_ONLY = "Only creator accounts can post photos";
export const COULD_NOT_OPEN_POSTS = "Could not open posts";

// Interactions
export const SIGN_IN_LIKE_IMAGES = "Sign in to like images";
export const CANNOT_LIKE_OWN_IMAGE = "You cannot like your own image";
export const SIGN_IN_SAVE_POSTS = "Sign in to save posts";
export const CANNOT_SAVE_OWN_POST = "You cannot save your own post";
export const POST_SAVED_TOAST = "Post saved";
export const POST_REMOVED_SAVED_TOAST = "Post removed from saved";

// Generic actions
export const EDIT = "Edit";
export const DELETE = "Delete";
export const DOWNLOAD = "Download";
export const SHARE = "Share";

// Watermark download
export const DOWNLOAD_STARTED = "Download started";
export const DOWNLOAD_COMPLETE = "Download complete";
export const DOWNLOAD_NOT_AVAILABLE = "Download is not available for this post yet";
