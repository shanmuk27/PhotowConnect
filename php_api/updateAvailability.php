<?php
require_once 'config.php';
require_once 'bookingDayPartHelpers.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') respond(false, 'Method not allowed', [], 405);

$body = json_decode(file_get_contents('php://input'), true);
if (empty($body['taker_id']) || empty($body['dates']) || !is_array($body['dates'])) {
    respond(false, 'Missing taker_id or dates', [], 422);
}

$takerId = (int)$body['taker_id'];
$validStatuses = ['Available', 'Not Available'];
$today = date('Y-m-d');
$validRows = [];
$skippedPast = 0;

foreach ($body['dates'] as $entry) {
    $date = (string)($entry['date'] ?? '');
    $status = (string)($entry['status'] ?? '');
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) continue;
    if (!in_array($status, $validStatuses, true)) continue;
    if ($date < $today) {
        $skippedPast++;
        continue;
    }
    $dayPart = normalizeDayPart($entry['day_part'] ?? 'full_day');
    $validRows[$date . '|' . $dayPart] = [$date, $status, $dayPart];
}

if (empty($validRows)) {
    respond(true, 'No editable dates', [
        'updated_count' => 0,
        'skipped_booked_count' => 0,
        'skipped_past_count' => $skippedPast,
    ]);
}

try {
    $db = getDB();
    ensureBookingDayPartSchema($db);
    $auth = requireAuthenticatedUser();
    authorizeTaker($db, $auth, $takerId);

    $chk = $db->prepare('SELECT id FROM takers WHERE id=? AND is_active=1 LIMIT 1');
    $chk->execute([$takerId]);
    if (!$chk->fetch()) respond(false, 'Taker not found', [], 404);

    $maxRetries = 3;
    $retryCount = 0;

    while (true) {
        try {
            $db->beginTransaction();

            $conflictStmt = $db->prepare(
                "SELECT id
                 FROM bookings
                 WHERE taker_id=?
                   AND booking_date=?
                   AND status IN ('Confirmed','Completed')
                   AND " . dayPartConflictSql() . "
                 LIMIT 1
                 FOR UPDATE"
            );
            $activePartsStmt = $db->prepare(
                "SELECT day_part
                 FROM bookings
                 WHERE taker_id=?
                   AND booking_date=?
                   AND status IN ('Confirmed','Completed')
                 FOR UPDATE"
            );
            $deleteDateStmt = $db->prepare(
                'DELETE FROM availability WHERE taker_id=? AND date=?'
            );
            $deleteFullStmt = $db->prepare(
                'DELETE FROM availability WHERE taker_id=? AND date=? AND day_part=?'
            );
            $deletePartsStmt = $db->prepare(
                "DELETE FROM availability
                 WHERE taker_id=?
                   AND date=?
                   AND day_part IN ('first_half','second_half')"
            );
            $upsert = $db->prepare(
                "INSERT INTO availability(taker_id, date, status, day_part)
                 VALUES(?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE status=VALUES(status), updated_at=NOW()"
            );

            $updated = 0;
            $skippedBooked = 0;
            $rowsByDate = [];
            foreach ($validRows as $row) {
                $rowsByDate[$row[0]][] = [
                    'date' => $row[0],
                    'status' => $row[1],
                    'day_part' => $row[2],
                ];
            }

            foreach ($rowsByDate as $date => $rows) {
                $activePartsStmt->execute([$takerId, $date]);
                $activeParts = array_values(array_unique(array_map(
                    static fn($booking) => normalizeDayPart($booking['day_part'] ?? 'full_day'),
                    $activePartsStmt->fetchAll()
                )));

                $writableRows = [];
                foreach ($rows as $row) {
                    $dayPart = normalizeDayPart($row['day_part'] ?? 'full_day');
                    $conflictStmt->execute([$takerId, $date, $dayPart, $dayPart]);
                    if ($conflictStmt->fetch()) {
                        $skippedBooked++;
                        continue;
                    }
                    $row['day_part'] = $dayPart;
                    $writableRows[] = $row;
                }

                if (empty($writableRows)) {
                    continue;
                }

                $hasFullDay = false;
                foreach ($writableRows as $row) {
                    if ($row['day_part'] === 'full_day') {
                        $hasFullDay = true;
                        break;
                    }
                }

                if ($hasFullDay && empty($activeParts)) {
                    $deleteDateStmt->execute([$takerId, $date]);
                } elseif ($hasFullDay) {
                    $deletePartsStmt->execute([$takerId, $date]);
                } else {
                    $deleteFullStmt->execute([$takerId, $date, 'full_day']);
                    foreach ($writableRows as $row) {
                        $deleteFullStmt->execute([$takerId, $date, $row['day_part']]);
                    }
                }

                foreach ($writableRows as $row) {
                    $upsert->execute([$takerId, $date, $row['status'], $row['day_part']]);
                    $updated++;
                }
            }

            $db->commit();
            respond(true, "Updated $updated date(s)", [
                'updated_count' => $updated,
                'skipped_booked_count' => $skippedBooked,
                'skipped_past_count' => $skippedPast,
            ]);
        } catch (PDOException $e) {
            if ($db->inTransaction()) $db->rollBack();
            if (in_array($e->errorInfo[1] ?? 0, [1213, 1205], true) && $retryCount < $maxRetries) {
                $retryCount++;
                usleep(random_int(10000, 50000));
                continue;
            }
            respond(false, $e->getMessage(), [], 500);
        }
    }
} catch (Throwable $e) {
    respond(false, $e->getMessage(), [], 500);
}
