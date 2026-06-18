<?php
require_once __DIR__ . '/db.php';

session_start();

function requireAdmin() {
    if (empty($_SESSION['is_admin'])) {
        jsonResponse(['erro' => 'Não autorizado.'], 401);
    }
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$conn = getConnection();

if ($method === 'GET') {
    $chave = trim((string)($_GET['chave'] ?? ''));
    if ($chave !== '') {
        $stmt = $conn->prepare("SELECT * FROM conteudo WHERE chave=? LIMIT 1");
        $stmt->bind_param("s", $chave);
        $stmt->execute();
        $res = $stmt->get_result();
        $item = $res ? $res->fetch_assoc() : null;
        $stmt->close();
        if ($item) {
            jsonResponse($item);
        }
        jsonResponse(['erro' => 'Conteúdo não encontrado.'], 404);
    }

    $res = $conn->query("SELECT * FROM conteudo ORDER BY chave");
    jsonResponse($res ? $res->fetch_all(MYSQLI_ASSOC) : []);
}

if ($method === 'PUT') {
    requireAdmin();
    $data = getJsonInput();
    $chave = trim((string)($data['chave'] ?? ''));
    $valor = (string)($data['valor'] ?? '');

    if ($chave === '') {
        jsonResponse(['erro' => 'A chave é obrigatória.'], 400);
    }

    $stmt = $conn->prepare("INSERT INTO conteudo (chave, valor) VALUES (?, ?) ON DUPLICATE KEY UPDATE valor=VALUES(valor)");
    $stmt->bind_param("ss", $chave, $valor);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Conteúdo atualizado com sucesso.']);
    }
    jsonResponse(['erro' => 'Não foi possível atualizar o conteúdo.'], 400);
}

jsonResponse(['erro' => 'Método não permitido.'], 405);
