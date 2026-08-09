<?php

function ensureEventsSchema(PDO $db): void
{
    $db->exec(
        "CREATE TABLE IF NOT EXISTS events (
            id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
            booking_id INT UNSIGNED DEFAULT NULL,
            created_by_role ENUM('client','taker') NOT NULL,
            created_by_id INT UNSIGNED NOT NULL,
            client_id INT UNSIGNED DEFAULT NULL,
            taker_id INT UNSIGNED DEFAULT NULL,
            title VARCHAR(180) NOT NULL,
            event_date DATE NOT NULL,
            day_part ENUM('full_day','first_half','second_half') NOT NULL DEFAULT 'full_day',
            service_type VARCHAR(64) DEFAULT NULL,
            location VARCHAR(255) DEFAULT NULL,
            client_name VARCHAR(150) DEFAULT NULL,
            client_phone VARCHAR(20) DEFAULT NULL,
            taker_name VARCHAR(150) DEFAULT NULL,
            total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00,
            notes TEXT DEFAULT NULL,
            status ENUM('Upcoming','Pending','Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Upcoming',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            UNIQUE KEY uq_events_booking(booking_id),
            INDEX idx_events_actor(created_by_role, created_by_id, event_date),
            INDEX idx_events_client(client_id, event_date),
            INDEX idx_events_taker(taker_id, event_date),
            INDEX idx_events_status(status, event_date),
            CONSTRAINT fk_events_booking FOREIGN KEY(booking_id) REFERENCES bookings(id) ON DELETE SET NULL,
            CONSTRAINT fk_events_client FOREIGN KEY(client_id) REFERENCES clients(id) ON DELETE SET NULL,
            CONSTRAINT fk_events_taker FOREIGN KEY(taker_id) REFERENCES takers(id) ON DELETE SET NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
    );

    $columns = [
        'booking_id' => 'ALTER TABLE events ADD COLUMN booking_id INT UNSIGNED DEFAULT NULL AFTER id',
        'created_by_role' => "ALTER TABLE events ADD COLUMN created_by_role ENUM('client','taker') NOT NULL DEFAULT 'client' AFTER booking_id",
        'created_by_id' => 'ALTER TABLE events ADD COLUMN created_by_id INT UNSIGNED NOT NULL DEFAULT 0 AFTER created_by_role',
        'client_id' => 'ALTER TABLE events ADD COLUMN client_id INT UNSIGNED DEFAULT NULL AFTER created_by_id',
        'taker_id' => 'ALTER TABLE events ADD COLUMN taker_id INT UNSIGNED DEFAULT NULL AFTER client_id',
        'title' => "ALTER TABLE events ADD COLUMN title VARCHAR(180) NOT NULL DEFAULT 'Event' AFTER taker_id",
        'event_date' => 'ALTER TABLE events ADD COLUMN event_date DATE DEFAULT NULL AFTER title',
        'day_part' => "ALTER TABLE events ADD COLUMN day_part ENUM('full_day','first_half','second_half') NOT NULL DEFAULT 'full_day' AFTER event_date",
        'service_type' => 'ALTER TABLE events ADD COLUMN service_type VARCHAR(64) DEFAULT NULL AFTER day_part',
        'location' => 'ALTER TABLE events ADD COLUMN location VARCHAR(255) DEFAULT NULL AFTER service_type',
        'client_name' => 'ALTER TABLE events ADD COLUMN client_name VARCHAR(150) DEFAULT NULL AFTER location',
        'client_phone' => 'ALTER TABLE events ADD COLUMN client_phone VARCHAR(20) DEFAULT NULL AFTER client_name',
        'taker_name' => 'ALTER TABLE events ADD COLUMN taker_name VARCHAR(150) DEFAULT NULL AFTER client_phone',
        'total_amount' => 'ALTER TABLE events ADD COLUMN total_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER taker_name',
        'paid_amount' => 'ALTER TABLE events ADD COLUMN paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER total_amount',
        'notes' => 'ALTER TABLE events ADD COLUMN notes TEXT DEFAULT NULL AFTER paid_amount',
        'status' => "ALTER TABLE events ADD COLUMN status ENUM('Upcoming','Pending','Confirmed','Completed','Cancelled') NOT NULL DEFAULT 'Upcoming' AFTER notes",
        'created_at' => 'ALTER TABLE events ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP AFTER status',
        'updated_at' => 'ALTER TABLE events ADD COLUMN updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_at',
    ];

    foreach ($columns as $column => $sql) {
        if (!tableHasColumn($db, 'events', $column, true)) {
            $db->exec($sql);
        }
    }

    pc_ensure_event_index($db, 'uq_events_booking', 'ALTER TABLE events ADD UNIQUE KEY uq_events_booking(booking_id)');
    pc_ensure_event_index($db, 'idx_events_actor', 'ALTER TABLE events ADD INDEX idx_events_actor(created_by_role, created_by_id, event_date)');
    pc_ensure_event_index($db, 'idx_events_client', 'ALTER TABLE events ADD INDEX idx_events_client(client_id, event_date)');
    pc_ensure_event_index($db, 'idx_events_taker', 'ALTER TABLE events ADD INDEX idx_events_taker(taker_id, event_date)');
    pc_ensure_event_index($db, 'idx_events_status', 'ALTER TABLE events ADD INDEX idx_events_status(status, event_date)');
}

function pc_event_index_exists(PDO $db, string $indexName): bool
{
    try {
        $stmt = $db->prepare(
            'SELECT COUNT(*)
             FROM information_schema.statistics
             WHERE table_schema=? AND table_name=\'events\' AND index_name=?'
        );
        $stmt->execute([DB_NAME, $indexName]);
        return ((int)$stmt->fetchColumn()) > 0;
    } catch (Throwable $e) {
        return false;
    }
}

function pc_ensure_event_index(PDO $db, string $indexName, string $sql): void
{
    if (!pc_event_index_exists($db, $indexName)) {
        $db->exec($sql);
    }
}

function normalizeEventStatus(string $status, bool $fromBooking = false): string
{
    $status = trim($status);
    $allowed = $fromBooking
        ? ['Pending', 'Confirmed', 'Completed', 'Cancelled']
        : ['Upcoming', 'Pending', 'Confirmed', 'Completed', 'Cancelled'];
    return in_array($status, $allowed, true) ? $status : ($fromBooking ? 'Pending' : 'Upcoming');
}

function normalizeMoney($value): float
{
    if ($value === null || $value === '') {
        return 0.0;
    }
    return max(0.0, round((float)$value, 2));
}

function resolveEventClientProfileId(PDO $db, array $auth): ?int
{
    $role = (string)($auth['role'] ?? '');
    $userId = (int)($auth['user_id'] ?? 0);
    if ($userId <= 0) {
        return null;
    }

    $activeClause = tableHasColumn($db, 'clients', 'is_active') ? ' AND is_active=1' : '';
    if (tableHasColumn($db, 'clients', 'user_id')) {
        $stmt = $db->prepare(
            'SELECT id
             FROM clients
             WHERE user_id=?' . $activeClause . '
             LIMIT 1'
        );
        $stmt->execute([$userId]);
        $clientId = $stmt->fetchColumn();
        return $clientId !== false ? (int)$clientId : null;
    }

    if ($role === 'client') {
        $stmt = $db->prepare(
            'SELECT id
             FROM clients
             WHERE id=?' . $activeClause . '
             LIMIT 1'
        );
        $stmt->execute([$userId]);
        $clientId = $stmt->fetchColumn();
        return $clientId !== false ? (int)$clientId : null;
    }

    $takerProfileId = resolveEventTakerProfileId($db, $auth);
    if ($takerProfileId !== null && tableHasColumn($db, 'clients', 'linked_taker_id')) {
        $stmt = $db->prepare(
            'SELECT id
             FROM clients
             WHERE linked_taker_id=?' . $activeClause . '
             LIMIT 1'
        );
        $stmt->execute([$takerProfileId]);
        $clientId = $stmt->fetchColumn();
        return $clientId !== false ? (int)$clientId : null;
    }

    return null;
}

function resolveEventTakerProfileId(PDO $db, array $auth): ?int
{
    $role = (string)($auth['role'] ?? '');
    $userId = (int)($auth['user_id'] ?? 0);
    if ($userId <= 0) {
        return null;
    }

    $activeClause = tableHasColumn($db, 'takers', 'is_active') ? ' AND is_active=1' : '';
    if (tableHasColumn($db, 'takers', 'user_id')) {
        $stmt = $db->prepare(
            'SELECT id
             FROM takers
             WHERE user_id=?' . $activeClause . '
             LIMIT 1'
        );
        $stmt->execute([$userId]);
        $takerId = $stmt->fetchColumn();
        if ($takerId !== false) {
            return (int)$takerId;
        }
    }

    if ($role === 'taker') {
        $stmt = $db->prepare(
            'SELECT id
             FROM takers
             WHERE id=?' . $activeClause . '
             LIMIT 1'
        );
        $stmt->execute([$userId]);
        $takerId = $stmt->fetchColumn();
        return $takerId !== false ? (int)$takerId : null;
    }

    return null;
}

function eventRowForResponse(array $row): array
{
    $total = normalizeMoney($row['total_amount'] ?? 0);
    $paid = min($total, normalizeMoney($row['paid_amount'] ?? 0));
    $row['id'] = (int)$row['id'];
    $row['booking_id'] = isset($row['booking_id']) ? (int)$row['booking_id'] : null;
    $row['created_by_id'] = (int)$row['created_by_id'];
    $row['client_id'] = isset($row['client_id']) ? (int)$row['client_id'] : null;
    $row['taker_id'] = isset($row['taker_id']) ? (int)$row['taker_id'] : null;
    $row['client_phone'] = normalize_phone_digits_string((string)($row['client_phone'] ?? '')) ?: null;
    $row['taker_phone'] = normalize_phone_digits_string((string)($row['taker_phone'] ?? '')) ?: null;
    $row['day_part'] = $row['day_part'] ?? 'full_day';
    $row['total_amount'] = $total;
    $row['paid_amount'] = $paid;
    $row['balance_amount'] = max(0.0, round($total - $paid, 2));
    return $row;
}

function upsertEventForBooking(PDO $db, int $bookingId): void
{
    ensureEventsSchema($db);
    $stmt = $db->prepare(
        'SELECT b.*, c.name AS client_name, c.phone AS client_phone, t.full_name AS taker_name
         FROM bookings b
         JOIN clients c ON c.id = b.client_id
         JOIN takers t ON t.id = b.taker_id
         WHERE b.id=?
         LIMIT 1'
    );
    $stmt->execute([$bookingId]);
    $booking = $stmt->fetch();
    if (!$booking) {
        return;
    }

    $service = trim((string)($booking['service_type'] ?? ''));
    $title = trim(str_replace('_', ' ', $service));
    if ($title === '') {
        $title = 'Booked event';
    }

    $status = normalizeEventStatus((string)($booking['status'] ?? 'Pending'), true);
    $hasDayPart = tableHasColumn($db, 'events', 'day_part', true) && tableHasColumn($db, 'bookings', 'day_part', true);
    $insert = $db->prepare(
        'INSERT INTO events (
            booking_id, created_by_role, created_by_id, client_id, taker_id, title,
            event_date' . ($hasDayPart ? ', day_part' : '') . ', service_type, location, client_name, client_phone, taker_name,
            notes, status
         ) VALUES (?, \'client\', ?, ?, ?, ?, ?' . ($hasDayPart ? ', ?' : '') . ', ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
            client_id=VALUES(client_id),
            taker_id=VALUES(taker_id),
            event_date=VALUES(event_date),' . ($hasDayPart ? '
            day_part=VALUES(day_part),' : '') . '
            service_type=VALUES(service_type),
            location=VALUES(location),
            client_name=VALUES(client_name),
            client_phone=VALUES(client_phone),
            taker_name=VALUES(taker_name),
            notes=VALUES(notes),
            status=VALUES(status),
            updated_at=NOW()'
    );
    $params = [
        $bookingId,
        (int)$booking['client_id'],
        (int)$booking['client_id'],
        (int)$booking['taker_id'],
        ucwords($title),
        $booking['booking_date'],
    ];
    if ($hasDayPart) {
        $params[] = $booking['day_part'] ?? 'full_day';
    }
    $params = array_merge($params, [
        $service !== '' ? $service : null,
        $booking['event_location'] ?: null,
        $booking['client_name'] ?: null,
        $booking['client_phone'] ?: null,
        $booking['taker_name'] ?: null,
        $booking['notes'] ?: null,
        $status,
    ]);
    $insert->execute($params);
}

function canAccessEventRow(PDO $db, array $auth, array $row): bool
{
    $role = (string)$auth['role'];
    $id = (int)$auth['user_id'];
    if (($row['created_by_role'] ?? '') === $role && (int)($row['created_by_id'] ?? 0) === $id) {
        return true;
    }
    $clientProfileId = resolveEventClientProfileId($db, $auth);
    if ($clientProfileId !== null) {
        if ((int)($row['created_by_id'] ?? 0) === $clientProfileId && ($row['created_by_role'] ?? '') === 'client') {
            return true;
        }
        if ((int)($row['client_id'] ?? 0) === $clientProfileId) {
            return true;
        }
    }
    if ($role === 'client' && (int)($row['client_id'] ?? 0) === $id) {
        return true;
    }
    if ($role === 'taker' && (int)($row['taker_id'] ?? 0) === $id) {
        return true;
    }
    return false;
}
