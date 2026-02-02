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

function map_course_row(array $row): array {
    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'name' => $row['name'] ?? '',
        'description' => $row['description'] ?? '',
        'type' => $row['type'] ?? 'educational',
        'totalLessons' => isset($row['total_lessons']) ? (int)$row['total_lessons'] : 0,
        'durationWeeks' => isset($row['duration_weeks']) ? (int)$row['duration_weeks'] : null,
        'level' => $row['level'] ?? '',
        'prerequisites' => $row['prerequisites'] ?? '',
        'objectives' => $row['objectives'] ?? '',
        'status' => $row['status'] ?? 'active',
        'createdAt' => $row['created_at'] ?? '',
        'updatedAt' => $row['updated_at'] ?? '',
    ];
}

function map_lesson_row(array $row): array {
    return [
        'id' => isset($row['id']) ? (string)$row['id'] : '',
        'courseId' => isset($row['course_id']) ? (string)$row['course_id'] : '',
        'lessonNumber' => isset($row['lesson_number']) ? (int)$row['lesson_number'] : 0,
        'title' => $row['title'] ?? '',
        'description' => $row['description'] ?? '',
        'content' => $row['content'] ?? '',
        'objectives' => $row['objectives'] ?? '',
        'durationMinutes' => isset($row['duration_minutes']) ? (int)$row['duration_minutes'] : 60,
        'resources' => $row['resources'] ?? '',
        'homework' => $row['homework'] ?? '',
        'createdAt' => $row['created_at'] ?? '',
    ];
}

// GET: جلب جميع الكورسات أو كورس محدد
if ($method === 'GET') {
    $courseId = isset($_GET['id']) ? (int)$_GET['id'] : 0;
    
    if ($courseId > 0) {
        // جلب كورس محدد مع دروسه
        $result = $mysqli->query("SELECT * FROM `courses` WHERE id = $courseId LIMIT 1");
        if (!$result) {
            json_response(['success' => false, 'message' => 'فشل في جلب الكورس', 'details' => $mysqli->error], 500);
        }
        
        $course = $result->fetch_assoc();
        if (!$course) {
            json_response(['success' => false, 'message' => 'الكورس غير موجود'], 404);
        }
        
        // جلب دروس الكورس
        $lessonsResult = $mysqli->query("SELECT * FROM `course_lessons` WHERE course_id = $courseId ORDER BY lesson_number ASC");
        $lessons = [];
        if ($lessonsResult) {
            while ($lesson = $lessonsResult->fetch_assoc()) {
                $lessons[] = map_lesson_row($lesson);
            }
        }
        
        $courseData = map_course_row($course);
        $courseData['lessons'] = $lessons;
        
        json_response(['success' => true, 'data' => $courseData]);
    } else {
        // جلب جميع الكورسات
        $result = $mysqli->query("SELECT * FROM `courses` ORDER BY created_at DESC");
        if (!$result) {
            json_response(['success' => false, 'message' => 'فشل في جلب الكورسات', 'details' => $mysqli->error], 500);
        }

        $courses = [];
        while ($row = $result->fetch_assoc()) {
            $courses[] = map_course_row($row);
        }

        json_response(['success' => true, 'data' => $courses]);
    }
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

// POST: إنشاء كورس جديد
if ($method === 'POST' && $action === 'create') {
    $name = trim($input['name'] ?? '');
    $description = trim($input['description'] ?? '');
    $type = trim($input['type'] ?? 'educational');
    $totalLessons = isset($input['totalLessons']) ? (int)$input['totalLessons'] : 0;
    $durationWeeks = isset($input['durationWeeks']) ? (int)$input['durationWeeks'] : null;
    $level = trim($input['level'] ?? '');
    $prerequisites = trim($input['prerequisites'] ?? '');
    $objectives = trim($input['objectives'] ?? '');
    $status = trim($input['status'] ?? 'active');

    if ($name === '' || $totalLessons <= 0) {
        json_response(['success' => false, 'message' => 'اسم الكورس وعدد الحصص مطلوبان'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO `courses` (name, description, type, total_lessons, duration_weeks, level, prerequisites, objectives, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('ssssissss', $name, $description, $type, $totalLessons, $durationWeeks, $level, $prerequisites, $objectives, $status);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في إنشاء الكورس', 'details' => $error], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `courses` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إنشاء الكورس بنجاح',
        'data' => $row ? map_course_row($row) : null,
    ], 201);
}

// POST: تحديث كورس
if ($method === 'POST' && $action === 'update') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $name = trim($input['name'] ?? '');
    $description = trim($input['description'] ?? '');
    $type = trim($input['type'] ?? 'educational');
    $totalLessons = isset($input['totalLessons']) ? (int)$input['totalLessons'] : 0;
    $durationWeeks = isset($input['durationWeeks']) ? (int)$input['durationWeeks'] : null;
    $level = trim($input['level'] ?? '');
    $prerequisites = trim($input['prerequisites'] ?? '');
    $objectives = trim($input['objectives'] ?? '');
    $status = trim($input['status'] ?? 'active');

    if ($name === '' || $totalLessons <= 0) {
        json_response(['success' => false, 'message' => 'اسم الكورس وعدد الحصص مطلوبان'], 400);
    }

    $stmt = $mysqli->prepare('UPDATE `courses` SET name = ?, description = ?, type = ?, total_lessons = ?, duration_weeks = ?, level = ?, prerequisites = ?, objectives = ?, status = ? WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('ssssissssi', $name, $description, $type, $totalLessons, $durationWeeks, $level, $prerequisites, $objectives, $status, $id);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في تحديث الكورس', 'details' => $error], 500);
    }

    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `courses` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم تحديث الكورس بنجاح',
        'data' => $row ? map_course_row($row) : null,
    ]);
}

// POST: حذف كورس
if ($method === 'POST' && $action === 'delete') {
    $id = isset($input['id']) ? (int)$input['id'] : 0;
    if ($id <= 0) {
        json_response(['success' => false, 'message' => 'معرف غير صالح'], 400);
    }

    $stmt = $mysqli->prepare('DELETE FROM `courses` WHERE id = ?');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('i', $id);
    $stmt->execute();
    $affected = $stmt->affected_rows;
    $stmt->close();

    if ($affected === 0) {
        json_response(['success' => false, 'message' => 'لم يتم العثور على الكورس'], 404);
    }

    json_response(['success' => true, 'message' => 'تم حذف الكورس بنجاح']);
}

// POST: إضافة درس لكورس
if ($method === 'POST' && $action === 'add-lesson') {
    $courseId = isset($input['courseId']) ? (int)$input['courseId'] : 0;
    $lessonNumber = isset($input['lessonNumber']) ? (int)$input['lessonNumber'] : 0;
    $title = trim($input['title'] ?? '');
    $description = trim($input['description'] ?? '');
    $content = trim($input['content'] ?? '');
    $objectives = trim($input['objectives'] ?? '');
    $durationMinutes = isset($input['durationMinutes']) ? (int)$input['durationMinutes'] : 60;
    $resources = trim($input['resources'] ?? '');
    $homework = trim($input['homework'] ?? '');

    if ($courseId <= 0 || $lessonNumber <= 0 || $title === '') {
        json_response(['success' => false, 'message' => 'معرف الكورس ورقم الدرس والعنوان مطلوبة'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO `course_lessons` (course_id, lesson_number, title, description, content, objectives, duration_minutes, resources, homework) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('iissssiss', $courseId, $lessonNumber, $title, $description, $content, $objectives, $durationMinutes, $resources, $homework);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في إضافة الدرس', 'details' => $error], 500);
    }

    $id = $stmt->insert_id;
    $stmt->close();

    $result = $mysqli->query('SELECT * FROM `course_lessons` WHERE id = ' . (int)$id . ' LIMIT 1');
    $row = $result ? $result->fetch_assoc() : null;

    json_response([
        'success' => true,
        'message' => 'تم إضافة الدرس بنجاح',
        'data' => $row ? map_lesson_row($row) : null,
    ], 201);
}

// POST: تحديث تقدم المجموعة في الكورس
if ($method === 'POST' && $action === 'update-progress') {
    $groupId = isset($input['groupId']) ? (int)$input['groupId'] : 0;
    $lessonId = isset($input['lessonId']) ? (int)$input['lessonId'] : 0;
    $teacherId = isset($input['teacherId']) ? (int)$input['teacherId'] : 0;
    $attendanceCount = isset($input['attendanceCount']) ? (int)$input['attendanceCount'] : 0;
    $notes = trim($input['notes'] ?? '');
    $homeworkAssigned = isset($input['homeworkAssigned']) ? (bool)$input['homeworkAssigned'] : false;
    $nextLessonDate = trim($input['nextLessonDate'] ?? '');

    if ($groupId <= 0 || $lessonId <= 0 || $teacherId <= 0) {
        json_response(['success' => false, 'message' => 'معرف المجموعة والدرس والمعلم مطلوبة'], 400);
    }

    $homeworkInt = $homeworkAssigned ? 1 : 0;
    $nextLessonDateValue = $nextLessonDate !== '' ? $nextLessonDate : null;

    $stmt = $mysqli->prepare('INSERT INTO `group_progress` (group_id, lesson_id, teacher_id, attendance_count, notes, homework_assigned, next_lesson_date) VALUES (?, ?, ?, ?, ?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }

    $stmt->bind_param('iiiisis', $groupId, $lessonId, $teacherId, $attendanceCount, $notes, $homeworkInt, $nextLessonDateValue);

    if (!$stmt->execute()) {
        $error = $stmt->error;
        $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في تسجيل التقدم', 'details' => $error], 500);
    }

    $stmt->close();

    // تحديث الدرس الحالي للمجموعة
    $mysqli->query("UPDATE `groups` SET current_lesson = current_lesson + 1 WHERE id = $groupId");

    json_response([
        'success' => true,
        'message' => 'تم تسجيل التقدم بنجاح',
    ], 201);
}

// GET: جلب تقدم مجموعة في كورس
if ($method === 'GET' && $action === 'group-progress') {
    $groupId = isset($_GET['groupId']) ? (int)$_GET['groupId'] : 0;
    
    if ($groupId <= 0) {
        json_response(['success' => false, 'message' => 'معرف المجموعة مطلوب'], 400);
    }

    $query = "
        SELECT gp.*, cl.lesson_number, cl.title as lesson_title, u.name as teacher_name
        FROM `group_progress` gp
        JOIN `course_lessons` cl ON gp.lesson_id = cl.id
        JOIN `users` u ON gp.teacher_id = u.id
        WHERE gp.group_id = $groupId
        ORDER BY gp.completed_at DESC
    ";
    
    $result = $mysqli->query($query);
    if (!$result) {
        json_response(['success' => false, 'message' => 'فشل في جلب التقدم', 'details' => $mysqli->error], 500);
    }

    $progress = [];
    while ($row = $result->fetch_assoc()) {
        $progress[] = [
            'id' => (string)$row['id'],
            'groupId' => (string)$row['group_id'],
            'lessonId' => (string)$row['lesson_id'],
            'lessonNumber' => (int)$row['lesson_number'],
            'lessonTitle' => $row['lesson_title'],
            'completedAt' => $row['completed_at'],
            'teacherId' => (string)$row['teacher_id'],
            'teacherName' => $row['teacher_name'],
            'attendanceCount' => (int)$row['attendance_count'],
            'notes' => $row['notes'] ?? '',
            'homeworkAssigned' => (bool)$row['homework_assigned'],
            'nextLessonDate' => $row['next_lesson_date'] ?? '',
        ];
    }

    json_response(['success' => true, 'data' => $progress]);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);