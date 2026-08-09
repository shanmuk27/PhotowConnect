<?php
require_once 'config.php';
require_once __DIR__ . '/trustHelpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

$body = json_decode(file_get_contents('php://input'), true) ?: [];
$takerId = (int)($body['taker_id'] ?? 0);
$clientId = (int)($body['client_id'] ?? 0);

if ($takerId <= 0 && $clientId <= 0) {
    respond(false, 'Missing account id', [], 422);
}

function pc_delete_account_in_clause(array $values): ?array
{
    $values = array_values(array_unique(array_filter(array_map('intval', $values), fn($value) => $value > 0)));
    if (empty($values)) {
        return null;
    }
    return [
        'sql' => implode(',', array_fill(0, count($values), '?')),
        'params' => $values,
    ];
}

function pc_delete_account_exec(PDO $db, string $sql, array $params = []): void
{
    $stmt = $db->prepare($sql);
    $stmt->execute($params);
}

try {
    $db = getDB();
    $auth = requireAuthenticatedUser();

    // 1. Find user_id from whichever profile type requested deletion.
    if ($clientId > 0) {
        authorizeClientProfile($db, $auth, $clientId);
        $stmt = $db->prepare('SELECT id, user_id FROM clients WHERE id = ?');
        $stmt->execute([$clientId]);
        $account = $stmt->fetch();
    } else {
        authorizeTaker($db, $auth, $takerId);
        $stmt = $db->prepare('SELECT id, user_id FROM takers WHERE id = ?');
        $stmt->execute([$takerId]);
        $account = $stmt->fetch();
    }
    
    if (!$account || empty($account['user_id'])) {
        respond(false, 'Account not found', [], 404);
    }
    
    $userId = (int)$account['user_id'];
    $userStmt = $db->prepare('SELECT phone, email FROM users WHERE id = ? LIMIT 1');
    $userStmt->execute([$userId]);
    $userRow = $userStmt->fetch() ?: [];
    $userPhone = normalize_phone_digits_string((string)($userRow['phone'] ?? ''));
    $userEmail = strtolower(trim((string)($userRow['email'] ?? '')));
    $takerIds = [];
    $clientIds = [];
    $stmt = $db->prepare('SELECT id FROM takers WHERE user_id = ?');
    $stmt->execute([$userId]);
    foreach ($stmt->fetchAll() as $row) {
        $takerIds[] = (int)$row['id'];
    }
    if (tableExists($db, 'clients')) {
        $stmt = $db->prepare('SELECT id FROM clients WHERE user_id = ?');
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $clientIds[] = (int)$row['id'];
        }
    }
    
    // We will collect all image URLs and private verification documents to delete from the filesystem.
    $imageUrls = [];
    $verificationDocumentPaths = [];
    $locationGeocodeCacheKeys = [];
    
    // 2. Takers profile images
    $profileImageSelect = tableHasColumn($db, 'takers', 'profile_image_url')
        ? 'profile_image_url'
        : 'NULL AS profile_image_url';
    $profileThumbSelect = tableHasColumn($db, 'takers', 'profile_thumb_url')
        ? 'profile_thumb_url'
        : 'NULL AS profile_thumb_url';
    $stmt = $db->prepare("SELECT {$profileImageSelect}, {$profileThumbSelect} FROM takers WHERE user_id = ?");
    $stmt->execute([$userId]);
    foreach ($stmt->fetchAll() as $row) {
        if (!empty($row['profile_image_url'])) $imageUrls[] = $row['profile_image_url'];
        if (!empty($row['profile_thumb_url'])) $imageUrls[] = $row['profile_thumb_url'];
    }

    // 3. Taker posts images
    $stmt = $db->prepare('
        SELECT image_url
        FROM taker_post_images 
        WHERE post_id IN (
            SELECT id FROM taker_posts WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?)
        )
    ');
    $stmt->execute([$userId]);
    foreach ($stmt->fetchAll() as $row) {
        if (!empty($row['image_url'])) $imageUrls[] = $row['image_url'];
    }

    // 4. Portfolio sample images
    if (tableExists($db, 'portfolio_samples')) {
        $stmt = $db->prepare('
            SELECT image_url
            FROM portfolio_samples
            WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?)
        ');
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            if (!empty($row['image_url'])) $imageUrls[] = $row['image_url'];
        }
    }

    // 5. Client profile images for the same unified user, when those columns exist.
    if (tableExists($db, 'clients')) {
        $clientImageSelect = tableHasColumn($db, 'clients', 'profile_image_url')
            ? 'profile_image_url'
            : 'NULL AS profile_image_url';
        $clientThumbSelect = tableHasColumn($db, 'clients', 'profile_thumb_url')
            ? 'profile_thumb_url'
            : 'NULL AS profile_thumb_url';
        $stmt = $db->prepare("SELECT {$clientImageSelect}, {$clientThumbSelect} FROM clients WHERE user_id = ?");
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            if (!empty($row['profile_image_url'])) $imageUrls[] = $row['profile_image_url'];
            if (!empty($row['profile_thumb_url'])) $imageUrls[] = $row['profile_thumb_url'];
        }
    }

    // 6. Location geocode cache rows created from this user's creator profile location.
    if (tableExists($db, 'location_geocode_cache') && tableExists($db, 'takers')) {
        $areaSelect = tableHasColumn($db, 'takers', 'area') ? 'area' : 'NULL AS area';
        $citySelect = tableHasColumn($db, 'takers', 'city') ? 'city' : 'NULL AS city';
        $stateSelect = tableHasColumn($db, 'takers', 'state') ? 'state' : 'NULL AS state';
        $pincodeSelect = tableHasColumn($db, 'takers', 'pincode') ? 'pincode' : 'NULL AS pincode';
        $latitudeSelect = tableHasColumn($db, 'takers', 'latitude') ? 'latitude' : 'NULL AS latitude';
        $longitudeSelect = tableHasColumn($db, 'takers', 'longitude') ? 'longitude' : 'NULL AS longitude';
        $stmt = $db->prepare("
            SELECT {$areaSelect}, {$citySelect}, {$stateSelect}, {$pincodeSelect}, {$latitudeSelect}, {$longitudeSelect}
            FROM takers
            WHERE user_id = ?
        ");
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $parts = array_filter([
                trim((string)($row['area'] ?? '')),
                trim((string)($row['city'] ?? '')),
                trim((string)($row['state'] ?? '')),
                trim((string)($row['pincode'] ?? '')),
                'India',
            ]);
            $query = implode(', ', array_values(array_unique($parts)));
            if ($query !== '' && $query !== 'India') {
                $locationGeocodeCacheKeys[] = 'search:' . pc_normalize_search_key($query);
            }
            foreach (['area', 'city', 'state', 'pincode'] as $column) {
                $value = trim((string)($row[$column] ?? ''));
                if ($value !== '') {
                    $locationGeocodeCacheKeys[] = 'search:' . pc_normalize_search_key($value);
                }
            }
            if (isset($row['latitude'], $row['longitude']) && is_numeric($row['latitude']) && is_numeric($row['longitude'])) {
                $locationGeocodeCacheKeys[] = sprintf('reverse:%0.3f:%0.3f', round((float)$row['latitude'], 3), round((float)$row['longitude'], 3));
            }
        }
    }

    // 7. Private verification documents for all profiles owned by the same unified user.
    ensureTrustSchema($db);
    if (tableExists($db, 'taker_verifications')) {
        $stmt = $db->prepare('
            SELECT aadhaar_front_url
            FROM taker_verifications
            WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?)
        ');
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            if (!empty($row['aadhaar_front_url'])) $verificationDocumentPaths[] = $row['aadhaar_front_url'];
        }
    }
    if (tableExists($db, 'studio_verifications')) {
        $stmt = $db->prepare('
            SELECT gst_certificate_url, shop_license_url, signboard_url, owner_aadhaar_url
            FROM studio_verifications
            WHERE client_id IN (SELECT id FROM clients WHERE user_id = ?)
        ');
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            foreach (['gst_certificate_url', 'shop_license_url', 'signboard_url', 'owner_aadhaar_url'] as $column) {
                if (!empty($row[$column])) $verificationDocumentPaths[] = $row[$column];
            }
        }
    }

    // 8. Unlink all physical files and their cache variants
    foreach (array_values(array_unique($imageUrls)) as $url) {
        $filePath = projectFilePathFromUrl((string)$url);
        if ($filePath) {
            pc_delete_image_and_cache($filePath);
        }
    }
    foreach (array_values(array_unique($verificationDocumentPaths)) as $relativePath) {
        pc_delete_verification_private_file((string)$relativePath);
    }
    
    // Clean up empty taker post directories
    $stmt = $db->prepare('SELECT taker_id, id AS post_id FROM taker_posts WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?)');
    $stmt->execute([$userId]);
    foreach ($stmt->fetchAll() as $row) {
        $originalDir = getProjectRootPath() . '/PhotoConnectImages/photos/original/taker_posts/' . $row['taker_id'] . '/' . $row['post_id'];
        $cacheDir = getProjectRootPath() . '/PhotoConnectImages/photos/cache/taker_posts/' . $row['taker_id'] . '/' . $row['post_id'];
        if (is_dir($originalDir)) @rmdir($originalDir);
        if (is_dir($cacheDir)) @rmdir($cacheDir);
    }

    $stmt = $db->prepare('SELECT id FROM takers WHERE user_id = ?');
    $stmt->execute([$userId]);
    foreach ($stmt->fetchAll() as $row) {
        $portfolioOriginalDir = getProjectRootPath() . '/PhotoConnectImages/photos/original/portfolio_samples/' . $row['id'];
        $portfolioCacheDir = getProjectRootPath() . '/PhotoConnectImages/photos/cache/portfolio_samples/' . $row['id'];
        if (is_dir($portfolioOriginalDir)) @rmdir($portfolioOriginalDir);
        if (is_dir($portfolioCacheDir)) @rmdir($portfolioCacheDir);
    }

    // 9. Delete User AND ALL dependencies in a transaction
    $db->beginTransaction();

    if (!empty($locationGeocodeCacheKeys) && tableExists($db, 'location_geocode_cache')) {
        $keys = array_values(array_unique(array_filter($locationGeocodeCacheKeys)));
        if (!empty($keys)) {
            $placeholders = implode(',', array_fill(0, count($keys), '?'));
            $db->prepare("DELETE FROM location_geocode_cache WHERE cache_key IN ($placeholders)")
                ->execute($keys);
        }
    }

    $takerIn = pc_delete_account_in_clause($takerIds);
    $clientIn = pc_delete_account_in_clause($clientIds);

    if (tableExists($db, 'notification_delivery_queue')) {
        $conditions = [];
        $params = [];
        if ($takerIn) {
            $conditions[] = 'recipient_role = "taker" AND recipient_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn) {
            $conditions[] = 'recipient_role = "client" AND recipient_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if (tableExists($db, 'notifications')) {
            if ($takerIn) {
                $conditions[] = 'notification_id IN (SELECT id FROM notifications WHERE recipient_role = "taker" AND recipient_id IN (' . $takerIn['sql'] . '))';
                $params = array_merge($params, $takerIn['params']);
            }
            if ($clientIn) {
                $conditions[] = 'notification_id IN (SELECT id FROM notifications WHERE recipient_role = "client" AND recipient_id IN (' . $clientIn['sql'] . '))';
                $params = array_merge($params, $clientIn['params']);
            }
        }
        if (!empty($conditions)) {
            pc_delete_account_exec($db, 'DELETE FROM notification_delivery_queue WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
        }
    }

    if (tableExists($db, 'search_events')) {
        $conditions = [];
        $params = [];
        if ($takerIn) {
            $conditions[] = 'actor_role = "taker" AND actor_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
            if (tableHasColumn($db, 'search_events', 'taker_id')) {
                $conditions[] = 'taker_id IN (' . $takerIn['sql'] . ')';
                $params = array_merge($params, $takerIn['params']);
            }
        }
        if ($clientIn) {
            $conditions[] = 'actor_role = "client" AND actor_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if (!empty($conditions)) {
            pc_delete_account_exec($db, 'DELETE FROM search_events WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
        }
    }

    if (tableExists($db, 'taker_favorites')) {
        $conditions = [];
        $params = [];
        if ($takerIn) {
            $conditions[] = 'taker_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
            $conditions[] = 'actor_role = "taker" AND actor_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn) {
            $conditions[] = 'actor_role = "client" AND actor_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if (!empty($conditions)) {
            pc_delete_account_exec($db, 'DELETE FROM taker_favorites WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
        }
    }

    if (tableExists($db, 'user_reports')) {
        $conditions = ['reporter_user_id = ?'];
        $params = [$userId];
        if ($takerIn) {
            $conditions[] = 'reporter_role = "taker" AND reporter_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
            $conditions[] = 'target_role = "taker" AND target_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn) {
            $conditions[] = 'reporter_role = "client" AND reporter_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
            $conditions[] = 'target_role = "client" AND target_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        pc_delete_account_exec($db, 'DELETE FROM user_reports WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
    }

    if (tableExists($db, 'security_audit_logs')) {
        $conditions = ['user_id = ?'];
        $params = [$userId];
        $conditions[] = 'subject_type = "user" AND subject_id = ?';
        $params[] = (string)$userId;
        if ($takerIn) {
            $conditions[] = 'subject_type = "taker" AND subject_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, array_map('strval', $takerIn['params']));
        }
        if ($clientIn) {
            $conditions[] = 'subject_type IN ("client", "studio") AND subject_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, array_map('strval', $clientIn['params']));
        }
        pc_delete_account_exec($db, 'DELETE FROM security_audit_logs WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
    }

    if (tableExists($db, 'rate_limits')) {
        $identifiers = [
            'review_user:' . $userId,
            'booking_user:' . $userId,
            'portfolio_read_user:' . $userId,
            'reviews_read_user:' . $userId,
            'studio_reviews_read_user:' . $userId,
            'posts_read_user:' . $userId,
            'profile_read_user:' . $userId,
            'search_event_user:' . $userId,
            'search_user:' . $userId,
            'user-report:' . $userId,
            'favorite_user:' . $userId,
            'client_profile_image_user:' . $userId,
            'post_upload_user:' . $userId,
            'post_update_user:' . $userId,
            'portfolio_upload_user:' . $userId,
            'profile_image_user:' . $userId,
        ];
        if ($userPhone !== '') {
            foreach (['registration', 'reset'] as $purpose) {
                $identifiers[] = 'mobile_otp:' . $purpose . ':' . $userPhone;
            }
            $identifiers[] = 'otp_phone:' . $userPhone;
            $identifiers[] = 'otp_verify_phone:' . $userPhone;
            $identifiers[] = 'password_reset_phone:' . $userPhone;
            $identifiers[] = 'login:' . $userPhone;
            $identifiers[] = 'register-client-phone:' . $userPhone;
            $identifiers[] = 'register-taker-phone:' . $userPhone;
        }
        if ($userEmail !== '') {
            $identifiers[] = 'email_otp:' . $userEmail;
            $identifiers[] = 'email_otp_verify:' . $userEmail;
            $identifiers[] = 'password_reset_email:' . $userEmail;
            $identifiers[] = 'login:' . $userEmail;
            $identifiers[] = 'register-taker-email:' . $userEmail;
            $identifiers[] = 'endorsement_otp:' . $userEmail;
        }
        foreach ($clientIds as $id) {
            $identifiers[] = 'booking_client:' . (int)$id;
        }
        $identifiers = array_values(array_unique(array_filter($identifiers)));
        if (!empty($identifiers)) {
            $placeholders = implode(',', array_fill(0, count($identifiers), '?'));
            pc_delete_account_exec($db, "DELETE FROM rate_limits WHERE identifier IN ($placeholders)", $identifiers);
        }
    }

    if (tableExists($db, 'verification_document_files')) {
        $conditions = [];
        $params = [];
        if (tableHasColumn($db, 'verification_document_files', 'user_id')) {
            $conditions[] = 'user_id = ?';
            $params[] = $userId;
        }
        if ($takerIn && tableHasColumn($db, 'verification_document_files', 'taker_id')) {
            $conditions[] = 'taker_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn && tableHasColumn($db, 'verification_document_files', 'client_id')) {
            $conditions[] = 'client_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if ($takerIn && tableHasColumn($db, 'verification_document_files', 'target_role') && tableHasColumn($db, 'verification_document_files', 'target_id')) {
            $conditions[] = 'target_role = "taker" AND target_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn && tableHasColumn($db, 'verification_document_files', 'target_role') && tableHasColumn($db, 'verification_document_files', 'target_id')) {
            $conditions[] = 'target_role IN ("client", "studio") AND target_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if ($takerIn && tableHasColumn($db, 'verification_document_files', 'actor_role') && tableHasColumn($db, 'verification_document_files', 'actor_id')) {
            $conditions[] = 'actor_role = "taker" AND actor_id IN (' . $takerIn['sql'] . ')';
            $params = array_merge($params, $takerIn['params']);
        }
        if ($clientIn && tableHasColumn($db, 'verification_document_files', 'actor_role') && tableHasColumn($db, 'verification_document_files', 'actor_id')) {
            $conditions[] = 'actor_role IN ("client", "studio") AND actor_id IN (' . $clientIn['sql'] . ')';
            $params = array_merge($params, $clientIn['params']);
        }
        if (!empty($conditions)) {
            pc_delete_account_exec($db, 'DELETE FROM verification_document_files WHERE ' . implode(' OR ', array_map(fn($c) => "($c)", $conditions)), $params);
        }
    }

    // Delete bookings (has ON DELETE RESTRICT so must be manually deleted)
    $db->prepare('
        DELETE FROM bookings 
        WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?) 
           OR client_id IN (SELECT id FROM clients WHERE user_id = ?)
    ')->execute([$userId, $userId]);

    // Delete events (no cascade so must be manually deleted to avoid orphans)
    $db->prepare('
        DELETE FROM events 
        WHERE taker_id IN (SELECT id FROM takers WHERE user_id = ?) 
           OR client_id IN (SELECT id FROM clients WHERE user_id = ?) 
           OR (created_by_role = "taker" AND created_by_id IN (SELECT id FROM takers WHERE user_id = ?)) 
           OR (created_by_role = "client" AND created_by_id IN (SELECT id FROM clients WHERE user_id = ?))
    ')->execute([$userId, $userId, $userId, $userId]);

    // Delete notifications (no cascade)
    $db->prepare('
        DELETE FROM notifications 
        WHERE (recipient_role = "taker" AND recipient_id IN (SELECT id FROM takers WHERE user_id = ?)) 
           OR (recipient_role = "client" AND recipient_id IN (SELECT id FROM clients WHERE user_id = ?))
    ')->execute([$userId, $userId]);

    // Delete help tickets
    $db->prepare('DELETE FROM help_tickets WHERE user_id = ?')->execute([$userId]);

    // Finally, nuke the user. Cascade handles `takers`, `clients`, `taker_posts`, `availability`, etc.
    $db->prepare('DELETE FROM users WHERE id = ?')->execute([$userId]);

    $db->commit();
    
    respond(true, 'Account permanently deleted', ['deleted' => true]);

} catch (PDOException $e) {
    if (isset($db) && $db->inTransaction()) {
        $db->rollBack();
    }
    pc_log_runtime_error('Delete Account Error: ' . $e->getMessage());
    respond(false, 'Database error during account deletion', [], 500);
}
