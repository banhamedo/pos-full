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

// Ensure table exists (lightweight bootstrap)
$createSql = "CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `action` VARCHAR(200) NOT NULL,
  `entity` VARCHAR(200) NOT NULL,
  `user` VARCHAR(150) NOT NULL,
  `role` ENUM('admin','supervisor','teacher','student') NOT NULL,
  `type` ENUM('create','update','delete','finance','other') NOT NULL DEFAULT 'other',
  `timestamp` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_timestamp` (`timestamp`),
  KEY `idx_type` (`type`),
  KEY `idx_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
$mysqli->query($createSql);

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) { $input = $_POST; }

    $action = trim($input['action'] ?? '');
    $entity = trim($input['entity'] ?? '');
    $user   = trim($input['user'] ?? '');
    $role   = trim($input['role'] ?? '');
    $type   = trim($input['type'] ?? 'other');
    $ts     = trim($input['timestamp'] ?? '');

    if ($action === '' || $entity === '' || $user === '' || $role === '') {
        json_response(['success' => false, 'message' => 'Missing required fields'], 400);
    }

    $stmt = $mysqli->prepare("INSERT INTO audit_logs (`action`,`entity`,`user`,`role`,`type`,`timestamp`) VALUES (?,?,?,?,?,IF(?='', NOW(), ?))");
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'Failed to prepare statement', 'details' => $mysqli->error], 500);
    }
    $stmt->bind_param('sssssss', $action, $entity, $user, $role, $type, $ts, $ts);
    if (!$stmt->execute()) {
        json_response(['success' => false, 'message' => 'Failed to insert log', 'details' => $stmt->error], 500);
    }
    json_response(['success' => true, 'data' => ['id' => $stmt->insert_id]]);
}

if ($method === 'GET') {
    $q = trim($_GET['q'] ?? '');
    $limit = (int)($_GET['limit'] ?? 200);
    if ($limit < 1 || $limit > 1000) { $limit = 200; }

    if ($q !== '') {
        $like = '%' . $mysqli->real_escape_string($q) . '%';
        $sql = "SELECT id, `action`, `entity`, `user`, `role`, `type`, `timestamp`
                FROM audit_logs
                WHERE `action` LIKE '$like' OR `entity` LIKE '$like' OR `user` LIKE '$like'
                ORDER BY `timestamp` DESC, `id` DESC
                LIMIT $limit";
    } else {
        $sql = "SELECT id, `action`, `entity`, `user`, `role`, `type`, `timestamp`
                FROM audit_logs
                ORDER BY `timestamp` DESC, `id` DESC
                LIMIT $limit";
    }

    $res = $mysqli->query($sql);
    if (!$res) {
        json_response(['success' => false, 'message' => 'Failed to fetch audit logs', 'details' => $mysqli->error], 500);
    }

    $rows = [];
    while ($r = $res->fetch_assoc()) {
        $rows[] = [
            'id' => (string)$r['id'],
            'action' => $r['action'],
            'entity' => $r['entity'],
            'user' => $r['user'],
            'role' => $r['role'],
            'type' => $r['type'],
            'timestamp' => $r['timestamp'],
        ];
    }

    json_response(['success' => true, 'data' => $rows]);
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed']);
