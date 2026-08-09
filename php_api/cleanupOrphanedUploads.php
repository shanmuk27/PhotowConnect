<?php
require_once __DIR__ . '/config.php';
require_once __DIR__ . '/trustHelpers.php';
require_once __DIR__ . '/cleanupUploadHelpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET' && $_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed', [], 405);
}

requireAdminRequest();

try {
    $execute = in_array(strtolower(trim((string)($_REQUEST['execute'] ?? $_REQUEST['delete'] ?? ''))), ['1', 'true', 'yes'], true);
    $result = pc_run_orphan_upload_cleanup(getDB(), $execute);
    respond(true, $execute ? 'Orphan upload cleanup completed' : 'Orphan upload cleanup dry run completed', $result);
} catch (Throwable $e) {
    pc_log_runtime_error('cleanupOrphanedUploads error: ' . $e->getMessage());
    respond(false, 'Could not clean orphan uploads right now. ' . $e->getMessage(), [], 422);
}
