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

function map_student_row(array $row): array {
    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'name' => $row['name'] ?? '',
        'phone' => $row['phone'] ?? '',
        'parentPhone' => $row['parent_phone'] ?? null,
        'whatsapp' => $row['whatsapp'] ?? null,
        'systemType' => $row['system_type'] ?? 'quran',
        'teacherId' => $row['teacher_id'] ?? '',
        'scheduleTime' => $row['schedule_time'] ?? null,
        'packageId' => $row['package_id'] ?? '',
        'remainingSessions' => isset($row['remaining_sessions']) ? (int)$row['remaining_sessions'] : 0,
        'status' => $row['status'] ?? 'active',
    ];
}

if ($method === 'GET') {
    $result = $mysqli->query('SELECT * FROM students');
    if (!$result) {
        json_response(['success' => false, 'message' => 'فشل في جلب الطلاب'], 500);
    }

    $students = [];
    while ($row = $result->fetch_assoc()) {
        $students[] = map_student_row($row);
    }

    json_response(['success' => true, 'data' => $students]);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'POST' && $action === 'create') {
    $name = trim($input['name'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $parentPhone = trim($input['parentPhone'] ?? '');
    $whatsapp = trim($input['whatsapp'] ?? '');
    $systemType = $input['systemType'] === 'educational' ? 'educational' : 'quran';
    $teacherId = trim($input['teacherId'] ?? '');
    $scheduleTime = trim($input['scheduleTime'] ?? '');
    $packageId = trim($input['packageId'] ?? '');
    $remainingSessions = isset($input['remainingSessions']) ? (int)$input['remainingSessions'] : 0;

    if ($phone === '' && $whatsapp !== '') {
        $phone = $whatsapp;
    }

    if ($name === '' || $phone === '' || $systemType === '' || $teacherId === '' || $packageId === '') {
        json_response(['success' => false, 'message' => 'البيانات الأساسية مطلوبة'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO students (name, phone, parent_phone, whatsapp, system_type, teacher_id, schedule_time, package_id, remaining_sessions, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, \'active\')');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام'], 500);
    }

    $stmt->bind_param('sssssssii', $name, $phone, $parentPhone, $whatsapp, $systemType, $teacherId, $scheduleTime, $packageId, $remainingSessions);

    if (!$stmt->execute()) {
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في حفظ الطالب'], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM students WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إضافة الطالب بنجاح',
        'data' => $row ? map_student_row($row) : null,
    ], 201);
}

if ($method === 'POST' && $action === 'update') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $name = trim($input['name'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $parentPhone = trim($input['parentPhone'] ?? '');
    $whatsapp = trim($input['whatsapp'] ?? '');
    $systemType = $input['systemType'] === 'educational' ? 'educational' : 'quran';
    $teacherId = trim($input['teacherId'] ?? '');
    $scheduleTime = trim($input['scheduleTime'] ?? '');
    $packageId = trim($input['packageId'] ?? '');
    $remainingSessions = isset($input['remainingSessions']) ? (int)$input['remainingSessions'] : 0;
    $status = in_array($input['status'] ?? 'active', ['active', 'frozen', 'archived'], true)
        ? $input['status']
        : 'active';

    if ($phone === '' && $whatsapp !== '') {
        $phone = $whatsapp;
    }

    $stmt = $mysqli->prepare('UPDATE students SET name = ?, phone = ?, parent_phone = ?, whatsapp = ?, system_type = ?, teacher_id = ?, schedule_time = ?, package_id = ?, remaining_sessions = ?, status = ? WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام'], 500);
    }

    $stmt->bind_param('sssssssissi', $name, $phone, $parentPhone, $whatsapp, $systemType, $teacherId, $scheduleTime, $packageId, $remainingSessions, $status, $id);

    if (!$stmt->execute()) {
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في تحديث الطالب'], 500);
    }

    $stmt->close();

    $result = $mysqli->query('SELECT * FROM students WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم تحديث الطالب بنجاح',
        'data' => $row ? map_student_row($row) : null,
    ]);
}

// Delete student
if ($method === 'POST' && $action === 'delete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare('DELETE FROM students WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام'], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $affected = $stmt->affected_rows;
    $stmt->close();

    if ($affected === 0) {
        json_response(['success' => false, 'message' => 'الطالب غير موجود'], 404);
    }

    json_response(['success' => true, 'message' => 'تم حذف الطالب بنجاح']);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
