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
    $id = (int)($_GET['id'] ?? 0);
    if ($id > 0) {
        $stmt = $conn->prepare("SELECT * FROM categoria WHERE id=? LIMIT 1");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        $res = $stmt->get_result();
        $cat = $res ? $res->fetch_assoc() : null;
        $stmt->close();
        if ($cat) {
            jsonResponse($cat);
        }
        jsonResponse(['erro' => 'Categoria não encontrada.'], 404);
    }

    $res = $conn->query("SELECT * FROM categoria ORDER BY nome");
    jsonResponse($res ? $res->fetch_all(MYSQLI_ASSOC) : []);
}

if ($method === 'POST') {
    requireAdmin();
    $data = getJsonInput();
    $nome = trim((string)($data['nome'] ?? ''));

    if ($nome === '') {
        jsonResponse(['erro' => 'O nome é obrigatório.'], 400);
    }

    $stmt = $conn->prepare("INSERT INTO categoria (nome) VALUES (?)");
    $stmt->bind_param("s", $nome);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Categoria criada com sucesso.', 'id' => $conn->insert_id]);
    }
    jsonResponse(['erro' => 'Não foi possível criar a categoria.'], 400);
}

if ($method === 'PUT') {
    requireAdmin();
    $data = getJsonInput();
    $id = (int)($data['id'] ?? 0);
    $nome = trim((string)($data['nome'] ?? ''));

    if ($id <= 0 || $nome === '') {
        jsonResponse(['erro' => 'Dados inválidos.'], 400);
    }

    $stmt = $conn->prepare("UPDATE categoria SET nome=? WHERE id=?");
    $stmt->bind_param("si", $nome, $id);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Categoria atualizada com sucesso.']);
    }
    jsonResponse(['erro' => 'Não foi possível atualizar a categoria.'], 400);
}

if ($method === 'DELETE') {
    requireAdmin();
    $id = (int)($_GET['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(['erro' => 'Categoria inválida.'], 400);
    }

    $stmt = $conn->prepare("DELETE FROM categoria WHERE id=?");
    $stmt->bind_param("i", $id);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Categoria eliminada com sucesso.']);
    }
    jsonResponse(['erro' => 'Não foi possível eliminar a categoria.'], 400);
}

jsonResponse(['erro' => 'Método não permitido.'], 405);
