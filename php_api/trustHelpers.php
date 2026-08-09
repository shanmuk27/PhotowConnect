<?php

function ensureTrustSchema(PDO $db): void
{
    $db->exec("
        CREATE TABLE IF NOT EXISTS taker_verifications (
            taker_id INT UNSIGNED PRIMARY KEY,
            aadhaar_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted',
            aadhaar_front_url VARCHAR(512) DEFAULT NULL,
            portfolio_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted',
            portfolio_photo_count INT UNSIGNED NOT NULL DEFAULT 0,
            portfolio_device_summary VARCHAR(255) DEFAULT NULL,
            portfolio_checked_at DATETIME DEFAULT NULL,
            social_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted',
            social_url VARCHAR(500) DEFAULT NULL,
            admin_notes TEXT DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_taker_verifications_taker FOREIGN KEY(taker_id) REFERENCES takers(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $db->exec("
        CREATE TABLE IF NOT EXISTS taker_endorsements (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            taker_id INT UNSIGNED NOT NULL,
            client_id INT UNSIGNED NOT NULL,
            booking_id INT UNSIGNED NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_taker_endorsement_client(taker_id, client_id),
            UNIQUE KEY uq_taker_endorsement_booking(booking_id),
            INDEX idx_taker_endorsements_taker(taker_id, created_at),
            INDEX idx_taker_endorsements_client(client_id, created_at),
            CONSTRAINT fk_taker_endorsements_taker FOREIGN KEY(taker_id) REFERENCES takers(id) ON DELETE CASCADE,
            CONSTRAINT fk_taker_endorsements_client FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE,
            CONSTRAINT fk_taker_endorsements_booking FOREIGN KEY(booking_id) REFERENCES bookings(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $db->exec("
        CREATE TABLE IF NOT EXISTS taker_portfolio_evidence (
            image_id INT UNSIGNED PRIMARY KEY,
            taker_id INT UNSIGNED NOT NULL,
            has_camera_exif TINYINT(1) NOT NULL DEFAULT 0,
            device_make VARCHAR(120) DEFAULT NULL,
            device_model VARCHAR(160) DEFAULT NULL,
            captured_at DATETIME DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_taker_portfolio_evidence_taker(taker_id, has_camera_exif),
            CONSTRAINT fk_taker_portfolio_evidence_image FOREIGN KEY(image_id) REFERENCES taker_post_images(id) ON DELETE CASCADE,
            CONSTRAINT fk_taker_portfolio_evidence_taker FOREIGN KEY(taker_id) REFERENCES takers(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $db->exec("
        CREATE TABLE IF NOT EXISTS studio_verifications (
            client_id INT UNSIGNED PRIMARY KEY,
            business_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted',
            verification_path ENUM('gst','shop_license','google_maps','manual') DEFAULT NULL,
            gstin VARCHAR(20) DEFAULT NULL,
            gst_certificate_url VARCHAR(512) DEFAULT NULL,
            shop_license_url VARCHAR(512) DEFAULT NULL,
            google_maps_url VARCHAR(500) DEFAULT NULL,
            signboard_url VARCHAR(512) DEFAULT NULL,
            owner_aadhaar_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted',
            owner_aadhaar_url VARCHAR(512) DEFAULT NULL,
            admin_notes TEXT DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_studio_verifications_client FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    $db->exec("
        CREATE TABLE IF NOT EXISTS studio_reviews (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            client_id INT UNSIGNED NOT NULL,
            taker_id INT UNSIGNED NOT NULL,
            booking_id INT UNSIGNED NOT NULL,
            rating TINYINT UNSIGNED NOT NULL,
            comment TEXT DEFAULT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_studio_review_booking(booking_id),
            INDEX idx_studio_reviews_client(client_id, created_at),
            INDEX idx_studio_reviews_taker(taker_id, created_at),
            CONSTRAINT fk_studio_reviews_client FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE CASCADE,
            CONSTRAINT fk_studio_reviews_taker FOREIGN KEY(taker_id) REFERENCES takers(id) ON DELETE CASCADE,
            CONSTRAINT fk_studio_reviews_booking FOREIGN KEY(booking_id) REFERENCES bookings(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");

    pc_ensure_trust_columns($db);
}

function pc_ensure_trust_columns(PDO $db): void
{
    pc_ensure_table_columns($db, 'taker_verifications', [
        'aadhaar_status' => "ALTER TABLE taker_verifications ADD COLUMN aadhaar_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted' AFTER taker_id",
        'aadhaar_front_url' => 'ALTER TABLE taker_verifications ADD COLUMN aadhaar_front_url VARCHAR(512) DEFAULT NULL AFTER aadhaar_status',
        'portfolio_status' => "ALTER TABLE taker_verifications ADD COLUMN portfolio_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted' AFTER aadhaar_front_url",
        'portfolio_photo_count' => 'ALTER TABLE taker_verifications ADD COLUMN portfolio_photo_count INT UNSIGNED NOT NULL DEFAULT 0 AFTER portfolio_status',
        'portfolio_device_summary' => 'ALTER TABLE taker_verifications ADD COLUMN portfolio_device_summary VARCHAR(255) DEFAULT NULL AFTER portfolio_photo_count',
        'portfolio_checked_at' => 'ALTER TABLE taker_verifications ADD COLUMN portfolio_checked_at DATETIME DEFAULT NULL AFTER portfolio_device_summary',
        'social_status' => "ALTER TABLE taker_verifications ADD COLUMN social_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted' AFTER portfolio_checked_at",
        'social_url' => 'ALTER TABLE taker_verifications ADD COLUMN social_url VARCHAR(500) DEFAULT NULL AFTER social_status',
        'admin_notes' => 'ALTER TABLE taker_verifications ADD COLUMN admin_notes TEXT DEFAULT NULL AFTER social_url',
        'created_at' => 'ALTER TABLE taker_verifications ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER admin_notes',
        'updated_at' => 'ALTER TABLE taker_verifications ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    ]);

    pc_ensure_table_columns($db, 'studio_verifications', [
        'business_status' => "ALTER TABLE studio_verifications ADD COLUMN business_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted' AFTER client_id",
        'verification_path' => "ALTER TABLE studio_verifications ADD COLUMN verification_path ENUM('gst','shop_license','google_maps','manual') DEFAULT NULL AFTER business_status",
        'gstin' => 'ALTER TABLE studio_verifications ADD COLUMN gstin VARCHAR(20) DEFAULT NULL AFTER verification_path',
        'gst_certificate_url' => 'ALTER TABLE studio_verifications ADD COLUMN gst_certificate_url VARCHAR(512) DEFAULT NULL AFTER gstin',
        'shop_license_url' => 'ALTER TABLE studio_verifications ADD COLUMN shop_license_url VARCHAR(512) DEFAULT NULL AFTER gst_certificate_url',
        'google_maps_url' => 'ALTER TABLE studio_verifications ADD COLUMN google_maps_url VARCHAR(500) DEFAULT NULL AFTER shop_license_url',
        'signboard_url' => 'ALTER TABLE studio_verifications ADD COLUMN signboard_url VARCHAR(512) DEFAULT NULL AFTER google_maps_url',
        'owner_aadhaar_status' => "ALTER TABLE studio_verifications ADD COLUMN owner_aadhaar_status ENUM('not_submitted','pending','approved','rejected') NOT NULL DEFAULT 'not_submitted' AFTER signboard_url",
        'owner_aadhaar_url' => 'ALTER TABLE studio_verifications ADD COLUMN owner_aadhaar_url VARCHAR(512) DEFAULT NULL AFTER owner_aadhaar_status',
        'admin_notes' => 'ALTER TABLE studio_verifications ADD COLUMN admin_notes TEXT DEFAULT NULL AFTER owner_aadhaar_url',
        'created_at' => 'ALTER TABLE studio_verifications ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER admin_notes',
        'updated_at' => 'ALTER TABLE studio_verifications ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    ]);

    pc_ensure_table_columns($db, 'taker_portfolio_evidence', [
        'taker_id' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN taker_id INT UNSIGNED NOT NULL DEFAULT 0 AFTER image_id',
        'has_camera_exif' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN has_camera_exif TINYINT(1) NOT NULL DEFAULT 0 AFTER taker_id',
        'device_make' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN device_make VARCHAR(120) DEFAULT NULL AFTER has_camera_exif',
        'device_model' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN device_model VARCHAR(160) DEFAULT NULL AFTER device_make',
        'captured_at' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN captured_at DATETIME DEFAULT NULL AFTER device_model',
        'created_at' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER captured_at',
        'updated_at' => 'ALTER TABLE taker_portfolio_evidence ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    ]);

    pc_ensure_table_columns($db, 'taker_endorsements', [
        'booking_id' => 'ALTER TABLE taker_endorsements ADD COLUMN booking_id INT UNSIGNED DEFAULT NULL AFTER client_id',
    ]);
}

function pc_ensure_table_columns(PDO $db, string $tableName, array $columns): void
{
    if (!tableExists($db, $tableName, true)) {
        return;
    }

    foreach ($columns as $column => $sql) {
        if (!tableHasColumn($db, $tableName, (string)$column, true)) {
            $db->exec($sql);
        }
    }
}

function ensureBookingClientVerificationSchema(PDO $db): void
{
    if (!tableHasColumn($db, 'bookings', 'client_verification_stage')) {
        try {
            $db->exec("ALTER TABLE bookings ADD COLUMN client_verification_stage VARCHAR(32) NOT NULL DEFAULT 'unverified' AFTER status");
        } catch (Throwable $e) {
            // Another request may have added it first.
        }
        tableHasColumn($db, 'bookings', 'client_verification_stage', true);
    }
}

function pc_studio_booking_stage(array $studioTrust): string
{
    $stage = strtolower(trim((string)($studioTrust['stage'] ?? 'unverified')));
    return in_array($stage, ['business_verified', 'trusted'], true) ? $stage : 'unverified';
}

function pc_public_url_valid(string $url): bool
{
    $url = trim($url);
    if ($url === '') return false;
    if (!preg_match('#^https?://#i', $url)) {
        $url = 'https://' . $url;
    }
    return filter_var($url, FILTER_VALIDATE_URL) !== false;
}

function pc_normalize_public_url(?string $url): ?string
{
    $url = trim((string)$url);
    if ($url === '') return null;
    if (!preg_match('#^https?://#i', $url)) {
        $url = 'https://' . $url;
    }
    return filter_var($url, FILTER_VALIDATE_URL) !== false ? $url : null;
}

function pc_is_supported_social_url(?string $url): bool
{
    $url = pc_normalize_public_url($url);
    if ($url === null) return false;
    $host = strtolower((string)parse_url($url, PHP_URL_HOST));
    $endsWith = function (string $value, string $suffix): bool {
        return $suffix === '' || substr($value, -strlen($suffix)) === $suffix;
    };
    return $host === 'instagram.com'
        || $endsWith($host, '.instagram.com')
        || $host === 'youtube.com'
        || $endsWith($host, '.youtube.com')
        || $host === 'youtu.be'
        || $endsWith($host, '.youtu.be');
}

function pc_valid_gstin(string $gstin): bool
{
    $gstin = strtoupper(trim($gstin));
    if (!preg_match('/^[0-3][0-9][A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/', $gstin)) {
        return false;
    }
    $chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    $factor = 2;
    $sum = 0;
    for ($i = 13; $i >= 0; $i--) {
        $codePoint = strpos($chars, $gstin[$i]);
        if ($codePoint === false) return false;
        $addend = $factor * $codePoint;
        $factor = $factor === 2 ? 1 : 2;
        $sum += intdiv($addend, 36) + ($addend % 36);
    }
    $checkCodePoint = (36 - ($sum % 36)) % 36;
    return $gstin[14] === $chars[$checkCodePoint];
}

function pc_verification_private_root(): string
{
    return getProjectRootPath() . DIRECTORY_SEPARATOR . 'PhotoConnectPrivate' . DIRECTORY_SEPARATOR . 'verification_docs';
}

function pc_verification_private_roots(): array
{
    return array_values(array_unique([
        pc_verification_private_root(),
    ]));
}

function pc_prepare_verification_storage_root(string $root): bool
{
    if (!is_dir($root) && !@mkdir($root, 0750, true)) {
        return false;
    }
    if (!is_writable($root)) {
        return false;
    }

    $denyFile = rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . '.htaccess';
    if (!is_file($denyFile)) {
        @file_put_contents($denyFile, "Require all denied\nDeny from all\n");
        @chmod($denyFile, 0640);
    }

    $indexFile = rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR . 'index.html';
    if (!is_file($indexFile)) {
        @file_put_contents($indexFile, '');
        @chmod($indexFile, 0640);
    }

    return true;
}

function pc_verification_private_relative_path(string $targetRole, int $targetId, string $documentType, string $extension): string
{
    $safeRole = preg_replace('/[^a-z_]/', '', strtolower($targetRole)) ?: 'unknown';
    $safeType = preg_replace('/[^a-z_]/', '', strtolower($documentType)) ?: 'document';
    $safeExt = preg_replace('/[^a-z0-9]/', '', strtolower($extension)) ?: 'bin';
    return $safeRole . '/' . $targetId . '/' . $safeType . '_' . bin2hex(random_bytes(16)) . '.' . $safeExt;
}

function pc_verification_private_absolute_path(string $relativePath): ?string
{
    $relativePath = ltrim(str_replace('\\', '/', trim($relativePath)), '/');
    if ($relativePath === '' || strpos($relativePath, '..') !== false) {
        return null;
    }
    foreach (pc_verification_private_roots() as $root) {
        $fullPath = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
        $parent = realpath(dirname($fullPath));
        $realRoot = realpath($root);
        if ($realRoot === false || $parent === false || !pc_string_starts_with($parent, $realRoot)) {
            continue;
        }
        if (is_file($fullPath)) {
            return $fullPath;
        }
    }
    return null;
}

function pc_delete_verification_private_file(?string $relativePath): void
{
    $relativePath = ltrim(str_replace('\\', '/', trim((string)$relativePath)), '/');
    if ($relativePath === '' || strpos($relativePath, '..') !== false) {
        return;
    }
    foreach (pc_verification_private_roots() as $root) {
        $absolutePath = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
        $directory = dirname($absolutePath);
        $realRoot = realpath($root);
        $realDirectory = realpath($directory);
        if ($realRoot === false || $realDirectory === false || !pc_string_starts_with($realDirectory, $realRoot)) {
            continue;
        }
        if (is_file($absolutePath)) {
            @unlink($absolutePath);
        }
        pc_remove_empty_directories_up_to($directory, $root);
    }
}

function pc_send_verification_approval_message(PDO $db, string $targetRole, int $targetId, string $stage = ''): void
{
    $targetRole = $targetRole === 'studio' ? 'studio' : 'taker';
    if ($targetRole === 'taker') {
        $stmt = $db->prepare(
            'SELECT t.full_name AS name, u.email
             FROM takers t
             JOIN users u ON u.id=t.user_id
             WHERE t.id=?
             LIMIT 1'
        );
        $recipientRole = 'taker';
        $title = 'Verification approved';
        $message = 'Your creator verification has been approved.';
        $subject = 'Taker Connect creator verification approved';
        $headline = 'Your creator verification is approved';
        $body = 'Your Taker Connect creator verification has been approved. Your trust badge is now active in the app.';
    } else {
        $stmt = $db->prepare(
            'SELECT c.name, u.email
             FROM clients c
             JOIN users u ON u.id=c.user_id
             WHERE c.id=?
             LIMIT 1'
        );
        $recipientRole = 'client';
        $title = 'Studio verification approved';
        $message = 'Your studio verification has been approved.';
        $subject = 'Taker Connect studio verification approved';
        $headline = 'Your studio verification is approved';
        $body = 'Your Taker Connect studio verification has been approved. You can now contact creators and send booking requests with verified status.';
    }

    createNotification(
        $db,
        $recipientRole,
        $targetId,
        'verification_approved',
        $title,
        $message,
        ['stage' => $stage !== '' ? $stage : 'approved']
    );

    $stmt->execute([$targetId]);
    $row = $stmt->fetch();
    $email = trim((string)($row['email'] ?? ''));
    if ($email === '') {
        return;
    }

    $name = trim((string)($row['name'] ?? 'Taker Connect user')) ?: 'Taker Connect user';
    $safeName = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $safeBody = htmlspecialchars($body, ENT_QUOTES, 'UTF-8');
    $htmlBody = "<p style=\"margin:0 0 14px;\">Hello {$safeName},</p>"
        . "<p style=\"margin:0 0 14px;\">{$safeBody}</p>"
        . "<p style=\"margin:0;\">Thank you for keeping your Taker Connect profile trusted and up to date.</p>";
    $html = function_exists('pc_email_template')
        ? pc_email_template($headline, $htmlBody, ['preheader' => $headline])
        : $htmlBody;
    $text = "Hello {$name},\n\n{$body}\n\nThank you for keeping your Taker Connect profile trusted and up to date.";
    pc_send_email($email, $subject, $html, $text);
}

function pc_maybe_send_taker_verification_approval(PDO $db, int $takerId, ?string $previousStage = null): array
{
    $trust = pc_taker_trust_summary($db, $takerId);
    $stage = strtolower((string)($trust['stage'] ?? 'unverified'));
    $previous = strtolower((string)($previousStage ?? 'unverified'));
    if (in_array($stage, ['verified', 'trusted', 'pro_verified'], true) && !in_array($previous, ['verified', 'trusted', 'pro_verified'], true)) {
        pc_send_verification_approval_message($db, 'taker', $takerId, $stage);
    }
    return $trust;
}

function pc_maybe_send_studio_verification_approval(PDO $db, int $clientId, ?string $previousStage = null): array
{
    $trust = pc_studio_trust_summary($db, $clientId);
    $stage = strtolower((string)($trust['stage'] ?? 'unverified'));
    $previous = strtolower((string)($previousStage ?? 'unverified'));
    if (in_array($stage, ['business_verified', 'trusted'], true) && !in_array($previous, ['business_verified', 'trusted'], true)) {
        pc_send_verification_approval_message($db, 'studio', $clientId, $stage);
    }
    return $trust;
}

function pc_validate_verification_upload(array $file): array
{
    $error = (int)($file['error'] ?? UPLOAD_ERR_NO_FILE);
    if ($error !== UPLOAD_ERR_OK) {
        pc_respond_upload_error('verificationDocument', $error, 'verification document');
    }
    $size = (int)($file['size'] ?? 0);
    if ($size <= 0 || $size > 5 * 1024 * 1024) {
        pc_log_upload_failure('verificationDocument', 'Verification document size rejected', [
            'size' => $size,
            'max_bytes' => 5 * 1024 * 1024,
        ]);
        respond(false, 'Verification document must be under 5 MB', [], 422);
    }
    $tmp = (string)($file['tmp_name'] ?? '');
    if ($tmp === '' || !is_uploaded_file($tmp)) {
        pc_log_upload_failure('verificationDocument', 'Uploaded verification temp file is missing or invalid', [
            'tmp_name_present' => $tmp !== '' ? 1 : 0,
            'is_uploaded_file' => $tmp !== '' && is_uploaded_file($tmp) ? 1 : 0,
        ]);
        respond(false, 'Invalid verification document upload', [], 422);
    }
    $mime = pc_detect_verification_upload_mime_type($tmp, (string)($file['name'] ?? ''));
    $map = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
        'application/pdf' => 'pdf',
    ];
    if (!isset($map[$mime])) {
        pc_log_upload_failure('verificationDocument', 'Unsupported verification MIME type', [
            'mime_type' => $mime,
            'original_name' => (string)($file['name'] ?? ''),
        ]);
        respond(false, 'Upload JPG, PNG, WebP, or PDF only', [], 422);
    }
    return ['tmp_name' => $tmp, 'mime_type' => $mime, 'extension' => $map[$mime], 'size' => $size];
}

function pc_detect_verification_upload_mime_type(string $path, string $originalName = ''): string
{
    if (class_exists('finfo') && defined('FILEINFO_MIME_TYPE')) {
        try {
            $finfo = new finfo(FILEINFO_MIME_TYPE);
            $mime = (string)$finfo->file($path);
            if ($mime !== '') {
                return $mime;
            }
        } catch (Throwable $e) {
            pc_log_runtime_error('Verification MIME detection with finfo failed: ' . $e->getMessage());
        }
    }

    if (function_exists('mime_content_type')) {
        $mime = (string)@mime_content_type($path);
        if ($mime !== '') {
            return $mime;
        }
    }

    $imageInfo = @getimagesize($path);
    if (is_array($imageInfo) && !empty($imageInfo['mime'])) {
        return (string)$imageInfo['mime'];
    }

    $handle = @fopen($path, 'rb');
    $header = is_resource($handle) ? (string)@fread($handle, 16) : '';
    if (is_resource($handle)) {
        @fclose($handle);
    }
    if (strncmp($header, "\xFF\xD8\xFF", 3) === 0) {
        return 'image/jpeg';
    }
    if (strncmp($header, "\x89PNG\r\n\x1A\n", 8) === 0) {
        return 'image/png';
    }
    if (strncmp($header, 'RIFF', 4) === 0 && substr($header, 8, 4) === 'WEBP') {
        return 'image/webp';
    }
    if (strncmp($header, '%PDF-', 5) === 0) {
        return 'application/pdf';
    }

    return 'application/octet-stream';
}

function pc_detect_stored_verification_mime_type(string $path): string
{
    $mime = pc_detect_verification_upload_mime_type($path, basename($path));
    return $mime !== 'application/octet-stream' ? $mime : 'application/octet-stream';
}

function pc_store_verification_upload(array $file, string $targetRole, int $targetId, string $documentType): string
{
    $valid = pc_validate_verification_upload($file);
    $relativePath = pc_verification_private_relative_path($targetRole, $targetId, $documentType, $valid['extension']);
    $attempts = [];

    foreach (pc_verification_private_roots() as $root) {
        $rootReady = pc_prepare_verification_storage_root($root);
        $absolutePath = $root . DIRECTORY_SEPARATOR . str_replace('/', DIRECTORY_SEPARATOR, $relativePath);
        $directory = dirname($absolutePath);
        $directoryReady = $rootReady && (is_dir($directory) || @mkdir($directory, 0750, true));
        $attempts[] = [
            'root' => $root,
            'root_ready' => $rootReady ? 1 : 0,
            'directory' => $directory,
            'directory_ready' => $directoryReady ? 1 : 0,
            'directory_writable' => is_dir($directory) && is_writable($directory) ? 1 : 0,
        ];

        if (!$directoryReady || !is_writable($directory)) {
            continue;
        }

        if (@move_uploaded_file($valid['tmp_name'], $absolutePath)) {
            @chmod($absolutePath, 0640);
            return $relativePath;
        }

        $attempts[count($attempts) - 1]['move_uploaded_file'] = 0;
    }

    pc_log_upload_failure('verificationDocument', 'Could not store verification document in configured root', [
        'attempts_json' => json_encode($attempts, JSON_UNESCAPED_SLASHES),
        'tmp_exists' => is_file($valid['tmp_name']) ? 1 : 0,
        'tmp_readable' => is_readable($valid['tmp_name']) ? 1 : 0,
    ]);
    $last = end($attempts) ?: [];
    if (empty($attempts) || empty($last['directory_ready'])) {
        pc_log_upload_failure('verificationDocument', 'Could not create secure verification storage directory', [
            'attempts_json' => json_encode($attempts, JSON_UNESCAPED_SLASHES),
        ]);
        respond(false, 'Could not create secure verification storage at ' . pc_verification_private_root() . '. Grant PHP write permission to PhotoConnectPrivate.', [], 422);
    }
    respond(false, 'Could not save verification document securely at ' . pc_verification_private_root() . '. Grant PHP write permission to PhotoConnectPrivate.', [], 422);
}

function pc_taker_trust_summary(PDO $db, int $takerId, ?string $viewerRole = null, ?int $viewerId = null): array
{
    ensureTrustSchema($db);
    $stmt = $db->prepare("
        SELECT
            t.id,
            COALESCE(t.avg_rating, 0) AS avg_rating,
            COALESCE(t.review_count, 0) AS review_count,
            COALESCE(tv.aadhaar_status, 'not_submitted') AS aadhaar_status,
            COALESCE(tv.portfolio_status, 'not_submitted') AS portfolio_status,
            COALESCE(tv.social_status, 'not_submitted') AS social_status,
            tv.social_url,
            tv.portfolio_photo_count,
            (SELECT COUNT(*) FROM bookings b WHERE b.taker_id=t.id AND b.status='Completed') AS completed_booking_count,
            (SELECT COUNT(*) FROM taker_endorsements e WHERE e.taker_id=t.id) AS endorsement_count
        FROM takers t
        LEFT JOIN taker_verifications tv ON tv.taker_id=t.id
        WHERE t.id=?
        LIMIT 1
    ");
    $stmt->execute([$takerId]);
    $row = $stmt->fetch();
    if (!$row) {
        return pc_empty_taker_trust();
    }

    $summary = pc_taker_trust_from_row($row);
    $summary['can_endorse'] = false;
    $summary['viewer_has_endorsed'] = false;
    if ($viewerRole === 'client' && (int)$viewerId > 0) {
        $summary['can_endorse'] = pc_client_has_completed_booking($db, (int)$viewerId, $takerId);
        $summary['viewer_has_endorsed'] = pc_client_has_endorsed($db, (int)$viewerId, $takerId);
    }
    return $summary;
}

function pc_photo_attestation_hmac_key(string $bearerToken): string
{
    return hash('sha256', $bearerToken, true);
}

/**
 * Validates signed photo attestation from the Android app (HMAC keyed by bearer token).
 *
 * @return array<int, array{sha256:string, client_verified:bool}>
 */
function pc_verify_photo_attestation_for_upload(
    string $bearerToken,
    int $takerId,
    int $imageCount,
    ?string $payloadRaw,
    ?string $signatureHex,
): array {
    $payloadRaw = trim((string)$payloadRaw);
    $signatureHex = strtolower(trim((string)$signatureHex));
    if ($payloadRaw === '' || $signatureHex === '') {
        respond(false, 'Missing photo verification code. Please update the app and try again.', [], 422);
    }
    if (!preg_match('/^[a-f0-9]{64}$/', $signatureHex)) {
        respond(false, 'Invalid photo verification signature', [], 422);
    }

    $expectedSig = hash_hmac('sha256', $payloadRaw, pc_photo_attestation_hmac_key($bearerToken));
    if (!hash_equals($expectedSig, $signatureHex)) {
        respond(false, 'Photo verification code could not be validated', [], 422);
    }

    $payload = json_decode($payloadRaw, true);
    if (!is_array($payload)) {
        respond(false, 'Invalid photo verification payload', [], 422);
    }
    if ((int)($payload['v'] ?? 0) !== 1) {
        respond(false, 'Unsupported photo verification version', [], 422);
    }
    if ((int)($payload['taker_id'] ?? 0) !== $takerId) {
        respond(false, 'Photo verification does not match this account', [], 422);
    }

    $issuedAt = (int)($payload['issued_at'] ?? 0);
    $maxAge = max(300, (int)pc_env('PHOTO_ATTESTATION_MAX_AGE', '900'));
    if ($issuedAt <= 0 || abs(time() - $issuedAt) > $maxAge) {
        respond(false, 'Photo verification code expired. Please try again.', [], 422);
    }

    $images = $payload['images'] ?? null;
    if (!is_array($images) || count($images) !== $imageCount) {
        respond(false, 'Photo verification does not match uploaded files', [], 422);
    }

    $normalized = [];
    foreach ($images as $index => $image) {
        if (!is_array($image)) {
            respond(false, 'Invalid photo verification entry', [], 422);
        }
        $sha256 = strtolower(trim((string)($image['sha256'] ?? '')));
        if (!preg_match('/^[a-f0-9]{64}$/', $sha256)) {
            respond(false, 'Invalid photo fingerprint in verification code', [], 422);
        }
        $clientVerified = !empty($image['client_verified']);
        if (!$clientVerified) {
            respond(false, 'Only original camera photos can be posted. Image ' . ($index + 1) . ' failed verification.', [], 422);
        }
        $normalized[] = [
            'sha256' => $sha256,
            'client_verified' => true,
        ];
    }

    return $normalized;
}

function pc_assert_upload_hashes_match_attestation(array $attestationImages, array $tmpFiles): void
{
    foreach ($attestationImages as $index => $expected) {
        $tmpFile = $tmpFiles[$index] ?? '';
        if ($tmpFile === '' || !is_file($tmpFile)) {
            respond(false, 'Uploaded file missing during verification', [], 422);
        }
        $actual = hash_file('sha256', $tmpFile);
        if (!is_string($actual) || !hash_equals($expected['sha256'], strtolower($actual))) {
            respond(false, 'Uploaded photo does not match verification code', [], 422);
        }
    }
}

function pc_extract_portfolio_exif(string $tmpFile, string $mimeType): array
{
    $make = null;
    $model = null;
    $capturedAt = null;
    if ($mimeType === 'image/jpeg' && function_exists('exif_read_data')) {
        $exif = @exif_read_data($tmpFile, 'IFD0,EXIF', true);
        if (is_array($exif)) {
            $ifd0 = is_array($exif['IFD0'] ?? null) ? $exif['IFD0'] : [];
            $exifBlock = is_array($exif['EXIF'] ?? null) ? $exif['EXIF'] : [];
            $make = trim((string)($ifd0['Make'] ?? $exifBlock['Make'] ?? '')) ?: null;
            $model = trim((string)($ifd0['Model'] ?? $exifBlock['Model'] ?? '')) ?: null;
            $rawDate = trim((string)($exifBlock['DateTimeOriginal'] ?? $ifd0['DateTime'] ?? ''));
            if ($rawDate !== '' && preg_match('/^\d{4}:\d{2}:\d{2} \d{2}:\d{2}:\d{2}$/', $rawDate)) {
                $capturedAt = str_replace(':', '-', substr($rawDate, 0, 10)) . substr($rawDate, 10);
            }
        }
    }

    return [
        'has_camera_exif' => $make !== null || $model !== null,
        'device_make' => $make,
        'device_model' => $model,
        'captured_at' => $capturedAt,
    ];
}

function pc_record_portfolio_evidence(PDO $db, int $takerId, int $imageId, array $evidence): void
{
    $stmt = $db->prepare(
        "INSERT INTO taker_portfolio_evidence(
            image_id, taker_id, has_camera_exif, device_make, device_model, captured_at
         ) VALUES(?,?,?,?,?,?)
         ON DUPLICATE KEY UPDATE
            taker_id=VALUES(taker_id),
            has_camera_exif=VALUES(has_camera_exif),
            device_make=VALUES(device_make),
            device_model=VALUES(device_model),
            captured_at=VALUES(captured_at),
            updated_at=NOW()"
    );
    $stmt->execute([
        $imageId,
        $takerId,
        !empty($evidence['has_camera_exif']) ? 1 : 0,
        $evidence['device_make'] ?? null,
        $evidence['device_model'] ?? null,
        $evidence['captured_at'] ?? null,
    ]);
}

function pc_portfolio_verification_from_evidence(PDO $db, int $takerId): array
{
    $countStmt = $db->prepare(
        "SELECT COUNT(*)
         FROM taker_post_images i
         INNER JOIN taker_posts p ON p.id=i.post_id
         WHERE p.taker_id=?"
    );
    $countStmt->execute([$takerId]);
    $photoCount = (int)$countStmt->fetchColumn();

    $evidenceStmt = $db->prepare(
        "SELECT has_camera_exif, device_make, device_model
         FROM taker_portfolio_evidence
         WHERE taker_id=?"
    );
    $evidenceStmt->execute([$takerId]);
    $rows = $evidenceStmt->fetchAll();

    $deviceCounts = [];
    $deviceLabels = [];
    foreach ($rows as $row) {
        if ((int)($row['has_camera_exif'] ?? 0) !== 1) {
            continue;
        }
        $label = trim(implode(' ', array_filter([
            trim((string)($row['device_make'] ?? '')),
            trim((string)($row['device_model'] ?? '')),
        ])));
        if ($label === '') {
            continue;
        }
        $key = strtolower(preg_replace('/\s+/', ' ', $label));
        $deviceCounts[$key] = ($deviceCounts[$key] ?? 0) + 1;
        $deviceLabels[$key] = $label;
    }
    arsort($deviceCounts);
    $topKey = array_key_first($deviceCounts);
    $topCount = $topKey !== null ? (int)$deviceCounts[$topKey] : 0;
    $topLabel = $topKey !== null ? $deviceLabels[$topKey] : null;

    $status = $photoCount > 0 ? 'pending' : 'not_submitted';
    if ($photoCount >= 5 && $topCount >= 5) {
        $status = 'approved';
    } elseif ($photoCount >= 5) {
        $status = 'rejected';
    }

    $summary = $photoCount <= 0
        ? 'No posts uploaded yet'
        : ($topLabel !== null
        ? $topLabel . ' (' . $topCount . '/' . $photoCount . ' photos)'
        : 'No readable camera EXIF (' . $photoCount . ' photos)');

    return [
        'status' => $status,
        'photo_count' => $photoCount,
        'device_summary' => $summary,
    ];
}

function pc_refresh_taker_portfolio_verification(PDO $db, int $takerId): array
{
    $portfolio = pc_portfolio_verification_from_evidence($db, $takerId);
    $stmt = $db->prepare(
        "INSERT INTO taker_verifications(
            taker_id, portfolio_status, portfolio_photo_count, portfolio_device_summary, portfolio_checked_at
         ) VALUES(?,?,?,?,NOW())
         ON DUPLICATE KEY UPDATE
            portfolio_status=VALUES(portfolio_status),
            portfolio_photo_count=VALUES(portfolio_photo_count),
            portfolio_device_summary=VALUES(portfolio_device_summary),
            portfolio_checked_at=NOW(),
            updated_at=NOW()"
    );
    $stmt->execute([
        $takerId,
        $portfolio['status'],
        $portfolio['photo_count'],
        $portfolio['device_summary'],
    ]);
    return $portfolio;
}

function pc_empty_taker_trust(): array
{
    return [
        'stage' => 'unverified',
        'label' => 'Unverified',
        'identity_verified' => false,
        'portfolio_verified' => false,
        'social_verified' => false,
        'aadhaar_status' => 'not_submitted',
        'portfolio_status' => 'not_submitted',
        'social_status' => 'not_submitted',
        'completed_booking_count' => 0,
        'endorsement_count' => 0,
        'review_count' => 0,
        'avg_rating' => 0.0,
        'can_endorse' => false,
        'viewer_has_endorsed' => false,
    ];
}

function pc_taker_trust_from_row(array $row): array
{
    $identity = ($row['aadhaar_status'] ?? '') === 'approved';
    $portfolio = ($row['portfolio_status'] ?? '') === 'approved';
    $social = ($row['social_status'] ?? '') === 'approved';
    $statuses = [
        (string)($row['aadhaar_status'] ?? 'not_submitted'),
        (string)($row['portfolio_status'] ?? 'not_submitted'),
        (string)($row['social_status'] ?? 'not_submitted'),
    ];
    $completed = (int)($row['completed_booking_count'] ?? 0);
    $endorsements = (int)($row['endorsement_count'] ?? 0);
    $avg = (float)($row['avg_rating'] ?? 0);
    $reviews = (int)($row['review_count'] ?? 0);

    $stage = 'unverified';
    $label = 'Unverified';
    if (in_array('rejected', $statuses, true)) {
        $stage = 'rejected';
        $label = 'Verification Rejected';
    }
    if ($identity && $portfolio && $social) {
        $stage = 'verified';
        $label = 'Verified';
    }
    if ($identity && $portfolio && $social && $completed >= 1 && $endorsements >= 1) {
        $stage = 'trusted';
        $label = 'Trusted';
    }
    if ($identity && $portfolio && $social && $completed >= 3 && $endorsements >= 3 && $avg >= 4.0) {
        $stage = 'pro_verified';
        $label = 'Pro Verified';
    }

    return [
        'stage' => $stage,
        'label' => $label,
        'identity_verified' => $identity,
        'portfolio_verified' => $portfolio,
        'social_verified' => $social,
        'aadhaar_status' => $row['aadhaar_status'] ?? 'not_submitted',
        'portfolio_status' => $row['portfolio_status'] ?? 'not_submitted',
        'social_status' => $row['social_status'] ?? 'not_submitted',
        'completed_booking_count' => $completed,
        'endorsement_count' => $endorsements,
        'review_count' => $reviews,
        'avg_rating' => $avg,
    ];
}

function pc_client_has_completed_booking(PDO $db, int $clientId, int $takerId): bool
{
    $stmt = $db->prepare("SELECT id FROM bookings WHERE client_id=? AND taker_id=? AND status='Completed' LIMIT 1");
    $stmt->execute([$clientId, $takerId]);
    return (bool)$stmt->fetch();
}

function pc_client_has_endorsed(PDO $db, int $clientId, int $takerId): bool
{
    ensureTrustSchema($db);
    $stmt = $db->prepare("SELECT id FROM taker_endorsements WHERE client_id=? AND taker_id=? LIMIT 1");
    $stmt->execute([$clientId, $takerId]);
    return (bool)$stmt->fetch();
}

function pc_studio_trust_summary(PDO $db, int $clientId): array
{
    ensureTrustSchema($db);
    $createdAtSelect = tableHasColumn($db, 'clients', 'created_at') ? 'c.created_at' : 'NOW() AS created_at';
    $stmt = $db->prepare("
        SELECT
            c.id,
            $createdAtSelect,
            COALESCE(sv.business_status, 'not_submitted') AS business_status,
            COALESCE(sv.owner_aadhaar_status, 'not_submitted') AS owner_aadhaar_status,
            sv.verification_path,
            sv.gstin,
            sv.google_maps_url,
            (SELECT COUNT(*) FROM bookings b WHERE b.client_id=c.id AND b.status='Completed') AS completed_booking_count,
            (SELECT COUNT(*) FROM studio_reviews sr WHERE sr.client_id=c.id) AS rating_count,
            (SELECT COALESCE(AVG(sr.rating), 0) FROM studio_reviews sr WHERE sr.client_id=c.id) AS avg_rating
        FROM clients c
        LEFT JOIN studio_verifications sv ON sv.client_id=c.id
        WHERE c.id=?
        LIMIT 1
    ");
    $stmt->execute([$clientId]);
    $row = $stmt->fetch();
    if (!$row) {
        return pc_empty_studio_trust();
    }
    return pc_studio_trust_from_row($row);
}

function pc_empty_studio_trust(): array
{
    return [
        'stage' => 'unverified',
        'label' => 'Unverified studio',
        'business_verified' => false,
        'trusted' => false,
        'can_book' => false,
        'business_status' => 'not_submitted',
        'owner_aadhaar_status' => 'not_submitted',
        'completed_booking_count' => 0,
        'avg_rating' => 0.0,
        'rating_count' => 0,
        'earned_condition_count' => 0,
    ];
}

function pc_studio_trust_from_row(array $row): array
{
    $business = ($row['business_status'] ?? '') === 'approved';
    $completed = (int)($row['completed_booking_count'] ?? 0);
    $avg = (float)($row['avg_rating'] ?? 0);
    $ratingCount = (int)($row['rating_count'] ?? 0);
    $ownerAadhaar = ($row['owner_aadhaar_status'] ?? '') === 'approved';
    $created = strtotime((string)($row['created_at'] ?? ''));
    $sixMonths = $created > 0 && $created <= strtotime('-6 months');

    $conditions = 0;
    if ($completed >= 3) $conditions++;
    if ($ratingCount > 0 && $avg >= 4.0) $conditions++;
    if ($ownerAadhaar) $conditions++;
    if ($sixMonths) $conditions++;

    $trusted = $business && $conditions >= 2;
    return [
        'stage' => $trusted ? 'trusted' : ($business ? 'business_verified' : 'unverified'),
        'label' => $trusted ? 'Trusted studio' : ($business ? 'Business verified' : 'Unverified studio'),
        'business_verified' => $business,
        'trusted' => $trusted,
        'can_book' => $business,
        'business_status' => $row['business_status'] ?? 'not_submitted',
        'owner_aadhaar_status' => $row['owner_aadhaar_status'] ?? 'not_submitted',
        'completed_booking_count' => $completed,
        'avg_rating' => $avg,
        'rating_count' => $ratingCount,
        'earned_condition_count' => $conditions,
        'verification_path' => $row['verification_path'] ?? null,
    ];
}
