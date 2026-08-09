<?php
require_once 'config.php';
require_once 'trustHelpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

if (pc_request_exceeds_post_max_size()) {
    pc_log_upload_failure('uploadPortfolioSample', 'Request exceeded post_max_size before form fields were parsed');
    $limit = pc_upload_limit_data();
    respond(false, 'Portfolio image could not be reduced enough. Required under ' . $limit['required_max_label'] . ', current upload is ' . $limit['current_label'] . '.', $limit, 413);
}

$takerId = (int)($_POST['taker_id'] ?? 0);
if ($takerId <= 0) {
    respond(false, 'Missing taker_id', [], 422);
}

$caption = trim((string)($_POST['caption'] ?? ''));
if ((function_exists('mb_strlen') ? mb_strlen($caption) : strlen($caption)) > 255) {
    respond(false, 'Caption is too long', [], 422);
}

if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
    pc_respond_upload_error('uploadPortfolioSample', (int)($_FILES['image']['error'] ?? UPLOAD_ERR_NO_FILE), 'portfolio image');
}

$file = $_FILES['image'];
if ($file['size'] > 8 * 1024 * 1024) {
    respond(false, 'Image must be under 8 MB', [], 422);
}

$mimeType = pc_detect_verification_upload_mime_type($file['tmp_name'], (string)($file['name'] ?? ''));
if (!in_array($mimeType, ['image/jpeg', 'image/png', 'image/webp'], true)) {
    respond(false, 'Only JPEG, PNG or WebP images are allowed', [], 422);
}
if (!function_exists('imagecreatetruecolor') && $mimeType !== 'image/jpeg') {
    respond(false, 'Portfolio upload currently supports JPEG photos on this server. Please upload a JPG image.', [], 422);
}
$sizeInfo = @getimagesize($file['tmp_name']);
if (!is_array($sizeInfo) || empty($sizeInfo[0]) || empty($sizeInfo[1])) {
    respond(false, 'Could not read image dimensions', [], 422);
}
if (((int)$sizeInfo[0] * (int)$sizeInfo[1]) > 50000000) {
    respond(false, 'Image is too large. Please choose a smaller image.', [], 422);
}

$auth = requireAuthenticatedUser();
$db = getDB();
authorizeTaker($db, $auth, $takerId);
rateLimit('portfolio_upload_user:' . (int)$auth['user_id'], 'portfolio-upload', 30, 3600);
$check = $db->prepare('SELECT id FROM takers WHERE id=? AND is_active=1 LIMIT 1');
$check->execute([$takerId]);
if (!$check->fetch()) {
    respond(false, 'Taker not found', [], 404);
}

$hash = bin2hex(random_bytes(8));
$baseDir = getProjectRootPath();
$uploadDir = $baseDir . '/PhotoConnectImages/photos/original/portfolio_samples/' . $takerId;
if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true)) {
    pc_log_upload_failure('uploadPortfolioSample', 'Cannot create storage directory', [
        'directory' => $uploadDir,
        'parent_writable' => is_writable(dirname($uploadDir)) ? 1 : 0,
    ]);
    respond(false, 'Cannot create portfolio storage directory. Check server folder permissions.', [], 422);
}

$filePath = $uploadDir . '/sample_' . $hash . '.jpg';
if (function_exists('imagecreatetruecolor')) {
    $src = match ($mimeType) {
        'image/jpeg' => @imagecreatefromjpeg($file['tmp_name']),
        'image/png'  => @imagecreatefrompng($file['tmp_name']),
        'image/webp' => @imagecreatefromwebp($file['tmp_name']),
        default      => false,
    };
    if (!$src) {
        respond(false, 'Could not read image data', [], 422);
    }

    $srcW = imagesx($src);
    $srcH = imagesy($src);
    $ratio = min(1600 / max(1, $srcW), 1600 / max(1, $srcH), 1.0);
    $dstW = max(1, (int)round($srcW * $ratio));
    $dstH = max(1, (int)round($srcH * $ratio));
    $out = imagecreatetruecolor($dstW, $dstH);
    imagecopyresampled($out, $src, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);
    imagedestroy($src);

    if (!imagejpeg($out, $filePath, 86)) {
        imagedestroy($out);
        pc_log_upload_failure('uploadPortfolioSample', 'Could not save portfolio image', [
            'target_directory_writable' => is_writable($uploadDir) ? 1 : 0,
        ]);
        respond(false, 'Could not save portfolio image. Check server folder permissions.', [], 422);
    }
    imagedestroy($out);
} elseif (!@copy($file['tmp_name'], $filePath)) {
    pc_log_upload_failure('uploadPortfolioSample', 'Could not copy portfolio image without GD', [
        'target_directory_writable' => is_writable($uploadDir) ? 1 : 0,
    ]);
    respond(false, 'Could not save portfolio image. Check server folder permissions.', [], 422);
}

$relativeImagePath = 'PhotoConnectImages/photos/original/portfolio_samples/' . $takerId . '/sample_' . $hash . '.jpg';
$imageUrl = buildServedImageUrl($relativeImagePath);

try {
    $stmt = $db->prepare(
        'INSERT INTO portfolio_samples (taker_id, image_url, caption)
         VALUES (?, ?, ?)'
    );
    $stmt->execute([$takerId, $relativeImagePath, $caption !== '' ? $caption : null]);
    $sampleId = (int)$db->lastInsertId();
} catch (PDOException $e) {
    pc_delete_image_and_cache($filePath);
    pc_log_runtime_error('uploadPortfolioSample DB error: ' . $e->getMessage());
    respond(false, 'Could not save portfolio post right now. Please try again.', [], 422);
}

respond(true, 'Portfolio post uploaded', [
    'id' => $sampleId,
    'taker_id' => $takerId,
    'image_url' => $imageUrl,
    'caption' => $caption !== '' ? $caption : null,
]);
