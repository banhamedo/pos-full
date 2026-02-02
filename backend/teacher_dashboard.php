<?php

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET') {
    json_response(['success' => false, 'message' => 'Method not allowed'], 405);
}

$teacherId = isset($_GET['teacher_id']) ? (int)$_GET['teacher_id'] : 0;
if ($teacherId <= 0) {
    json_response(['success' => false, 'message' => 'teacher_id is required'], 400);
}

$today = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');

// Fetch teacher hourly rate
$hourlyRate = 0.0;
$res = $mysqli->query("SELECT hourly_rate, teacher_type, hourly_rate_quran FROM users WHERE id = $teacherId AND role = 'teacher' LIMIT 1");
if ($res && $row = $res->fetch_assoc()) {
    $teacherType = $row['teacher_type'] ?? null;
    if ($teacherType === 'both' && isset($row['hourly_rate_quran']) && $row['hourly_rate_quran'] !== null) {
        $hourlyRate = (float)$row['hourly_rate_quran'];
    } else {
        $hourlyRate = isset($row['hourly_rate']) ? (float)$row['hourly_rate'] : 0.0;
    }
}

// Fetch groups for this teacher
$groups = [];
$grpRes = $mysqli->query("SELECT id, name, level, student_count, time FROM groups WHERE teacher_id = $teacherId");
if ($grpRes) {
    while ($g = $grpRes->fetch_assoc()) {
        $groups[] = [
            'id' => (string)$g['id'],
            'name' => $g['name'] ?? '',
            'level' => $g['level'] ?? '',
            'studentCount' => isset($g['student_count']) ? (int)$g['student_count'] : 0,
            'time' => $g['time'] ?? null,
        ];
    }
}

// Fetch sessions recent window (last 14 days to next 14 days)
$sessions = [];
$sesSql = sprintf(
    "SELECT ts.id, ts.teacher_id, ts.group_id, ts.student_id, ts.session_date, ts.session_time, ts.hours, ts.rate, ts.amount
     FROM teacher_sessions ts
     WHERE ts.teacher_id = %d AND ts.session_date BETWEEN DATE_SUB('%s', INTERVAL 14 DAY) AND DATE_ADD('%s', INTERVAL 14 DAY)",
    $teacherId,
    $mysqli->real_escape_string($today),
    $mysqli->real_escape_string($today)
);
$sesRes = $mysqli->query($sesSql);
if ($sesRes) {
    while ($s = $sesRes->fetch_assoc()) {
        // استخدم group_id مباشرةً إن وجد
        $groupId = isset($s['group_id']) ? (string)$s['group_id'] : null;
        $time = $s['session_time'] ?? null;
        // استنتاج بسيط للحالة: الجلسات قبل اليوم تعتبر مكتملة، اليوم/بعده مجدولة
        $status = 'scheduled';
        if (!empty($s['session_date'])) {
            if ($s['session_date'] < $today) { $status = 'completed'; }
        }
        $sessions[] = [
            'id' => (string)$s['id'],
            'teacherId' => (string)$teacherId,
            'groupId' => $groupId,
            'date' => $s['session_date'],
            'time' => $time,
            'duration' => (int)round(((float)$s['hours']) * 60),
            'status' => $status,
            'reportSubmitted' => false,
            'zoomLink' => null,
        ];
    }
}

// Wallet balance: sum of amounts in last 30 days
$walletBalance = 0.0;
$wbRes = $mysqli->query("SELECT COALESCE(SUM(amount),0) AS amt FROM teacher_sessions WHERE teacher_id = $teacherId AND session_date >= DATE_SUB('$today', INTERVAL 30 DAY)");
if ($wbRes && $w = $wbRes->fetch_assoc()) {
    $walletBalance = (float)$w['amt'];
}

json_response([
    'success' => true,
    'data' => [
        'sessions' => $sessions,
        'groups' => $groups,
        'hourlyRate' => $hourlyRate,
        'walletBalance' => $walletBalance,
        'today' => $today,
    ]
]);
