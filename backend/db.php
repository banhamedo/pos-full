<?php

// ملف اتصال قاعدة البيانات ودالة json_response

$dbHost = 'localhost';
$dbUser = 'root';
$dbPass = '';
$dbName = 'refaq';

$mysqli = new mysqli($dbHost, $dbUser, $dbPass, $dbName);

if ($mysqli->connect_errno) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed', 'details' => $mysqli->connect_error]);
    exit;
}

$mysqli->set_charset('utf8mb4');

if (!function_exists('json_response')) {
    function json_response($data, int $statusCode = 200): void {
        http_response_code($statusCode);
        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }
}

