<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

$input = file_get_contents('php://input');
$data = json_decode($input, true) ?: [];
$email = pc_normalize_email_for_otp((string)($data['email'] ?? ''));
$purpose = trim((string)($data['purpose'] ?? 'registration'));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Enter a valid email address', [], 400);
}

try {
    rateLimit('email_otp:' . $email, 'send_email_otp', 3, 600);
    rateLimit('email_otp_ip:' . clientIpIdentifier(), 'send_email_otp', 20, 600);

    if ($purpose === 'endorsement') {
        $auth = requireAuthenticatedUser();
        $db = getDB();
        $stmt = $db->prepare('SELECT email FROM users WHERE id=? LIMIT 1');
        $stmt->execute([(int)$auth['user_id']]);
        $accountEmail = pc_normalize_email_for_otp((string)($stmt->fetchColumn() ?: ''));
        if ($accountEmail === '' || !hash_equals($accountEmail, $email)) {
            respond(false, 'Use your account email for endorsement verification', [], 403);
        }
    }

    if ($purpose === 'update_email') {
        $auth = requireAuthenticatedUser();
        $db = getDB();
        if (pc_email_used_by_another_user($db, $email, (int)$auth['user_id'])) {
            respond(false, 'Email already registered', [], 409);
        }
    }

    if ($purpose === 'reset') {
        $db = getDB();
        $check = $db->prepare('SELECT id FROM users WHERE email=? LIMIT 1');
        $check->execute([$email]);
        if (!$check->fetch()) {
            respond(false, 'No account found for this email address', [], 404);
        }
    }

    $otp = pc_generate_email_otp($email);
    $subject = 'Your Taker Connect verification code';
    $purposeLine = $purpose === 'endorsement'
        ? 'Use this code to confirm your recommendation.'
        : ($purpose === 'update_email'
            ? 'Use this code to verify your new email address.'
            : 'Use this code to continue registration:');
    $text = "Your Taker Connect verification code is {$otp}. {$purposeLine} It expires in " . (int)(OTP_WINDOW_SECONDS / 60) . " minutes. If you did not request this, you can ignore this email.";
    $otpBody = '<p style="margin:0 0 14px;">' . htmlspecialchars($purposeLine, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</p>'
        . '<div style="font-size:32px;font-weight:700;letter-spacing:6px;margin:20px 0;color:#10201b;">' . htmlspecialchars($otp, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8') . '</div>'
        . '<p style="margin:0 0 14px;">This code expires in ' . (int)(OTP_WINDOW_SECONDS / 60) . ' minutes.</p>'
        . '<p style="margin:0;color:#60736b;">If you did not request this, you can ignore this email.</p>';
    $html = pc_email_template('Verify your Taker Connect email', $otpBody, [
        'preheader' => 'Your Taker Connect verification code is ' . $otp . '.',
    ]);

    if (!pc_send_email($email, $subject, $html, $text)) {
        pc_log_runtime_error("Email OTP send failed for {$email}");
        respond(false, 'Could not send verification email. Please try again later.', [], 500);
    }

    respond(true, 'Verification email sent. Please check your inbox and spam folder.', [
        'sent' => true,
        'expires_in' => OTP_WINDOW_SECONDS,
    ]);
} catch (Throwable $e) {
    pc_log_runtime_error('Send email OTP error: ' . $e->getMessage());
    respond(false, 'Internal server error', [], 500);
}
