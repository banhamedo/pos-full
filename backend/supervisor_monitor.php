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

$today = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');

// Teachers
$teachers = [];
$tRes = $mysqli->query("SELECT id, name, email, phone, status, hourly_rate FROM users WHERE role='teacher' ORDER BY name ASC");
if ($tRes) {
    while ($t = $tRes->fetch_assoc()) {
        $teachers[] = [
            'id' => (string)$t['id'],
            'name' => $t['name'] ?? '',
            'email' => $t['email'] ?? '',
            'phone' => $t['phone'] ?? '',
            'specialization' => '',
            'status' => $t['status'] ?? 'active',
            'totalHours' => 0,
        ];
    }
}

// Groups
$groups = [];
$gRes = $mysqli->query("SELECT id, name, level, teacher_id, student_count, time FROM groups ORDER BY id ASC");
if ($gRes) {
    while ($g = $gRes->fetch_assoc()) {
        $groups[] = [
            'id' => (string)$g['id'],
            'name' => $g['name'] ?? '',
            'level' => $g['level'] ?? '',
            'teacherId' => isset($g['teacher_id']) ? (string)$g['teacher_id'] : null,
            'studentCount' => isset($g['student_count']) ? (int)$g['student_count'] : 0,
            'time' => $g['time'] ?? null,
        ];
    }
}

// Students
$students = [];
$sRes = $mysqli->query("SELECT id, name, phone, parent_phone, teacher_id, status, remaining_sessions FROM students ORDER BY id ASC");
if ($sRes) {
    while ($s = $sRes->fetch_assoc()) {
        $students[] = [
            'id' => (string)$s['id'],
            'name' => $s['name'] ?? '',
            'phone' => $s['phone'] ?? '',
            'parentPhone' => $s['parent_phone'] ?? '',
            'teacherId' => isset($s['teacher_id']) ? (string)$s['teacher_id'] : null,
            'status' => $s['status'] ?? 'active',
            'remainingSessions' => isset($s['remaining_sessions']) ? (int)$s['remaining_sessions'] : 0,
        ];
    }
}

// Sessions window
$sessions = [];
$sesSql = sprintf(
    "SELECT id, teacher_id, group_id, session_date, session_time, hours, note
     FROM teacher_sessions
     WHERE session_date BETWEEN DATE_SUB('%s', INTERVAL 7 DAY) AND DATE_ADD('%s', INTERVAL 7 DAY)",
    $mysqli->real_escape_string($today),
    $mysqli->real_escape_string($today)
);
$sesRes = $mysqli->query($sesSql);
if ($sesRes) {
    while ($r = $sesRes->fetch_assoc()) {
        $status = 'scheduled';
        if (!empty($r['session_date']) && $r['session_date'] < $today) { $status = 'completed'; }
        $reportSubmitted = false;
        if (isset($r['note']) && trim((string)$r['note']) !== '') { $reportSubmitted = true; }
        $sessions[] = [
            'id' => (string)$r['id'],
            'teacherId' => isset($r['teacher_id']) ? (string)$r['teacher_id'] : null,
            'groupId' => isset($r['group_id']) ? (string)$r['group_id'] : null,
            'date' => $r['session_date'],
            'time' => $r['session_time'] ?? null,
            'duration' => (int)round(((float)($r['hours'] ?? 0)) * 60),
            'status' => $status,
            'reportSubmitted' => $reportSubmitted,
            'zoomLink' => null,
        ];
    }
}

json_response([
    'success' => true,
    'data' => [
        'today' => $today,
        'teachers' => $teachers,
        'groups' => $groups,
        'students' => $students,
        'sessions' => $sessions,
    ]
]);
