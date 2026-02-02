<?php

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

// Ensure table exists
$createSql = "CREATE TABLE IF NOT EXISTS `session_attendance` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `session_id` INT UNSIGNED NOT NULL,
  `student_id` INT UNSIGNED NOT NULL,
  `status` ENUM('present','absent','late','excused') NOT NULL,
  `note` TEXT NULL,
  `late_minutes` INT UNSIGNED NULL,
  `rating` INT UNSIGNED NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `u_session_student` (`session_id`,`student_id`),
  KEY `idx_session` (`session_id`),
  CONSTRAINT `fk_sa_session` FOREIGN KEY (`session_id`) REFERENCES `teacher_sessions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_sa_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
$mysqli->query($createSql);

function map_row(array $r): array {
    return [
        'id' => (string)$r['id'],
        'sessionId' => (string)$r['session_id'],
        'studentId' => (string)$r['student_id'],
        'status' => $r['status'],
        'note' => $r['note'],
        'lateMinutes' => isset($r['late_minutes']) ? (int)$r['late_minutes'] : null,
        'rating' => isset($r['rating']) ? (int)$r['rating'] : null,
        'updatedAt' => $r['updated_at'] ?? null,
    ];
}

if ($method === 'GET') {
    $sessionId = isset($_GET['session_id']) ? (int)$_GET['session_id'] : 0;
    if ($sessionId <= 0) { json_response(['success'=>false,'message'=>'session_id مطلوب'], 400); }
    $res = $mysqli->query("SELECT * FROM session_attendance WHERE session_id = $sessionId ORDER BY id ASC");
    $rows = [];
    if ($res) {
        while ($r = $res->fetch_assoc()) { $rows[] = map_row($r); }
    }
    json_response(['success'=>true,'data'=>$rows]);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) { $input = $_POST; }

if ($method === 'POST' && $action === 'save') {
    $sessionId = isset($input['sessionId']) ? (int)$input['sessionId'] : 0;
    $records = isset($input['records']) && is_array($input['records']) ? $input['records'] : [];
    if ($sessionId <= 0) { json_response(['success'=>false,'message'=>'sessionId مطلوب'], 400); }

    $stmt = $mysqli->prepare("INSERT INTO session_attendance (session_id, student_id, status, note, late_minutes, rating)
      VALUES (?,?,?,?,?,?)
      ON DUPLICATE KEY UPDATE status=VALUES(status), note=VALUES(note), late_minutes=VALUES(late_minutes), rating=VALUES(rating)");
    if (!$stmt) { json_response(['success'=>false,'message'=>'فشل إعداد الاستعلام', 'details'=>$mysqli->error], 500); }

    foreach ($records as $rec) {
        $studentId = (int)($rec['studentId'] ?? 0);
        $status = in_array($rec['status'] ?? '', ['present','absent','late','excused'], true) ? $rec['status'] : 'absent';
        $note = isset($rec['note']) ? (string)$rec['note'] : null;
        $late = isset($rec['lateMinutes']) ? (int)$rec['lateMinutes'] : null;
        $rating = isset($rec['rating']) ? (int)$rec['rating'] : null;
        $stmt->bind_param('iissii', $sessionId, $studentId, $status, $note, $late, $rating);
        if (!$stmt->execute()) {
            $stmt->close();
            json_response(['success'=>false,'message'=>'فشل حفظ الحضور','details'=>$stmt->error], 500);
        }
    }
    $stmt->close();

    // Return saved
    $res = $mysqli->query("SELECT * FROM session_attendance WHERE session_id = $sessionId ORDER BY id ASC");
    $rows = [];
    if ($res) { while ($r = $res->fetch_assoc()) { $rows[] = map_row($r); } }
    json_response(['success'=>true,'message'=>'تم حفظ الحضور', 'data'=>$rows]);
}

json_response(['success'=>false,'message'=>'طلب غير مدعوم'], 405);
