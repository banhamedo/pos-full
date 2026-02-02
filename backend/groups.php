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

function map_group_row(array $row): array {
    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'name' => $row['name'] ?? '',
        'level' => $row['level'] ?? '',
        'courseId' => isset($row['course_id']) ? (string)$row['course_id'] : null,
        'currentLesson' => isset($row['current_lesson']) ? (int)$row['current_lesson'] : 1,
        'teacherId' => isset($row['teacher_id']) ? (string)$row['teacher_id'] : '',
        'schedule' => $row['schedule'] ?? '',
        'studentCount' => isset($row['student_count']) ? (int)$row['student_count'] : 0,
        'maxStudents' => isset($row['max_students']) ? (int)$row['max_students'] : 15,
    ];
}

// Ensure required columns exist on `groups` table (idempotent guards)
// Helper to check column existence
$__has_col = function(string $col) use ($mysqli): bool {
    $res = $mysqli->query("SHOW COLUMNS FROM `groups` LIKE '" . $mysqli->real_escape_string($col) . "'");
    return $res && $res->num_rows > 0;
};

// Add columns if missing
if (!$__has_col('course_id')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `course_id` INT UNSIGNED NULL AFTER `level`");
}
if (!$__has_col('current_lesson')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `current_lesson` INT UNSIGNED NOT NULL DEFAULT 1 AFTER `course_id`");
}
if (!$__has_col('days_json')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `days_json` JSON NULL AFTER `teacher_id`");
}
if (!$__has_col('time')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `time` VARCHAR(20) NULL AFTER `days_json`");
}
if (!$__has_col('schedule')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `schedule` VARCHAR(255) NULL AFTER `time`");
}
if (!$__has_col('student_count')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `student_count` INT UNSIGNED NOT NULL DEFAULT 0 AFTER `schedule`");
}
if (!$__has_col('max_students')) {
    $mysqli->query("ALTER TABLE `groups` ADD COLUMN `max_students` INT UNSIGNED NOT NULL DEFAULT 15 AFTER `student_count`");
}

if ($method === 'GET') {
    $result = $mysqli->query("SELECT * FROM `groups` ORDER BY id DESC");
    if (!$result) {
        json_response(['success' => false, 'message' => 'فشل في جلب المجموعات', 'details' => $mysqli->error], 500);
    }

    $groups = [];
    while ($row = $result->fetch_assoc()) {
        $groups[] = map_group_row($row);
    }

    json_response(['success' => true, 'data' => $groups]);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'POST' && $action === 'create') {
    $name = trim($input['name'] ?? '');
    $level = trim($input['level'] ?? '');
    $courseId = isset($input['courseId']) && $input['courseId'] !== '' ? (int)$input['courseId'] : null;
    $teacherId = isset($input['teacherId']) ? (int)$input['teacherId'] : 0;
    $days = isset($input['days']) && is_array($input['days']) ? $input['days'] : [];
    $time = trim($input['time'] ?? '');
    $maxStudents = isset($input['maxStudents']) ? (int)$input['maxStudents'] : 15;

    if ($name === '' || $level === '' || $teacherId <= 0 || empty($days) || $time === '') {
        json_response(['success' => false, 'message' => 'الاسم والمستوى والمعلم والأيام والساعة مطلوبة'], 400);
    }

    $daysText = implode(' و', array_map('trim', $days));
    $schedule = $daysText . ' ' . $time;

    $stmt = $mysqli->prepare('INSERT INTO `groups` (name, level, course_id, teacher_id, days_json, time, schedule, student_count, max_students, current_lesson) VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 1)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $daysJson = json_encode($days, JSON_UNESCAPED_UNICODE);
    $stmt->bind_param('ssiisssi', $name, $level, $courseId, $teacherId, $daysJson, $time, $schedule, $maxStudents);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في إنشاء المجموعة', 'details' => $error], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `groups` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إنشاء المجموعة بنجاح',
        'data' => $row ? map_group_row($row) : null,
    ], 201);
}

if ($method === 'POST' && $action === 'update') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $name = trim($input['name'] ?? '');
    $level = trim($input['level'] ?? '');
    $courseId = isset($input['courseId']) && $input['courseId'] !== '' ? (int)$input['courseId'] : null;
    $currentLesson = isset($input['currentLesson']) ? (int)$input['currentLesson'] : null;
    $teacherId = isset($input['teacherId']) ? (int)$input['teacherId'] : 0;
    $days = isset($input['days']) && is_array($input['days']) ? $input['days'] : [];
    $time = trim($input['time'] ?? '');
    $maxStudents = isset($input['maxStudents']) ? (int)$input['maxStudents'] : 15;
    $studentCount = isset($input['studentCount']) ? (int)$input['studentCount'] : null; // اختياري

    if ($name === '' || $level === '' || $teacherId <= 0 || empty($days) || $time === '') {
        json_response(['success' => false, 'message' => 'الاسم والمستوى والمعلم والأيام والساعة مطلوبة'], 400);
    }

    $daysText = implode(' و', array_map('trim', $days));
    $schedule = $daysText . ' ' . $time;
    $daysJson = json_encode($days, JSON_UNESCAPED_UNICODE);

    if ($studentCount === null && $currentLesson === null) {
        $stmt = $mysqli->prepare('UPDATE `groups` SET name = ?, level = ?, course_id = ?, teacher_id = ?, days_json = ?, time = ?, schedule = ?, max_students = ? WHERE id = ?');
        if (!$stmt) {
            json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
        }
        $stmt->bind_param('ssiiissii', $name, $level, $courseId, $teacherId, $daysJson, $time, $schedule, $maxStudents, $id);
    } elseif ($currentLesson !== null && $studentCount === null) {
        $stmt = $mysqli->prepare('UPDATE `groups` SET name = ?, level = ?, course_id = ?, current_lesson = ?, teacher_id = ?, days_json = ?, time = ?, schedule = ?, max_students = ? WHERE id = ?');
        if (!$stmt) {
            json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
        }
        $stmt->bind_param('ssiiisssii', $name, $level, $courseId, $currentLesson, $teacherId, $daysJson, $time, $schedule, $maxStudents, $id);
    } elseif ($currentLesson === null && $studentCount !== null) {
        $stmt = $mysqli->prepare('UPDATE `groups` SET name = ?, level = ?, course_id = ?, teacher_id = ?, days_json = ?, time = ?, schedule = ?, max_students = ?, student_count = ? WHERE id = ?');
        if (!$stmt) {
            json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
        }
        $stmt->bind_param('ssiiisssiii', $name, $level, $courseId, $teacherId, $daysJson, $time, $schedule, $maxStudents, $studentCount, $id);
    } else {
        $stmt = $mysqli->prepare('UPDATE `groups` SET name = ?, level = ?, course_id = ?, current_lesson = ?, teacher_id = ?, days_json = ?, time = ?, schedule = ?, max_students = ?, student_count = ? WHERE id = ?');
        if (!$stmt) {
            json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
        }
        $stmt->bind_param('ssiiisssiiii', $name, $level, $courseId, $currentLesson, $teacherId, $daysJson, $time, $schedule, $maxStudents, $studentCount, $id);
    }

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في تحديث المجموعة', 'details' => $error], 500);
    }

    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `groups` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم تحديث المجموعة بنجاح',
        'data' => $row ? map_group_row($row) : null,
    ]);
}

if ($method === 'POST' && $action === 'delete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare('DELETE FROM `groups` WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $affected = $stmt->affected_rows;
    $stmt->close();

    if ($affected === 0) {
        json_response(['success' => false, 'message' => 'لم يتم العثور على المجموعة'], 404);
    }

    json_response(['success' => true, 'message' => 'تم حذف المجموعة بنجاح']);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
