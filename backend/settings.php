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

// Ensure settings table exists
$createSql = "CREATE TABLE IF NOT EXISTS `app_settings` (
  `id` INT UNSIGNED NOT NULL PRIMARY KEY,
  `settings_json` JSON NOT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;";
$mysqli->query($createSql);

$defaultSettings = [
  'institutionName' => '',
  'institutionEmail' => '',
  'institutionPhone' => '',
  'institutionAddress' => '',
  'currency' => 'EGP',
  'timezone' => 'Africa/Cairo',
  'emailNotifications' => false,
  'smsNotifications' => false,
  'pushNotifications' => false,
  'notifyOnNewStudent' => false,
  'notifyOnPayment' => false,
  'notifyOnAbsence' => false,
  'maintenanceMode' => false,
  'allowRegistration' => true,
  'requireEmailVerification' => false,
  'sessionTimeout' => 30,
  'maxLoginAttempts' => 5,
  'autoBackup' => false,
  'backupFrequency' => 'daily',
  'backupTime' => '02:00',
];

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $res = $mysqli->query("SELECT settings_json FROM app_settings WHERE id = 1");
    if ($res && $row = $res->fetch_assoc()) {
        $data = json_decode($row['settings_json'], true);
        if (!is_array($data)) { $data = []; }
        $merged = array_merge($defaultSettings, $data);
        json_response(['success' => true, 'data' => $merged]);
    } else {
        json_response(['success' => true, 'data' => $defaultSettings]);
    }
}

if ($method === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        json_response(['success' => false, 'message' => 'Invalid JSON'], 400);
    }
    // Merge with defaults to ensure all keys exist and types are sane
    $payload = array_merge($defaultSettings, $input);
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($json === false) {
        json_response(['success' => false, 'message' => 'Failed to encode settings'], 500);
    }
    $stmt = $mysqli->prepare("INSERT INTO app_settings (id, settings_json) VALUES (1, ?) ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json)");
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'Failed to prepare statement', 'details' => $mysqli->error], 500);
    }
    $stmt->bind_param('s', $json);
    if (!$stmt->execute()) {
        json_response(['success' => false, 'message' => 'Failed to save settings', 'details' => $stmt->error], 500);
    }
    json_response(['success' => true]);
}

http_response_code(405);
echo json_encode(['success' => false, 'message' => 'Method not allowed']);
