<?php
/**
 * whatsappWebhook.php
 *
 * Meta WhatsApp Business API — Webhook endpoint.
 *
 * Two duties:
 *   1. GET  — verification handshake that Meta sends once when you click
 *             "Verify and save" in the dashboard.
 *   2. POST — receives incoming messages / status updates from Meta.
 *
 * Callback URL  : https://takerconnect.dpdns.org/phpapp/whatsappWebhook.php
 * Verify token  : (value of WHATSAPP_VERIFY_TOKEN in .env)
 */

require_once __DIR__ . '/config.php';

// ── 1. Verification handshake (GET) ─────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $mode      = $_GET['hub_mode']          ?? '';
    $token     = $_GET['hub_verify_token']  ?? '';
    $challenge = $_GET['hub_challenge']     ?? '';

    $configuredToken = trim((string) WHATSAPP_VERIFY_TOKEN);

    if ($mode === 'subscribe' && hash_equals($configuredToken, $token)) {
        http_response_code(200);
        // Must echo the challenge exactly — no JSON wrapper
        echo htmlspecialchars($challenge, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        exit;
    }

    http_response_code(403);
    echo 'Forbidden';
    exit;
}

// ── 2. Incoming events (POST) ────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {

    // Verify the request is really from Meta using the app secret signature
    $rawBody   = file_get_contents('php://input');
    $appSecret = trim((string) WHATSAPP_APP_SECRET);

    if ($appSecret !== '') {
        $sigHeader = $_SERVER['HTTP_X_HUB_SIGNATURE_256'] ?? '';
        $expected  = 'sha256=' . hash_hmac('sha256', $rawBody, $appSecret);
        if (!hash_equals($expected, $sigHeader)) {
            pc_log_runtime_error('WhatsApp webhook: invalid signature');
            http_response_code(403);
            echo json_encode(['error' => 'Invalid signature']);
            exit;
        }
    }

    $payload = json_decode($rawBody, true);

    // Log incoming events for debugging (remove in production if noisy)
    pc_log_runtime_error('WhatsApp webhook event: ' . substr($rawBody, 0, 500));

    // Process message-status updates (delivered, read, failed, etc.)
    $entries = $payload['entry'] ?? [];
    foreach ($entries as $entry) {
        $changes = $entry['changes'] ?? [];
        foreach ($changes as $change) {
            $value    = $change['value']    ?? [];
            $statuses = $value['statuses']  ?? [];
            foreach ($statuses as $status) {
                $msgId    = $status['id']     ?? '';
                $statusStr = $status['status'] ?? '';
                // You can store delivery receipts in a DB table here if needed
                pc_log_runtime_error("WhatsApp status: msgId=$msgId status=$statusStr");
            }
        }
    }

    // Always respond 200 quickly — Meta retries if it gets anything else
    http_response_code(200);
    echo json_encode(['received' => true]);
    exit;
}

http_response_code(405);
echo json_encode(['error' => 'Method not allowed']);
