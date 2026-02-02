<?php

require_once __DIR__ . '/db.php';

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? null;

function map_slot_row(array $row): array {
    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'teacherId' => isset($row['teacher_id']) ? (string)$row['teacher_id'] : '',
        'dayOfWeek' => $row['day_of_week'] ?? '',
        'startTime' => $row['start_time'] ?? '',
        'endTime' => $row['end_time'] ?? '',
        'isAvailable' => isset($row['is_available']) ? (bool)$row['is_available'] : true,
        'notes' => $row['notes'] ?? '',
        'createdAt' => $row['created_at'] ?? '',
        'updatedAt' => $row['updated_at'] ?? '',
    ];
}

// Ensure required table exists (safe to run multiple times)
if (!$mysqli->query(
    "CREATE TABLE IF NOT EXISTS `teacher_available_slots` (
      `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
      `teacher_id` INT UNSIGNED NOT NULL,
      `day_of_week` ENUM('السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة') NOT NULL,
      `start_time` TIME NOT NULL,
      `end_time` TIME NOT NULL,
      `is_available` BOOLEAN NOT NULL DEFAULT TRUE,
      `notes` VARCHAR(255) DEFAULT NULL,
      `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (`id`),
      KEY `idx_teacher_slots` (`teacher_id`, `day_of_week`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;"
)) {
    json_response(['success' => false, 'message' => 'DB init failed (teacher_available_slots)', 'details' => $mysqli->error], 500);
}

// GET: جلب المواعيد المتاحة لمعلم
if ($method === 'GET') {
    $teacherId = isset($_GET['teacherId']) ? (int)$_GET['teacherId'] : 0;
    
    if ($teacherId <= 0) {
        json_response(['success' => false, 'message' => 'معرف المعلم مطلوب'], 400);
    }
    
    $result = $mysqli->query("SELECT * FROM `teacher_available_slots` WHERE teacher_id = $teacherId AND is_available = 1 ORDER BY FIELD(day_of_week, 'السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'), start_time ASC");
    
    if (!$result) {
        json_response(['success' => false, 'message' => 'فشل في جلب المواعيد', 'details' => $mysqli->error], 500);
    }

    $slots = [];
    while ($row = $result->fetch_assoc()) {
        $slots[] = map_slot_row($row);
    }

    json_response(['success' => true, 'data' => $slots]);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

// POST: إضافة موعد متاح
if ($method === 'POST' && $action === 'create') {
    $teacherId = isset($input['teacherId']) ? (int)$input['teacherId'] : 0;
    $dayOfWeek = trim($input['dayOfWeek'] ?? '');
    $startTime = trim($input['startTime'] ?? '');
    $endTime = trim($input['endTime'] ?? '');
    $notes = trim($input['notes'] ?? '');

    if ($teacherId <= 0 || $dayOfWeek === '' || $startTime === '' || $endTime === '') {
        json_response(['success' => false, 'message' => 'جميع الحقول مطلوبة'], 400);
    }

    // التحقق من عدم وجود تداخل في المواعيد
    $checkQuery = "SELECT COUNT(*) as count FROM `teacher_available_slots` 
                   WHERE teacher_id = $teacherId 
                   AND day_of_week = '$dayOfWeek' 
                   AND is_available = 1
                   AND (
                       (start_time <= '$startTime' AND end_time > '$startTime')
                       OR (start_time < '$endTime' AND end_time >= '$endTime')
                       OR (start_time >= '$startTime' AND end_time <= '$endTime')
                   )";
    
    $checkResult = $mysqli->query($checkQuery);
    $checkRow = $checkResult->fetch_assoc();
    
    if ($checkRow['count'] > 0) {
        json_response(['success' => false, 'message' => 'يوجد تداخل مع موعد آخر في نفس اليوم'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO `teacher_available_slots` (teacher_id, day_of_week, start_time, end_time, notes) VALUES (?, ?, ?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('issss', $teacherId, $dayOfWeek, $startTime, $endTime, $notes);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في إضافة الموعد', 'details' => $error], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `teacher_available_slots` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إضافة الموعد بنجاح',
        'data' => $row ? map_slot_row($row) : null,
    ], 201);
}

// DELETE: حذف موعد
if ($method === 'POST' && $action === 'delete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare('DELETE FROM `teacher_available_slots` WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $affected = $stmt->affected_rows;
    $stmt->close();

    if ($affected === 0) {
        json_response(['success' => false, 'message' => 'لم يتم العثور على الموعد'], 404);
    }

    json_response(['success' => true, 'message' => 'تم حذف الموعد بنجاح']);
}

// POST: تبديل حالة الموعد (متاح/غير متاح)
if ($method === 'POST' && $action === 'toggle') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare('UPDATE `teacher_available_slots` SET is_available = NOT is_available WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `teacher_available_slots` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم تحديث حالة الموعد بنجاح',
        'data' => $row ? map_slot_row($row) : null,
    ]);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
