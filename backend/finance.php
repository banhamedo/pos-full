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
$resource = $_GET['resource'] ?? null;

function map_vault_row(array $row): array {
    return [
        'id' => (string)($row['id'] ?? ''),
        'name' => $row['name'] ?? '',
        'balance' => isset($row['balance']) ? (float)$row['balance'] : 0,
        'description' => $row['description'] ?? '',
    ];
}

function map_transaction_row(array $row): array {
    return [
        'id' => (string)($row['id'] ?? ''),
        'type' => $row['type'] === 'expense' ? 'expense' : 'income',
        'category' => $row['category'] ?? '',
        'description' => $row['description'] ?? '',
        'amount' => isset($row['amount']) ? (float)$row['amount'] : 0,
        'date' => $row['date'] ?? '',
        'person' => $row['person'] ?? null,
        'vaultId' => isset($row['vault_id']) ? (string)$row['vault_id'] : null,
    ];
}

if ($method === 'GET') {
    if ($resource === 'vaults') {
        $result = $mysqli->query('SELECT * FROM `vaults` ORDER BY id ASC');
        if (!$result) {
            json_response(['success' => false, 'message' => 'فشل في جلب الخزنات', 'details' => $mysqli->error], 500);
        }
        $vaults = [];
        while ($row = $result->fetch_assoc()) {
            $vaults[] = map_vault_row($row);
        }
        json_response(['success' => true, 'data' => $vaults]);
    }

    if ($resource === 'transactions') {
        $result = $mysqli->query('SELECT * FROM `transactions` ORDER BY `date` DESC, id DESC LIMIT 500');
        if (!$result) {
            json_response(['success' => false, 'message' => 'فشل في جلب المعاملات', 'details' => $mysqli->error], 500);
        }
        $txs = [];
        while ($row = $result->fetch_assoc()) {
            $txs[] = map_transaction_row($row);
        }
        json_response(['success' => true, 'data' => $txs]);
    }

    if ($resource === 'stats') {
        $sql = "SELECT 
                    SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS income,
                    SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expense
                FROM `transactions`
                WHERE DATE_FORMAT(`date`, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')";
        $res = $mysqli->query($sql);
        if (!$res) {
            json_response(['success' => false, 'message' => 'فشل في حساب الإحصائيات', 'details' => $mysqli->error], 500);
        }
        $row = $res->fetch_assoc() ?: ['income' => 0, 'expense' => 0];
        $income = (float)($row['income'] ?? 0);
        $expense = (float)($row['expense'] ?? 0);
        $net = $income - $expense;

        // المتأخرات من اشتراكات الطلاب (amount - paid_amount) للحالات النشطة/المتأخرة
        $res2 = $mysqli->query("SELECT COALESCE(SUM(GREATEST(amount - paid_amount, 0)), 0) AS unpaid FROM `student_subscriptions` WHERE status IN ('active','overdue')");
        $row2 = $res2 ? $res2->fetch_assoc() : ['unpaid' => 0];
        $unpaid = (float)($row2['unpaid'] ?? 0);

        json_response(['success' => true, 'data' => [
            'monthlyRevenue' => $income,
            'monthlyExpenses' => $expense,
            'netProfit' => $net,
            'unpaidAmount' => $unpaid,
        ]]);
    }

    if ($resource === 'supervisor_balances') {
        $res = $mysqli->query("SELECT id, name, salary FROM `users` WHERE role = 'supervisor'");
        if (!$res) {
            json_response(['success' => false, 'message' => 'فشل في جلب المشرفين', 'details' => $mysqli->error], 500);
        }
        $list = [];
        while ($u = $res->fetch_assoc()) {
            $sid = (int)$u['id'];
            $salary = (float)($u['salary'] ?? 0);
            $paidRes = $mysqli->query("SELECT COALESCE(SUM(amount),0) AS paid FROM supervisor_payments WHERE supervisor_id = $sid AND DATE_FORMAT(paid_at, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')");
            $paid = $paidRes ? (float)($paidRes->fetch_assoc()['paid'] ?? 0) : 0;
            $due = max($salary - $paid, 0);
            $list[] = [
                'id' => (string)$sid,
                'name' => $u['name'] ?? '',
                'salary' => $salary,
                'paidThisMonth' => $paid,
                'dueThisMonth' => $due,
            ];
        }
        json_response(['success' => true, 'data' => $list]);
    }

    if ($resource === 'teacher_balances') {
        $res = $mysqli->query("SELECT id, name, hourly_rate FROM `users` WHERE role = 'teacher'");
        if (!$res) {
            json_response(['success' => false, 'message' => 'فشل في جلب المعلمين', 'details' => $mysqli->error], 500);
        }
        $list = [];
        while ($u = $res->fetch_assoc()) {
            $tid = (int)$u['id'];
            $earnedRes = $mysqli->query("SELECT COALESCE(SUM(amount),0) AS total FROM teacher_sessions WHERE teacher_id = $tid AND DATE_FORMAT(session_date, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')");
            $paidRes = $mysqli->query("SELECT COALESCE(SUM(amount),0) AS paid FROM teacher_payments WHERE teacher_id = $tid AND DATE_FORMAT(paid_at, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')");
            $earned = $earnedRes ? (float)($earnedRes->fetch_assoc()['total'] ?? 0) : 0;
            $paid = $paidRes ? (float)($paidRes->fetch_assoc()['paid'] ?? 0) : 0;
            $due = max($earned - $paid, 0);
            $list[] = [
                'id' => (string)$tid,
                'name' => $u['name'] ?? '',
                'hourlyRate' => isset($u['hourly_rate']) ? (float)$u['hourly_rate'] : null,
                'earnedThisMonth' => $earned,
                'paidThisMonth' => $paid,
                'dueThisMonth' => $due,
            ];
        }
        json_response(['success' => true, 'data' => $list]);
    }

    // default: both
    $vResult = $mysqli->query('SELECT * FROM `vaults` ORDER BY id ASC');
    $tResult = $mysqli->query('SELECT * FROM `transactions` ORDER BY `date` DESC, id DESC LIMIT 500');
    $vaults = [];
    $txs = [];
    if ($vResult) { while ($row = $vResult->fetch_assoc()) { $vaults[] = map_vault_row($row); } }
    if ($tResult) { while ($row = $tResult->fetch_assoc()) { $txs[] = map_transaction_row($row); } }

    json_response(['success' => true, 'data' => ['vaults' => $vaults, 'transactions' => $txs]]);
}

$input = json_decode(file_get_contents('php://input'), true) ?? [];

if ($method === 'POST' && $action === 'add_vault') {
    $name = trim($input['name'] ?? '');
    $balance = isset($input['balance']) ? (float)$input['balance'] : 0;
    $description = trim($input['description'] ?? '');

    if ($name === '') {
        json_response(['success' => false, 'message' => 'اسم الخزنة مطلوب'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO `vaults` (name, balance, description) VALUES (?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }
    $stmt->bind_param('sds', $name, $balance, $description);
    if (!$stmt->execute()) {
        $error = $stmt->error; $stmt->close();
        json_response(['success' => false, 'message' => 'فشل في إنشاء الخزنة', 'details' => $error], 500);
    }
    $id = $stmt->insert_id;
    $stmt->close();

    $row = $mysqli->query('SELECT * FROM `vaults` WHERE id = ' . (int)$id . ' LIMIT 1')->fetch_assoc();
    json_response(['success' => true, 'message' => 'تم إضافة الخزنة', 'data' => map_vault_row($row)], 201);
}

if ($method === 'POST' && $action === 'add_transaction') {
    $type = ($input['type'] ?? 'income') === 'expense' ? 'expense' : 'income';
    $category = trim($input['category'] ?? '');
    $description = trim($input['description'] ?? '');
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $person = isset($input['person']) ? trim((string)$input['person']) : null;
    $vaultId = isset($input['vaultId']) ? (int)$input['vaultId'] : null;

    if ($category === '' || $amount <= 0) {
        json_response(['success' => false, 'message' => 'التصنيف والمبلغ مطلوبان'], 400);
    }

    // Adjust vault balance if provided
    if ($vaultId) {
        $op = $type === 'income' ? '+' : '-';
        if (!$mysqli->query("UPDATE `vaults` SET balance = balance $op " . $amount . " WHERE id = " . (int)$vaultId)) {
            json_response(['success' => false, 'message' => 'فشل تحديث رصيد الخزنة', 'details' => $mysqli->error], 500);
        }
    }

    // استخدام استعلام مُؤمَّن مع تهريب القيم بدلاً من bind_param الديناميكي لتفادي أخطاء الأنواع

    // Simpler: build query without prepared for optional fields but escape
    $typeEsc = $mysqli->real_escape_string($type);
    $catEsc = $mysqli->real_escape_string($category);
    $descEsc = $mysqli->real_escape_string($description);
    $personEsc = $person !== null ? ("'" . $mysqli->real_escape_string($person) . "'") : 'NULL';
    $vaultEsc = $vaultId !== null ? (int)$vaultId : 'NULL';
    $amountNum = $amount + 0; // ensure numeric
    $q = "INSERT INTO `transactions` (type, category, description, amount, person, vault_id) VALUES ('{$typeEsc}', '{$catEsc}', '{$descEsc}', {$amountNum}, {$personEsc}, {$vaultEsc})";
    if (!$mysqli->query($q)) {
        json_response(['success' => false, 'message' => 'فشل حفظ المعاملة', 'details' => $mysqli->error], 500);
    }
    $id = $mysqli->insert_id;

    $row = $mysqli->query('SELECT * FROM `transactions` WHERE id = ' . (int)$id . ' LIMIT 1')->fetch_assoc();
    json_response(['success' => true, 'message' => 'تم إضافة المعاملة', 'data' => map_transaction_row($row)], 201);
}

// دفع راتب معلم
if ($method === 'POST' && $action === 'pay_teacher') {
    $teacherId = isset($input['teacherId']) ? (int)$input['teacherId'] : 0;
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $note = trim($input['note'] ?? '');
    $vaultId = isset($input['vaultId']) ? (int)$input['vaultId'] : null;
    if ($teacherId <= 0 || $amount <= 0) {
        json_response(['success' => false, 'message' => 'معرف المعلم والمبلغ مطلوبان'], 400);
    }
    $stmt = $mysqli->prepare('INSERT INTO `teacher_payments` (teacher_id, amount, note) VALUES (?, ?, ?)');
    if (!$stmt) { json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500); }
    $stmt->bind_param('ids', $teacherId, $amount, $note);
    if (!$stmt->execute()) { $e=$stmt->error; $stmt->close(); json_response(['success'=>false,'message'=>'فشل تسجيل الدفع','details'=>$e],500);} 
    $stmt->close();
    if ($vaultId) {
        if (!$mysqli->query('UPDATE `vaults` SET balance = balance - ' . $amount . ' WHERE id = ' . (int)$vaultId)) {
            json_response(['success' => false, 'message' => 'فشل تحديث رصيد الخزنة', 'details' => $mysqli->error], 500);
        }
    }
    $userRes = $mysqli->query('SELECT name FROM `users` WHERE id = ' . (int)$teacherId . ' LIMIT 1');
    $nameRow = $userRes ? $userRes->fetch_assoc() : ['name' => 'معلم'];
    $person = $nameRow['name'] ?? 'معلم';
    $q = "INSERT INTO `transactions` (type, category, description, amount, person, vault_id) VALUES ('expense','رواتب المعلمين','" . $mysqli->real_escape_string('صرف راتب ' . $person) . "'," . ($amount+0) . ", '" . $mysqli->real_escape_string($person) . "'," . ($vaultId!==null?(int)$vaultId:'NULL') . ")";
    if (!$mysqli->query($q)) { json_response(['success'=>false,'message'=>'فشل تسجيل المعاملة','details'=>$mysqli->error],500);} 
    json_response(['success'=>true,'message'=>'تم دفع راتب المعلم وتحديث السجلات']);
}

// تسجيل دفعة لاشتراك طالب وتحديث المتأخرات
if ($method === 'POST' && $action === 'student_payment') {
    $subscriptionId = isset($input['subscriptionId']) ? (int)$input['subscriptionId'] : 0;
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $methodPay = trim($input['method'] ?? '');
    $note = trim($input['note'] ?? '');
    $vaultId = isset($input['vaultId']) ? (int)$input['vaultId'] : null;
    if ($subscriptionId <= 0 || $amount <= 0) {
        json_response(['success' => false, 'message' => 'الاشتراك والمبلغ مطلوبان'], 400);
    }
    $stmt = $mysqli->prepare('INSERT INTO `student_payments` (subscription_id, amount, method, note) VALUES (?, ?, ?, ?)');
    if (!$stmt) { json_response(['success'=>false,'message'=>'فشل في إعداد الاستعلام','details'=>$mysqli->error],500);} 
    $stmt->bind_param('idss', $subscriptionId, $amount, $methodPay, $note);
    if (!$stmt->execute()) { $e=$stmt->error; $stmt->close(); json_response(['success'=>false,'message'=>'فشل تسجيل الدفعة','details'=>$e],500);} 
    $stmt->close();
    // تحديث paid_amount
    if (!$mysqli->query('UPDATE `student_subscriptions` SET paid_amount = paid_amount + ' . ($amount+0) . ' WHERE id = ' . (int)$subscriptionId)) {
        json_response(['success'=>false,'message'=>'فشل تحديث مبلغ المدفوع','details'=>$mysqli->error],500);
    }
    if ($vaultId) {
        if (!$mysqli->query('UPDATE `vaults` SET balance = balance + ' . ($amount+0) . ' WHERE id = ' . (int)$vaultId)) {
            json_response(['success'=>false,'message'=>'فشل تحديث رصيد الخزنة','details'=>$mysqli->error],500);
        }
    }
    // سجل معاملة إيراد
    $q = "INSERT INTO `transactions` (type, category, description, amount, person, vault_id) VALUES ('income','تحصيل اشتراك','دفعة اشتراك طالب'," . ($amount+0) . ", NULL," . ($vaultId!==null?(int)$vaultId:'NULL') . ")";
    if (!$mysqli->query($q)) { json_response(['success'=>false,'message'=>'فشل تسجيل المعاملة','details'=>$mysqli->error],500);} 
    json_response(['success'=>true,'message'=>'تم تسجيل الدفعة وتحديث الاشتراك']);
}

if ($method === 'POST' && $action === 'add_expense') {
    $input['type'] = 'expense';
    $_GET['action'] = 'add_transaction';
    // delegate
}

if ($method === 'POST' && $action === 'add_deposit') {
    $input['type'] = 'income';
    $_GET['action'] = 'add_transaction';
    // delegate
}

if ($method === 'POST' && $action === 'pay_supervisor') {
    $supervisorId = isset($input['supervisorId']) ? (int)$input['supervisorId'] : 0;
    $amount = isset($input['amount']) ? (float)$input['amount'] : 0;
    $note = trim($input['note'] ?? '');
    $vaultId = isset($input['vaultId']) ? (int)$input['vaultId'] : null;

    if ($supervisorId <= 0 || $amount <= 0) {
        json_response(['success' => false, 'message' => 'معرف المشرف والمبلغ مطلوبان'], 400);
    }

    $stmt = $mysqli->prepare('INSERT INTO `supervisor_payments` (supervisor_id, amount, note) VALUES (?, ?, ?)');
    if (!$stmt) {
        json_response(['success' => false, 'message' => 'فشل في إعداد الاستعلام', 'details' => $mysqli->error], 500);
    }
    $stmt->bind_param('ids', $supervisorId, $amount, $note);
    if (!$stmt->execute()) {
        $error = $stmt->error; $stmt->close();
        json_response(['success' => false, 'message' => 'فشل تسجيل صرف الراتب', 'details' => $error], 500);
    }
    $stmt->close();

    // Also log as expense transaction and update vault
    if ($vaultId) {
        if (!$mysqli->query('UPDATE `vaults` SET balance = balance - ' . $amount . ' WHERE id = ' . (int)$vaultId)) {
            json_response(['success' => false, 'message' => 'فشل تحديث رصيد الخزنة', 'details' => $mysqli->error], 500);
        }
    }

    $userRes = $mysqli->query('SELECT name FROM `users` WHERE id = ' . (int)$supervisorId . ' LIMIT 1');
    $supNameRow = $userRes ? $userRes->fetch_assoc() : ['name' => 'مشرف'];
    $person = $supNameRow['name'] ?? 'مشرف';

    $typeEsc = 'expense';
    $catEsc = $mysqli->real_escape_string('رواتب المشرفين');
    $descEsc = $mysqli->real_escape_string('صرف راتب ' . $person);
    $personEsc = "'" . $mysqli->real_escape_string($person) . "'";
    $vaultEsc = $vaultId !== null ? (int)$vaultId : 'NULL';
    $amountNum = $amount + 0;
    $q = "INSERT INTO `transactions` (type, category, description, amount, person, vault_id) VALUES ('{$typeEsc}', '{$catEsc}', '{$descEsc}', {$amountNum}, {$personEsc}, {$vaultEsc})";
    if (!$mysqli->query($q)) {
        json_response(['success' => false, 'message' => 'فشل تسجيل المعاملة', 'details' => $mysqli->error], 500);
    }

    json_response(['success' => true, 'message' => 'تم صرف الراتب وتحديث السجلات']);
}

// If delegated to add_transaction
if ($method === 'POST' && ($_GET['action'] ?? null) === 'add_transaction') {
    // Re-read input body
    $raw = file_get_contents('php://input');
    $input2 = json_decode($raw, true) ?? [];
    $type = ($input2['type'] ?? 'income') === 'expense' ? 'expense' : 'income';
    $category = trim($input2['category'] ?? '');
    $description = trim($input2['description'] ?? '');
    $amount = isset($input2['amount']) ? (float)$input2['amount'] : 0;
    $person = isset($input2['person']) ? trim((string)$input2['person']) : null;
    $vaultId = isset($input2['vaultId']) ? (int)$input2['vaultId'] : null;

    if ($category === '' || $amount <= 0) {
        json_response(['success' => false, 'message' => 'التصنيف والمبلغ مطلوبان'], 400);
    }

    if ($vaultId) {
        $op = $type === 'income' ? '+' : '-';
        if (!$mysqli->query("UPDATE `vaults` SET balance = balance $op " . $amount . " WHERE id = " . (int)$vaultId)) {
            json_response(['success' => false, 'message' => 'فشل تحديث رصيد الخزنة', 'details' => $mysqli->error], 500);
        }
    }

    $typeEsc = $mysqli->real_escape_string($type);
    $catEsc = $mysqli->real_escape_string($category);
    $descEsc = $mysqli->real_escape_string($description);
    $personEsc = $person !== null ? ("'" . $mysqli->real_escape_string($person) . "'") : 'NULL';
    $vaultEsc = $vaultId !== null ? (int)$vaultId : 'NULL';
    $amountNum = $amount + 0;
    $q = "INSERT INTO `transactions` (type, category, description, amount, person, vault_id) VALUES ('{$typeEsc}', '{$catEsc}', '{$descEsc}', {$amountNum}, {$personEsc}, {$vaultEsc})";
    if (!$mysqli->query($q)) {
        json_response(['success' => false, 'message' => 'فشل حفظ المعاملة', 'details' => $mysqli->error], 500);
    }
    $id = $mysqli->insert_id;

    $row = $mysqli->query('SELECT * FROM `transactions` WHERE id = ' . (int)$id . ' LIMIT 1')->fetch_assoc();
    json_response(['success' => true, 'message' => 'تم إضافة المعاملة', 'data' => map_transaction_row($row)], 201);
}

json_response(['success' => false, 'message' => 'طلب غير مدعوم'], 405);
