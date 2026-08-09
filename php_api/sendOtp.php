<?php
/**
 * sendOtp.php
 *
 * Sends a 6-digit OTP to the user's phone via WhatsApp (Meta Cloud API).
 *
 * Flow:
 *   1. Validate phone number format.
 *   2. Enforce per-phone cooldown (rate_limits table).
 *   3. Generate a stateless HMAC OTP.
 *   4. Send it via WhatsApp authentication template.
 *   5. Return { sent: true, expires_in, cooldown_seconds }.
 *
 * The Android app then shows the OTP input.  When the user submits the code,
 * verifyOtp.php validates it with pc_verify_stateless_otp().
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/whatsappOtp.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

$input   = file_get_contents('php://input');
$data    = json_decode($input, true) ?: [];
$phone   = trim((string) ($data['phone']   ?? ''));
$purpose = trim((string) ($data['purpose'] ?? 'registration'));

if (empty($phone) || !preg_match('/^[0-9]{10}$/', $phone)) {
    respond(false, 'Invalid phone number format', [], 400);
}

// ---------------------------------------------------------------------------
// Per-phone cooldown — prevents hammering the WhatsApp API
// ---------------------------------------------------------------------------
function enforceMobileOtpCooldown(PDO $db, string $phone, string $purpose): void
{
    $cooldown = (int) OTP_SEND_COOLDOWN_SECONDS;
    if ($cooldown <= 0) {
        return;
    }

    // Auto-create the table on first deployment so we never throw a 500
    if (!tableExists($db, 'rate_limits')) {
        try {
            $db->exec(
                "CREATE TABLE IF NOT EXISTS rate_limits (
                    id            INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
                    identifier    VARCHAR(255)  NOT NULL,
                    action        VARCHAR(80)   NOT NULL,
                    attempts      INT UNSIGNED  NOT NULL DEFAULT 1,
                    first_attempt TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    last_attempt  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
                                                ON UPDATE CURRENT_TIMESTAMP,
                    UNIQUE KEY uq_rate_limits_ident_action (identifier, action),
                    INDEX idx_rate_limits_last_attempt (last_attempt)
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
            );
        } catch (Throwable $createEx) {
            pc_log_runtime_error('rate_limits auto-create failed: ' . $createEx->getMessage());
            return; // fail open
        }
    }

    $identifier = 'mobile_otp:' . $purpose . ':' . $phone;
    $action     = 'send_otp_cooldown';
    $now        = time();

    $db->beginTransaction();
    try {
        $select = $db->prepare(
            'SELECT last_attempt
             FROM rate_limits
             WHERE identifier=? AND action=?
             LIMIT 1
             FOR UPDATE'
        );
        $select->execute([$identifier, $action]);
        $row = $select->fetch();

        if ($row) {
            $lastAttempt = strtotime((string) $row['last_attempt']) ?: 0;
            $elapsed     = max(0, $now - $lastAttempt);

            if ($elapsed < $cooldown) {
                $retryAfter = $cooldown - $elapsed;
                $db->commit();
                respond(false, 'Please wait ' . $retryAfter . ' seconds before requesting another OTP.', [
                    'retry_after'      => $retryAfter,
                    'cooldown_seconds' => $cooldown,
                    'expires_in'       => OTP_WINDOW_SECONDS,
                ], 429);
            }

            $db->prepare(
                'UPDATE rate_limits
                 SET attempts=1, first_attempt=NOW(), last_attempt=NOW()
                 WHERE identifier=? AND action=?'
            )->execute([$identifier, $action]);
            $db->commit();
            return;
        }

        $db->prepare(
            'INSERT INTO rate_limits(identifier, action, attempts, first_attempt, last_attempt)
             VALUES(?, ?, 1, NOW(), NOW())'
        )->execute([$identifier, $action]);
        $db->commit();

    } catch (Throwable $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        throw $e;
    }
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------
try {
    $db = getDB();

    // For password-reset: make sure the phone is registered
    if ($purpose === 'reset') {
        $check = $db->prepare('SELECT id FROM users WHERE phone=? LIMIT 1');
        $check->execute([$phone]);
        if (!$check->fetch()) {
            respond(false, 'No account found for this phone number', [], 404);
        }
    }

    enforceMobileOtpCooldown($db, $phone, $purpose);
    rateLimit('otp_ip:' . clientIpIdentifier(), 'send_otp', 20, 600);

    // Generate a stateless HMAC OTP (verified later by pc_verify_stateless_otp)
    $otp = pc_generate_stateless_otp($phone);

    // Dev mode: just log the OTP, skip actual WhatsApp send
    if (WA_DEV_LOG_ONLY) {
        pc_log_runtime_error("DEV — WhatsApp OTP for $phone is $otp");
    } elseif (!wa_send_otp($phone, $otp)) {
        $message = wa_last_error();
        respond(false, $message !== '' ? $message : 'Could not send OTP via WhatsApp. Please try again.', [
            'sent'       => false,
            'expires_in' => OTP_WINDOW_SECONDS,
        ], 503);
    }

    respond(true, 'OTP sent to your WhatsApp', [
        'sent'             => true,
        'expires_in'       => OTP_WINDOW_SECONDS,
        'cooldown_seconds' => OTP_SEND_COOLDOWN_SECONDS,
        'retry_after'      => OTP_SEND_COOLDOWN_SECONDS,
    ]);

} catch (Throwable $e) {
    pc_log_runtime_error('Send OTP error: ' . $e->getMessage());
    respond(false, 'Internal server error', [], 500);
}
