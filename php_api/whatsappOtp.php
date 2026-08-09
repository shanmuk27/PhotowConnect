<?php
/**
 * whatsappOtp.php  (internal helper — NOT a public endpoint)
 *
 * Sends a one-time passcode via WhatsApp using the Meta Cloud API
 * authentication template.
 *
 * Usage (called from sendOtp.php):
 *   require_once __DIR__ . '/whatsappOtp.php';
 *   $ok = wa_send_otp($phone10, $otp);   // true = sent, false = failed
 *
 * Prerequisites in .env:
 *   WHATSAPP_PHONE_NUMBER_ID   — from Meta → WhatsApp → API Setup
 *   WHATSAPP_ACCESS_TOKEN      — Permanent system-user token
 *   WHATSAPP_OTP_TEMPLATE_NAME — e.g. "otp_message"  (your approved template)
 *   WHATSAPP_OTP_TEMPLATE_LANG — e.g. "en_US"
 */

require_once __DIR__ . '/config.php';

function wa_set_last_error(string $message): void
{
    $GLOBALS['WA_LAST_ERROR'] = trim($message);
}

function wa_last_error(): string
{
    return trim((string)($GLOBALS['WA_LAST_ERROR'] ?? ''));
}

/**
 * Send an OTP via WhatsApp authentication template.
 *
 * @param  string $phone10  10-digit Indian mobile number (no country code)
 * @param  string $otp      6-digit OTP string
 * @return bool             true if Meta accepted the message
 */
function wa_send_otp(string $phone10, string $otp): bool
{
    wa_set_last_error('');

    $phoneNumberId = trim((string) WHATSAPP_PHONE_NUMBER_ID);
    $accessToken   = trim((string) WHATSAPP_ACCESS_TOKEN);
    $templateName  = trim((string) WHATSAPP_OTP_TEMPLATE_NAME);
    $templateLang  = trim((string) WHATSAPP_OTP_TEMPLATE_LANG) ?: 'en_US';

    if ($phoneNumberId === '' || $accessToken === '' || $templateName === '') {
        $message = 'WhatsApp OTP config is incomplete. Missing phone number ID, access token, or template name.';
        wa_set_last_error($message);
        pc_log_runtime_error('WhatsApp OTP: missing WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN / WHATSAPP_OTP_TEMPLATE_NAME in .env');
        return false;
    }

    // Convert 10-digit number to E.164 (+91XXXXXXXXXX)
    $e164 = '+91' . $phone10;

    /**
     * Meta authentication template payload.
     * The template must be approved in Meta Business Manager and have one
     * body variable ({{1}}) for the OTP code.
     *
     * Example template body:
     *   "Your Taker Connect verification code is {{1}}. Do not share it."
     */
    $body = [
        'messaging_product' => 'whatsapp',
        'to'                => $e164,
        'type'              => 'template',
        'template'          => [
            'name'     => $templateName,
            'language' => ['code' => $templateLang],
            'components' => [
                [
                    'type'       => 'body',
                    'parameters' => [
                        ['type' => 'text', 'text' => $otp],
                    ],
                ],
                // "Copy code" button — only include if your template has it
                // [
                //     'type'    => 'button',
                //     'sub_type'=> 'url',
                //     'index'   => '0',
                //     'parameters' => [['type' => 'text', 'text' => $otp]],
                // ],
            ],
        ],
    ];

    $url = 'https://graph.facebook.com/v21.0/' . rawurlencode($phoneNumberId) . '/messages';

    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_POST           => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 15,
        CURLOPT_HTTPHEADER     => [
            'Authorization: Bearer ' . $accessToken,
            'Content-Type: application/json',
        ],
        CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    ]);

    $response  = curl_exec($ch);
    $httpCode  = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $curlError = curl_error($ch);
    curl_close($ch);

    $decoded = json_decode((string) $response, true);
    $metaMessage = trim((string)($decoded['error']['message'] ?? ''));
    $metaDetails = trim((string)($decoded['error']['error_data']['details'] ?? ''));

    if ($response === false || $httpCode < 200 || $httpCode >= 300) {
        $userMessage = 'Could not send OTP via WhatsApp. Please try again.';
        if ($metaDetails !== '') {
            $userMessage = 'WhatsApp template error: ' . $metaDetails;
        } elseif ($metaMessage !== '') {
            $userMessage = 'WhatsApp send failed: ' . $metaMessage;
        } elseif ($curlError !== '') {
            $userMessage = 'WhatsApp send failed: ' . $curlError;
        }
        wa_set_last_error($userMessage);
        pc_log_runtime_error(
            'WhatsApp OTP send failed: HTTP ' . $httpCode .
            ($curlError !== '' ? ' curl=' . $curlError : '') .
            ' response=' . substr((string) $response, 0, 400)
        );
        return false;
    }

    // Meta returns { messages: [{ id: "wamid.xxx", message_status: "accepted" }] }
    if (!isset($decoded['messages'][0]['id'])) {
        wa_set_last_error('WhatsApp did not return a message ID for the OTP request.');
        pc_log_runtime_error('WhatsApp OTP: unexpected response: ' . substr((string) $response, 0, 400));
        return false;
    }

    return true;
}
