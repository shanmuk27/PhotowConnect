<?php

function pc_cleanup_add_managed_reference(array &$references, ?string $value): void
{
    $relative = extractManagedImageRelativePath((string)$value);
    if ($relative !== null) {
        $references[$relative] = true;
    }
}

function pc_cleanup_add_verification_reference(array &$references, ?string $value): void
{
    $relative = ltrim(str_replace('\\', '/', trim((string)$value)), '/');
    if ($relative !== '' && strpos($relative, '..') === false) {
        $references[$relative] = true;
    }
}

function pc_cleanup_collect_rows(PDO $db, string $sql): array
{
    try {
        return $db->query($sql)->fetchAll(PDO::FETCH_COLUMN) ?: [];
    } catch (Throwable $e) {
        pc_log_runtime_error('cleanupOrphanedUploads query failed: ' . $e->getMessage());
        return [];
    }
}

function pc_cleanup_scan_files(string $root, array $allowedExtensions): array
{
    $realRoot = realpath($root);
    if ($realRoot === false || !is_dir($realRoot)) {
        return [];
    }

    $files = [];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($realRoot, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::SELF_FIRST
    );
    foreach ($iterator as $item) {
        if (!$item->isFile()) {
            continue;
        }
        $name = $item->getFilename();
        if ($name === '.htaccess' || $name === 'index.html') {
            continue;
        }
        $extension = strtolower(pathinfo($name, PATHINFO_EXTENSION));
        if (!in_array($extension, $allowedExtensions, true)) {
            continue;
        }
        $files[] = $item->getPathname();
    }
    return $files;
}

function pc_cleanup_relative_to_root(string $root, string $path): ?string
{
    $realRoot = realpath($root);
    $realPath = realpath($path);
    if ($realRoot === false || $realPath === false || !pc_path_is_same_or_inside($realPath, $realRoot)) {
        return null;
    }
    return ltrim(str_replace('\\', '/', substr($realPath, strlen($realRoot))), '/');
}

function pc_cleanup_delete_empty_dirs(string $root, string $stopRoot): int
{
    $deleted = 0;
    $realRoot = realpath($root);
    $realStop = realpath($stopRoot);
    if ($realRoot === false || $realStop === false || !pc_path_is_same_or_inside($realRoot, $realStop)) {
        return 0;
    }

    $dirs = [];
    $iterator = new RecursiveIteratorIterator(
        new RecursiveDirectoryIterator($realRoot, FilesystemIterator::SKIP_DOTS),
        RecursiveIteratorIterator::CHILD_FIRST
    );
    foreach ($iterator as $item) {
        if ($item->isDir() && !$item->isLink()) {
            $dirs[] = $item->getPathname();
        }
    }
    $dirs[] = $realRoot;

    foreach ($dirs as $dir) {
        $realDir = realpath($dir);
        if ($realDir === false || $realDir === $realStop || !pc_path_is_same_or_inside($realDir, $realStop)) {
            continue;
        }
        $entries = @scandir($realDir);
        if ($entries !== false && count(array_diff($entries, ['.', '..'])) === 0 && @rmdir($realDir)) {
            $deleted++;
        }
    }
    return $deleted;
}

function pc_run_orphan_upload_cleanup(PDO $db, bool $execute): array
{
    ensureTrustSchema($db);
    $projectRoot = getProjectRootPath();

    $imageReferences = [];
    if (tableExists($db, 'taker_post_images')) {
        foreach (pc_cleanup_collect_rows($db, 'SELECT image_url FROM taker_post_images WHERE image_url IS NOT NULL AND image_url != ""') as $value) {
            pc_cleanup_add_managed_reference($imageReferences, $value);
        }
    }
    if (tableExists($db, 'portfolio_samples')) {
        foreach (pc_cleanup_collect_rows($db, 'SELECT image_url FROM portfolio_samples WHERE image_url IS NOT NULL AND image_url != ""') as $value) {
            pc_cleanup_add_managed_reference($imageReferences, $value);
        }
    }
    if (tableExists($db, 'takers')) {
        foreach (['profile_image_url', 'profile_thumb_url'] as $column) {
            if (tableHasColumn($db, 'takers', $column)) {
                foreach (pc_cleanup_collect_rows($db, "SELECT {$column} FROM takers WHERE {$column} IS NOT NULL AND {$column} != ''") as $value) {
                    pc_cleanup_add_managed_reference($imageReferences, $value);
                }
            }
        }
    }
    if (tableExists($db, 'clients')) {
        foreach (['profile_image_url', 'profile_thumb_url'] as $column) {
            if (tableHasColumn($db, 'clients', $column)) {
                foreach (pc_cleanup_collect_rows($db, "SELECT {$column} FROM clients WHERE {$column} IS NOT NULL AND {$column} != ''") as $value) {
                    pc_cleanup_add_managed_reference($imageReferences, $value);
                }
            }
        }
    }

    $verificationReferences = [];
    if (tableExists($db, 'taker_verifications') && tableHasColumn($db, 'taker_verifications', 'aadhaar_front_url')) {
        foreach (pc_cleanup_collect_rows($db, 'SELECT aadhaar_front_url FROM taker_verifications WHERE aadhaar_front_url IS NOT NULL AND aadhaar_front_url != ""') as $value) {
            pc_cleanup_add_verification_reference($verificationReferences, $value);
        }
    }
    if (tableExists($db, 'studio_verifications')) {
        foreach (['gst_certificate_url', 'shop_license_url', 'signboard_url', 'owner_aadhaar_url'] as $column) {
            if (tableHasColumn($db, 'studio_verifications', $column)) {
                foreach (pc_cleanup_collect_rows($db, "SELECT {$column} FROM studio_verifications WHERE {$column} IS NOT NULL AND {$column} != ''") as $value) {
                    pc_cleanup_add_verification_reference($verificationReferences, $value);
                }
            }
        }
    }

    $deletedFiles = [];
    $orphanFiles = [];
    $imagePhotosRoot = $projectRoot . DIRECTORY_SEPARATOR . 'PhotoConnectImages' . DIRECTORY_SEPARATOR . 'photos';
    foreach (pc_cleanup_scan_files($imagePhotosRoot, ['jpg', 'jpeg', 'png', 'webp']) as $absolutePath) {
        $relative = pc_cleanup_relative_to_root($projectRoot, $absolutePath);
        if ($relative === null || isset($imageReferences[$relative])) {
            continue;
        }
        $orphanFiles[] = $relative;
        if ($execute && @unlink($absolutePath)) {
            $deletedFiles[] = $relative;
        }
    }

    $verificationRoot = pc_verification_private_root();
    foreach (pc_cleanup_scan_files($verificationRoot, ['jpg', 'jpeg', 'png', 'webp', 'pdf']) as $absolutePath) {
        $relative = pc_cleanup_relative_to_root($verificationRoot, $absolutePath);
        if ($relative === null || isset($verificationReferences[$relative])) {
            continue;
        }
        $displayPath = 'PhotoConnectPrivate/verification_docs/' . $relative;
        $orphanFiles[] = $displayPath;
        if ($execute && @unlink($absolutePath)) {
            $deletedFiles[] = $displayPath;
        }
    }

    $deletedDirs = 0;
    if ($execute) {
        if (is_dir($imagePhotosRoot)) {
            $deletedDirs += pc_cleanup_delete_empty_dirs($imagePhotosRoot, $imagePhotosRoot);
        }
        if (is_dir($verificationRoot)) {
            $deletedDirs += pc_cleanup_delete_empty_dirs($verificationRoot, $verificationRoot);
        }
    }

    return [
        'execute' => $execute,
        'referenced_image_files' => count($imageReferences),
        'referenced_verification_files' => count($verificationReferences),
        'orphan_files_found' => count($orphanFiles),
        'files_deleted' => count($deletedFiles),
        'empty_directories_deleted' => $deletedDirs,
        'orphan_files' => array_slice($orphanFiles, 0, 200),
        'deleted_files' => array_slice($deletedFiles, 0, 200),
        'truncated' => count($orphanFiles) > 200 || count($deletedFiles) > 200,
    ];
}
