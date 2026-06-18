<?php
require_once __DIR__ . '/db.php';

session_start();

function requireMethod($method) {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== $method) {
        jsonResponse(['erro' => 'Método não permitido'], 405);
    }
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function currentUserPayload() {
    if (empty($_SESSION['utilizador_id'])) {
        return ['autenticado' => false, 'utilizador' => null];
    }
    return [
        'autenticado' => true,
        'utilizador' => [
            'id' => (int)$_SESSION['utilizador_id'],
            'nome' => $_SESSION['utilizador_nome'] ?? '',
            'email' => $_SESSION['utilizador_email'] ?? '',
            'e_admin' => !empty($_SESSION['is_admin'])
        ]
    ];
}

$action = $_GET['action'] ?? '';
$conn = getConnection();

if ($action === 'me') {
    requireMethod('GET');
    jsonResponse(currentUserPayload());
}

if ($action === 'registar') {
    requireMethod('POST');
    $data = getJsonInput();

    $nome = trim((string)($data['nome'] ?? ''));
    $email = trim((string)($data['email'] ?? ''));
    $senha = (string)($data['senha'] ?? '');

    if ($nome === '' || $email === '' || $senha === '') {
        jsonResponse(['erro' => 'Nome, e-mail e senha são obrigatórios.'], 400);
    }

    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        jsonResponse(['erro' => 'E-mail inválido.'], 400);
    }

    if (strlen($senha) < 6) {
        jsonResponse(['erro' => 'A senha deve ter pelo menos 6 caracteres.'], 400);
    }

    $stmt = $conn->prepare("SELECT id FROM utilizador WHERE email=? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $res = $stmt->get_result();
    if ($res && $res->fetch_assoc()) {
        jsonResponse(['erro' => 'Já existe uma conta com este e-mail.'], 409);
    }
    $stmt->close();

    $hash = password_hash($senha, PASSWORD_DEFAULT);
    $stmt = $conn->prepare("INSERT INTO utilizador (nome, email, senha_hash, e_admin) VALUES (?, ?, ?, 0)");
    $stmt->bind_param("sss", $nome, $email, $hash);

    if (!$stmt->execute()) {
        jsonResponse(['erro' => 'Não foi possível criar a conta.'], 400);
    }

    $newId = $conn->insert_id;
    $stmt->close();

    $_SESSION['utilizador_id'] = $newId;
    $_SESSION['utilizador_nome'] = $nome;
    $_SESSION['utilizador_email'] = $email;
    $_SESSION['is_admin'] = false;

    jsonResponse([
        'mensagem' => 'Conta criada com sucesso.',
        'utilizador' => [
            'id' => (int)$newId,
            'nome' => $nome,
            'email' => $email,
            'e_admin' => false
        ]
    ], 201);
}

if ($action === 'login') {
    requireMethod('POST');
    $data = getJsonInput();

    $email = trim((string)($data['email'] ?? ''));
    $senha = (string)($data['senha'] ?? '');

    if ($email === '' || $senha === '') {
        jsonResponse(['erro' => 'E-mail e senha são obrigatórios.'], 400);
    }

    $stmt = $conn->prepare("SELECT id, nome, email, senha_hash, e_admin FROM utilizador WHERE email=? LIMIT 1");
    $stmt->bind_param("s", $email);
    $stmt->execute();
    $res = $stmt->get_result();
    $user = $res ? $res->fetch_assoc() : null;
    $stmt->close();

    if (!$user || !password_verify($senha, $user['senha_hash'])) {
        jsonResponse(['erro' => 'E-mail ou senha incorretos.'], 401);
    }

    $isAdmin = (int)($user['e_admin'] ?? 0) === 1;

    $_SESSION['utilizador_id'] = (int)$user['id'];
    $_SESSION['utilizador_nome'] = $user['nome'];
    $_SESSION['utilizador_email'] = $user['email'];
    $_SESSION['is_admin'] = $isAdmin;

    jsonResponse([
        'mensagem' => 'Login efetuado com sucesso.',
        'is_admin' => $isAdmin,
        'utilizador' => [
            'id' => (int)$user['id'],
            'nome' => $user['nome'],
            'email' => $user['email'],
            'e_admin' => $isAdmin
        ]
    ]);
}

if ($action === 'logout') {
    requireMethod('POST');
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    session_destroy();
    jsonResponse(['mensagem' => 'Sessão terminada com sucesso.']);
}

jsonResponse(['erro' => 'Ação inválida.'], 400);
