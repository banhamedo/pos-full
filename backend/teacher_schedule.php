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

if ($method === 'POST' && $action === 'report') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    $note = isset($input['note']) ? trim((string)$input['note']) : '';
    if ($id <= 0) { json_response(['success' => false, 'message' => 'معرّف غير صالح'], 400); }
    $sql = "UPDATE teacher_sessions SET note=" . ($note !== '' ? "'" . $mysqli->real_escape_string($note) . "'" : "NULL") . " WHERE id=$id";
    if (!$mysqli->query($sql)) {
        json_response(['success' => false, 'message' => 'فشل حفظ التقرير', 'details' => $mysqli->error], 500);
    }
    $rRes = $mysqli->query("SELECT id, teacher_id, group_id, session_date, session_time, hours, status, note FROM teacher_sessions WHERE id=$id LIMIT 1");
    $row = $rRes ? $rRes->fetch_assoc() : null;
    $today = date('Y-m-d');
    $data = $row ? map_session_row($row, $today) : ['id' => (string)$id];
    json_response(['success' => true, 'data' => $data]);
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

// Ensure teacher_sessions has a status column
$colRes = $mysqli->query("SHOW COLUMNS FROM teacher_sessions LIKE 'status'");
if ($colRes && $colRes->num_rows === 0) {
    $mysqli->query("ALTER TABLE teacher_sessions ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'scheduled' AFTER hours");
}
// Ensure note column exists
$colRes2 = $mysqli->query("SHOW COLUMNS FROM teacher_sessions LIKE 'note'");
if ($colRes2 && $colRes2->num_rows === 0) {
    $mysqli->query("ALTER TABLE teacher_sessions ADD COLUMN note TEXT NULL AFTER status");
}

function map_session_row($r, $today) {
    $status = $r['status'] ?? 'scheduled';
    if (empty($status)) { $status = 'scheduled'; }
    // If no explicit status, infer by date
    if (!isset($r['status']) || $r['status'] === null || $r['status'] === '') {
        if (!empty($r['session_date']) && $r['session_date'] < $today) { $status = 'completed'; }
    }
    return [
        'id' => (string)$r['id'],
        'teacherId' => isset($r['teacher_id']) ? (string)$r['teacher_id'] : null,
        'groupId' => isset($r['group_id']) ? (string)$r['group_id'] : null,
        'date' => $r['session_date'],
        'time' => $r['session_time'] ?? null,
        'duration' => (int)round(((float)($r['hours'] ?? 0)) * 60),
        'status' => $status,
        'note' => $r['note'] ?? null,
    ];
}

if ($method === 'GET') {
    $teacherId = isset($_GET['teacher_id']) ? (int)$_GET['teacher_id'] : 0;
    if ($teacherId <= 0) { json_response(['success' => false, 'message' => 'teacher_id مطلوب'], 400); }

    $today = date('Y-m-d');
    $from = $_GET['from'] ?? date('Y-m-01');
    $to = $_GET['to'] ?? date('Y-m-t');

    $fromEsc = $mysqli->real_escape_string($from);
    $toEsc = $mysqli->real_escape_string($to);

    $sql = "SELECT id, teacher_id, group_id, session_date, session_time, hours, status, note
            FROM teacher_sessions
            WHERE teacher_id = $teacherId AND session_date BETWEEN '$fromEsc' AND '$toEsc'
            ORDER BY session_date ASC, session_time ASC, id ASC";
    $res = $mysqli->query($sql);
    if (!$res) {
        json_response(['success' => false, 'message' => 'فشل جلب الحصص', 'details' => $mysqli->error], 500);
    }
    $sessions = [];
    $groupIds = [];
    while ($r = $res->fetch_assoc()) {
        $sessions[] = map_session_row($r, $today);
        if (!empty($r['group_id'])) { $groupIds[(string)$r['group_id']] = true; }
    }

    // groups info (only those referenced)
    $groups = [];
    if (!empty($groupIds)) {
        $ids = implode(',', array_map('intval', array_keys($groupIds)));
        $gRes = $mysqli->query("SELECT id, name, level, student_count, time FROM groups WHERE id IN ($ids)");
        if ($gRes) {
            while ($g = $gRes->fetch_assoc()) {
                $groups[] = [
                    'id' => (string)$g['id'],
                    'name' => $g['name'] ?? '',
                    'level' => $g['level'] ?? '',
                    'studentCount' => isset($g['student_count']) ? (int)$g['student_count'] : 0,
                    'time' => $g['time'] ?? null,
                ];
            }
        }
    }

    json_response(['success' => true, 'data' => ['sessions' => $sessions, 'groups' => $groups]]);
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) { $input = $_POST; }

if ($method === 'POST' && $action === 'complete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) { json_response(['success' => false, 'message' => 'معرّف غير صالح'], 400); }
    $note = isset($input['note']) ? trim((string)$input['note']) : '';
    $sql = "UPDATE teacher_sessions SET status='completed'" . ($note !== '' ? ", note='" . $mysqli->real_escape_string($note) . "'" : '') . " WHERE id=$id";
    if (!$mysqli->query($sql)) {
        json_response(['success' => false, 'message' => 'فشل تحديث الحصة', 'details' => $mysqli->error], 500);
    }
    // Return updated row
    $rRes = $mysqli->query("SELECT id, teacher_id, group_id, session_date, session_time, hours, status FROM teacher_sessions WHERE id=$id LIMIT 1");
    $row = $rRes ? $rRes->fetch_assoc() : null;
    $today = date('Y-m-d');
    $data = $row ? map_session_row($row, $today) : ['id' => (string)$id, 'status' => 'completed'];
    json_response(['success' => true, 'data' => $data]);
}

if ($method === 'POST' && $action === 'start') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) { json_response(['success' => false, 'message' => 'معرّف غير صالح'], 400); }
    // For now, ensure status is at least 'scheduled'
    $sql = "UPDATE teacher_sessions SET status='scheduled' WHERE id=$id";
    $mysqli->query($sql);
    $rRes = $mysqli->query("SELECT id, teacher_id, group_id, session_date, session_time, hours, status FROM teacher_sessions WHERE id=$id LIMIT 1");
    $row = $rRes ? $rRes->fetch_assoc() : null;
    $today = date('Y-m-d');
    $data = $row ? map_session_row($row, $today) : ['id' => (string)$id, 'status' => 'scheduled'];
    json_response(['success' => true, 'data' => $data]);
}

if ($method === 'POST' && $action === 'cancel') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) { json_response(['success' => false, 'message' => 'معرّف غير صالح'], 400); }
    $note = isset($input['note']) ? trim((string)$input['note']) : '';
    $sql = "UPDATE teacher_sessions SET status='cancelled'" . ($note !== '' ? ", note='" . $mysqli->real_escape_string($note) . "'" : '') . " WHERE id=$id";
    if (!$mysqli->query($sql)) {
        json_response(['success' => false, 'message' => 'فشل إلغاء الحصة', 'details' => $mysqli->error], 500);
    }
    $rRes = $mysqli->query("SELECT id, teacher_id, group_id, session_date, session_time, hours, status FROM teacher_sessions WHERE id=$id LIMIT 1");
    $row = $rRes ? $rRes->fetch_assoc() : null;
    $today = date('Y-m-d');
    $data = $row ? map_session_row($row, $today) : ['id' => (string)$id, 'status' => 'cancelled'];
    json_response(['success' => true, 'data' => $data]);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
