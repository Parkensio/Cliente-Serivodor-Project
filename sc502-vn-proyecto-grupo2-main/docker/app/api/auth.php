<?php
require_once 'config.php';

$action = $_GET['action'] ?? '';

if ($action === 'register') {
    handleRegister();
} elseif ($action === 'login') {
    handleLogin();
} elseif ($action === 'logout') {
    handleLogout();
} elseif ($action === 'request_reset') {
    handleRequestReset();
} elseif ($action === 'reset_password') {
    handleResetPassword();
} else {
    http_response_code(400);
    echo json_encode(['error' => 'Action not supported']);
}

function handleRegister() {
    global $conn;
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['email']) || !isset($data['password']) || !isset($data['name'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing required fields']);
        return;
    }
    
    $email = $conn->real_escape_string(trim($data['email']));
    $password = password_hash($data['password'], PASSWORD_BCRYPT);
    $name = $conn->real_escape_string(trim($data['name']));
    
    // Validar email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid email format']);
        return;
    }
    
    // Validar contraseña
    if (strlen($data['password']) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters']);
        return;
    }
    
    $query = "INSERT INTO users (email, password, name) VALUES ('$email', '$password', '$name')";
    
    if ($conn->query($query) === TRUE) {
        $user_id = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'User registered successfully',
            'user_id' => $user_id,
            'email' => $email
        ]);
    } else {
        if ($conn->errno === 1062) {
            http_response_code(409);
            echo json_encode(['error' => 'Email already exists']);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Database error: ' . $conn->error]);
        }
    }
}

function handleLogin() {
    global $conn;
    
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['email']) || !isset($data['password'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing email or password']);
        return;
    }
    
    $email = $conn->real_escape_string(trim($data['email']));
    
    $query = "SELECT id, email, password, name FROM users WHERE email = '$email' LIMIT 1";
    $result = $conn->query($query);
    
    if ($result && $result->num_rows > 0) {
        $user = $result->fetch_assoc();
        
        if (password_verify($data['password'], $user['password'])) {
            echo json_encode([
                'success' => true,
                'message' => 'Login successful',
                'user' => [
                    'id' => $user['id'],
                    'email' => $user['email'],
                    'name' => $user['name']
                ]
            ]);
        } else {
            http_response_code(401);
            echo json_encode(['error' => 'Invalid credentials']);
        }
    } else {
        http_response_code(401);
        echo json_encode(['error' => 'User not found']);
    }
}

function handleLogout() {
    echo json_encode([
        'success' => true,
        'message' => 'Logout successful'
    ]);
}

/* --- Reset password: request token --- */
function handleRequestReset() {
    global $conn;
    $data = json_decode(file_get_contents('php://input'), true);
    if (!isset($data['email'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing email']);
        return;
    }
    $email = $conn->real_escape_string(trim($data['email']));
    $query = "SELECT id FROM users WHERE email = '$email' LIMIT 1";
    $res = $conn->query($query);
    if (!$res || $res->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['error' => 'User not found']);
        return;
    }
    $user = $res->fetch_assoc();
    $user_id = (int)$user['id'];

    // generate token
    $token = bin2hex(random_bytes(16));
    $expires = date('Y-m-d H:i:s', time() + 3600); // 1 hour

    $stmt = $conn->prepare("INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(['error' => 'Prepare failed: ' . $conn->error]);
        return;
    }
    $stmt->bind_param('iss', $user_id, $token, $expires);
    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Reset token generated (demo).',
            'token' => $token,
            'expires_at' => $expires
        ]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Unable to create reset token: ' . $stmt->error]);
    }
}

/* --- Reset password using token --- */
function handleResetPassword() {
    global $conn;
    $data = json_decode(file_get_contents('php://input'), true);
    if (!isset($data['email']) || !isset($data['token']) || !isset($data['password'])) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing parameters']);
        return;
    }
    $email = $conn->real_escape_string(trim($data['email']));
    $token = $conn->real_escape_string(trim($data['token']));
    $password = $data['password'];

    if (strlen($password) < 6) {
        http_response_code(400);
        echo json_encode(['error' => 'Password must be at least 6 characters']);
        return;
    }

    $q = "SELECT u.id AS uid, pr.id AS pr_id, pr.expires_at
          FROM users u
          JOIN password_resets pr ON pr.user_id = u.id
          WHERE u.email = '$email' AND pr.token = '$token' LIMIT 1";
    $res = $conn->query($q);
    if (!$res || $res->num_rows === 0) {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid token or email']);
        return;
    }
    $row = $res->fetch_assoc();
    if (strtotime($row['expires_at']) < time()) {
        http_response_code(400);
        echo json_encode(['error' => 'Token expired']);
        return;
    }

    $newHash = password_hash($password, PASSWORD_BCRYPT);
    $uid = (int)$row['uid'];
    $pr_id = (int)$row['pr_id'];

    $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
    if (!$stmt) {
        http_response_code(500);
        echo json_encode(['error' => 'Prepare failed: ' . $conn->error]);
        return;
    }
    $stmt->bind_param('si', $newHash, $uid);
    if ($stmt->execute()) {
        $del = $conn->prepare("DELETE FROM password_resets WHERE id = ?");
        $del->bind_param('i', $pr_id);
        $del->execute();

        echo json_encode(['success' => true, 'message' => 'Password reset successful']);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Unable to update password: ' . $stmt->error]);
    }
}
?>