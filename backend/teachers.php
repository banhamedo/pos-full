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

function map_teacher_row(array $row): array {
    $status = $row['status'] ?? 'active';
    $hourlyRate = $row['hourly_rate'] ?? null;
    $hourlyRateQuran = $row['hourly_rate_quran'] ?? null;
    $hourlyRateEducational = $row['hourly_rate_educational'] ?? null;
    $teacherType = $row['teacher_type'] ?? null;

    // backward compatible display rate
    $displayRate = $hourlyRate !== null ? (float)$hourlyRate : 0.0;
    if (($teacherType ?: 'quran') === 'both') {
        if ($hourlyRateQuran !== null) {
            $displayRate = (float)$hourlyRateQuran;
        }
    }

    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'name' => $row['name'] ?? '',
        'email' => $row['email'] ?? '',
        'phone' => $row['phone'] ?? '',
        'specialization' => '',
        'teacherType' => $teacherType ?: 'quran',
        'hourlyRate' => $displayRate,
        'hourlyRateQuran' => $hourlyRateQuran !== null ? (float)$hourlyRateQuran : null,
        'hourlyRateEducational' => $hourlyRateEducational !== null ? (float)$hourlyRateEducational : null,
        'totalHours' => 0,
        'totalSessions' => 0,
        'walletBalance' => 0,
        'status' => $status,
    ];
}

if ($method === 'GET') {
    $result = $mysqli->query("SELECT * FROM users WHERE role = 'teacher'");
    if (!$result) {
        json_response(['success' => false, 'message' => 'فشل في جلب المعلمين', 'details' => $mysqli->error], 500);
    }

    $teachers = [];
    while ($row = $result->fetch_assoc()) {
        $teachers[] = map_teacher_row($row);
    }

    json_response(['success' => true, 'data' => $teachers]);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'POST' && $action === 'create') {
    $name = trim($input['name'] ?? '');
    $email = trim($input['email'] ?? '');
    $password = trim($input['password'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $teacherType = $input['teacherType'] ?? 'quran';
    $hourlyRate = isset($input['hourlyRate']) ? (float)$input['hourlyRate'] : 0.0;
    $hourlyRateQuran = isset($input['hourlyRateQuran']) ? (float)$input['hourlyRateQuran'] : null;
    $hourlyRateEducational = isset($input['hourlyRateEducational']) ? (float)$input['hourlyRateEducational'] : null;

    if ($name === '' || $email === '' || $password === '' || $phone === '') {
        json_response(['success' => false, 'message' => 'الاسم والبريد وكلمة المرور ورقم الهاتف مطلوبة'], 400);
    }

    $hourlyRateStored = $hourlyRate;
    if ($teacherType === 'both') {
        $hourlyRateStored = $hourlyRateQuran !== null ? (float)$hourlyRateQuran : $hourlyRate;
    }

    $stmt = $mysqli->prepare("INSERT INTO users (name, email, password, role, status, phone, teacher_type, hourly_rate, hourly_rate_quran, hourly_rate_educational) VALUES (?, ?, ?, 'teacher', 'active', ?, ?, ?, ?, ?)");
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('sssssddd', $name, $email, $password, $phone, $teacherType, $hourlyRateStored, $hourlyRateQuran, $hourlyRateEducational);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        if (strpos($error, 'Duplicate') !== false) {
            json_response(['success' => false, 'message' => 'البريد الإلكتروني مستخدم بالفعل'], 400);
        }
        json_response(['success' => false, 'message' => 'فشل في حفظ المعلم', 'details' => $error], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query("SELECT * FROM users WHERE id = " . (int)$id . " LIMIT 1");
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إضافة المعلم بنجاح',
        'data' => $row ? map_teacher_row($row) : null,
    ], 201);
}

if ($method === 'POST' && $action === 'update') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $name = trim($input['name'] ?? '');
    $email = trim($input['email'] ?? '');
    $phone = trim($input['phone'] ?? '');
    $teacherType = $input['teacherType'] ?? 'quran';
    $hourlyRate = isset($input['hourlyRate']) ? (float)$input['hourlyRate'] : 0.0;
    $hourlyRateQuran = isset($input['hourlyRateQuran']) ? (float)$input['hourlyRateQuran'] : null;
    $hourlyRateEducational = isset($input['hourlyRateEducational']) ? (float)$input['hourlyRateEducational'] : null;
    $statusInput = $input['status'] ?? 'active';
    $status = ($statusInput === 'inactive') ? 'inactive' : 'active';

    $hourlyRateStored = $hourlyRate;
    if ($teacherType === 'both') {
        $hourlyRateStored = $hourlyRateQuran !== null ? (float)$hourlyRateQuran : $hourlyRate;
    }

    $stmt = $mysqli->prepare("UPDATE users SET name = ?, email = ?, phone = ?, teacher_type = ?, hourly_rate = ?, hourly_rate_quran = ?, hourly_rate_educational = ?, status = ? WHERE id = ? AND role = 'teacher'");
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('ssssdddsi', $name, $email, $phone, $teacherType, $hourlyRateStored, $hourlyRateQuran, $hourlyRateEducational, $status, $id);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        if (strpos($error, 'Duplicate') !== false) {
            json_response(['success' => false, 'message' => 'البريد الإلكتروني مستخدم بالفعل'], 400);
        }
        json_response(['success' => false, 'message' => 'فشل في تحديث المعلم', 'details' => $error], 500);
    }

    $stmt->close();

    $result = $mysqli->query("SELECT * FROM users WHERE id = " . (int)$id . " LIMIT 1");
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم تحديث المعلم بنجاح',
        'data' => $row ? map_teacher_row($row) : null,
    ]);
}

if ($method === 'POST' && $action === 'delete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare("DELETE FROM users WHERE id = ? AND role = 'teacher'");
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $affected = $stmt->affected_rows;
    $stmt->close();

    if ($affected === 0) {
        json_response(['success' => false, 'message' => 'لم يتم العثور على المعلم'], 404);
    }

    json_response(['success' => true, 'message' => 'تم حذف المعلم بنجاح']);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
