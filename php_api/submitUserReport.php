<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

function pc_report_target(PDO $db, string $targetRole, int $targetId): ?array
{
    if ($targetRole === 'taker') {
        $stmt = $db->prepare(
            "SELECT t.id, t.user_id, COALESCE(NULLIF(t.full_name, ''), CONCAT('Taker #', t.id)) AS name
             FROM takers t
             LEFT JOIN users u ON u.id=t.user_id
             WHERE t.id=?" . (tableHasColumn($db, 'takers', 'is_active') ? ' AND t.is_active=1' : '') . "
             LIMIT 1"
        );
    } else {
        $stmt = $db->prepare(
            "SELECT c.id, c.user_id, COALESCE(NULLIF(c.name, ''), CONCAT('Client #', c.id)) AS name
             FROM clients c
             LEFT JOIN users u ON u.id=c.user_id
             WHERE c.id=?" . (tableHasColumn($db, 'clients', 'is_active') ? ' AND c.is_active=1' : '') . "
             LIMIT 1"
        );
    }
    $stmt->execute([$targetId]);
    $row = $stmt->fetch(PDO::FETCH_ASSOC);
    return is_array($row) ? $row : null;
}

$input = file_get_contents('php://input');
$data = json_decode($input, true);
if (!is_array($data)) {
    $data = [];
}

$targetRole = strtolower(trim((string)($data['target_role'] ?? '')));
$targetId = (int)($data['target_id'] ?? 0);
$reason = trim((string)($data['reason'] ?? ''));
$details = trim((string)($data['details'] ?? ''));
$contextType = trim((string)($data['context_type'] ?? ''));
$contextId = isset($data['context_id']) ? (int)$data['context_id'] : null;

if (!in_array($targetRole, ['client', 'taker'], true) || $targetId <= 0) {
    respond(false, 'Invalid account to report', [], 422);
}
if ($reason === '') {
    respond(false, 'Reason is required', [], 422);
}
if (mb_strlen($reason) > 500) {
    $reason = mb_substr($reason, 0, 500);
}
if (mb_strlen($details) > 2000) {
    $details = mb_substr($details, 0, 2000);
}
if (mb_strlen($contextType) > 40) {
    $contextType = mb_substr($contextType, 0, 40);
}
if ($contextId !== null && $contextId <= 0) {
    $contextId = null;
}

try {
    $db = getDB();
    $auth = requireAuthenticatedUser(true);
    rateLimit('user-report:' . (int)$auth['user_id'], 'user-report', 20, 3600);
    if (!tableExists($db, 'user_reports')) {
        respond(false, 'Report storage is not installed. Please run the user reports database migration.', [], 503);
    }

    $target = pc_report_target($db, $targetRole, $targetId);
    if ($target === null) {
        respond(false, 'Reported account was not found', [], 404);
    }

    $authRole = (string)$auth['role'];
    $reporterRole = in_array($authRole, ['client', 'taker'], true) ? $authRole : 'user';
    if ($reporterRole === 'user') {
        $preferredRole = $targetRole === 'taker' ? 'client' : 'taker';
        $preferredId = resolveProfileIdForRole($db, $auth, $preferredRole);
        if ($preferredId !== null) {
            $reporterRole = $preferredRole;
        }
    }
    $reporterId = $reporterRole === 'user'
        ? (int)$auth['user_id']
        : (resolveProfileIdForRole($db, $auth, $reporterRole) ?? (int)$auth['user_id']);

    if ($reporterRole === $targetRole && $reporterId === $targetId) {
        respond(false, 'You cannot report your own account', [], 422);
    }
    if ((int)($target['user_id'] ?? 0) === (int)$auth['user_id']) {
        respond(false, 'You cannot report your own account', [], 422);
    }

    $stmt = $db->prepare(
        "INSERT INTO user_reports
            (reporter_user_id, reporter_role, reporter_id, target_role, target_id, reason, details, context_type, context_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $stmt->execute([
        (int)$auth['user_id'],
        $reporterRole,
        $reporterId,
        $targetRole,
        $targetId,
        $reason,
        $details !== '' ? $details : null,
        $contextType !== '' ? $contextType : null,
        $contextId,
    ]);
    $reportId = (int)$db->lastInsertId();

    $countStmt = $db->prepare(
        "SELECT COUNT(*) FROM user_reports
         WHERE target_role=? AND target_id=? AND status IN ('open','reviewing')"
    );
    $countStmt->execute([$targetRole, $targetId]);
    $openCount = (int)$countStmt->fetchColumn();
    if ($openCount >= 2) {
        pc_log_runtime_error("Account report threshold reached for {$targetRole}:{$targetId} ({$openCount} open reports)");
    }

    respond(true, 'Report submitted', ['id' => $reportId, 'report_count' => $openCount]);
} catch (PDOException $e) {
    pc_log_runtime_error('User report submission error: ' . $e->getMessage());
    respond(false, 'Could not submit report right now', [], 500);
}
