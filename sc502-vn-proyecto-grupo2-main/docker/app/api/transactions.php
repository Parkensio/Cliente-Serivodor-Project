<?php
require_once 'config.php';

$action = $_GET['action'] ?? '';
$user_id = $_GET['user_id'] ?? null;

if ($action === 'buy') {
    handleBuyTransaction();
} elseif ($action === 'sell') {
    handleSellTransaction();
} elseif ($action === 'history') {
    getTransactionHistory();
} else {
    http_response_code(400);
    echo json_encode(['error' => 'Action not supported']);
}

function handleBuyTransaction() {
    global $conn;
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['user_id']) || !isset($data['currency_code']) || !isset($data['amount']) || !isset($data['rate'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    $user_id = intval($data['user_id']);
    $currency_code = $conn->real_escape_string($data['currency_code']);
    $currency_name = $conn->real_escape_string($data['currency_name'] ?? '');
    $amount = floatval($data['amount']);
    $rate = floatval($data['rate']);
    $total_crc = $amount * $rate;
    
    $query = "INSERT INTO purchase_transactions (user_id, currency_code, currency_name, amount, rate, total_crc)
              VALUES ($user_id, '$currency_code', '$currency_name', $amount, $rate, $total_crc)";
    
    if ($conn->query($query) === TRUE) {
        $transaction_id = $conn->insert_id;
        logAction($user_id, 'BUY_TRANSACTION', [
            'transaction_id' => $transaction_id,
            'currency' => $currency_code,
            'amount' => $amount
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Purchase transaction recorded',
            'transaction_id' => $transaction_id,
            'total_crc' => $total_crc
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Error recording transaction']);
    }
}

function handleSellTransaction() {
    global $conn;
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['user_id']) || !isset($data['currency_code']) || !isset($data['amount']) || !isset($data['rate'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    $user_id = intval($data['user_id']);
    $currency_code = $conn->real_escape_string($data['currency_code']);
    $currency_name = $conn->real_escape_string($data['currency_name'] ?? '');
    $amount = floatval($data['amount']);
    $rate = floatval($data['rate']);
    $total_crc = $amount / $rate;
    
    $query = "INSERT INTO sale_transactions (user_id, currency_code, currency_name, amount, rate, total_crc)
              VALUES ($user_id, '$currency_code', '$currency_name', $amount, $rate, $total_crc)";
    
    if ($conn->query($query) === TRUE) {
        $transaction_id = $conn->insert_id;
        logAction($user_id, 'SELL_TRANSACTION', [
            'transaction_id' => $transaction_id,
            'currency' => $currency_code,
            'amount' => $amount
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Sale transaction recorded',
            'transaction_id' => $transaction_id,
            'total_crc' => $total_crc
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Error recording transaction']);
    }
}

function getTransactionHistory() {
    global $conn;
    $user_id = $_GET['user_id'] ?? null;
    
    if (!$user_id) {
        http_response_code(400);
        echo json_encode(['error' => 'User ID required']);
        return;
    }
    
    $user_id = intval($user_id);
    $type = $_GET['type'] ?? 'all'; // 'buy', 'sell', 'all'
    
    if ($type === 'buy' || $type === 'all') {
        $buy_query = "SELECT 'buy' as type, id, currency_code, currency_name, amount, rate, total_crc, transaction_date
                      FROM purchase_transactions WHERE user_id = $user_id ORDER BY transaction_date DESC";
        $buy_result = $conn->query($buy_query);
    }
    
    if ($type === 'sell' || $type === 'all') {
        $sell_query = "SELECT 'sell' as type, id, currency_code, currency_name, amount, rate, total_crc, transaction_date
                       FROM sale_transactions WHERE user_id = $user_id ORDER BY transaction_date DESC";
        $sell_result = $conn->query($sell_query);
    }
    
    $transactions = [];
    
    if ($type === 'buy' || $type === 'all') {
        while ($row = $buy_result->fetch_assoc()) {
            $transactions[] = $row;
        }
    }
    
    if ($type === 'sell' || $type === 'all') {
        while ($row = $sell_result->fetch_assoc()) {
            $transactions[] = $row;
        }
    }
    
    // Ordenar por fecha descendente
    usort($transactions, function($a, $b) {
        return strtotime($b['transaction_date']) - strtotime($a['transaction_date']);
    });
    
    echo json_encode([
        'success' => true,
        'transactions' => $transactions
    ]);
}

function logAction($user_id, $action, $details) {
    global $conn;
    $details_json = $conn->real_escape_string(json_encode($details));
    $query = "INSERT INTO audit_log (user_id, action, details) VALUES ($user_id, '$action', '$details_json')";
    $conn->query($query);
}
?>