<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/trustHelpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    respond(false, 'Method not allowed', [], 405);
}

$clientId = (int)($_GET['clientId'] ?? 0);
$page = max(1, (int)($_GET['page'] ?? 1));
$limit = min(50, max(1, (int)($_GET['limit'] ?? 10)));
$offset = ($page - 1) * $limit;

if ($clientId <= 0) {
    respond(false, 'Missing clientId', [], 422);
}

try {
    $db = getDB();
    ensureTrustSchema($db);
    $auth = requireAuthenticatedUser();
    authorizeClientProfile($db, $auth, $clientId);

    rateLimit('studio_reviews_read_user:' . (int)$auth['user_id'], 'studio-reviews-read', 240, 60);
    rateLimit('studio_reviews_read_ip:' . clientIpIdentifier(), 'studio-reviews-read-ip', 360, 60);

    $summary = pc_studio_trust_summary($db, $clientId);

    $stmt = $db->prepare(
        "SELECT sr.id, sr.taker_id, sr.client_id, sr.booking_id, sr.rating, sr.comment, sr.created_at,
                COALESCE(t.full_name, 'Creator') AS client_name
         FROM studio_reviews sr
         LEFT JOIN takers t ON t.id=sr.taker_id
         WHERE sr.client_id=?
         ORDER BY sr.created_at DESC
         LIMIT ? OFFSET ?"
    );
    $stmt->execute([$clientId, $limit, $offset]);
    $reviews = $stmt->fetchAll();
    $total = (int)($summary['rating_count'] ?? 0);

    respond(true, 'OK', [
        'taker_id' => 0,
        'client_id' => $clientId,
        'avg_rating' => (float)($summary['avg_rating'] ?? 0),
        'total' => $total,
        'page' => $page,
        'limit' => $limit,
        'total_pages' => (int)max(1, ceil($total / max(1, $limit))),
        'reviews' => $reviews,
    ]);
} catch (PDOException $e) {
    respond(false, $e->getMessage(), [], 500);
}
