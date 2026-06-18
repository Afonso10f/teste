<?php
require_once __DIR__ . '/db.php';

session_start();

function requireUser() {
    if (empty($_SESSION['utilizador_id'])) {
        jsonResponse(['erro' => 'Precisa de iniciar sessão.'], 401);
    }
    return (int)$_SESSION['utilizador_id'];
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function localExists($conn, $localId) {
    $stmt = $conn->prepare("SELECT id FROM local WHERE id=? LIMIT 1");
    $stmt->bind_param("i", $localId);
    $stmt->execute();
    $res = $stmt->get_result();
    $exists = $res && $res->fetch_assoc();
    $stmt->close();
    return $exists;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$conn = getConnection();
$utilizadorId = requireUser();

if ($method === 'GET') {
    $stmt = $conn->prepare("SELECT f.local_id, l.nome, l.imagem, l.subtitulo, l.categoria_id 
                            FROM favorito f 
                            INNER JOIN local l ON l.id = f.local_id 
                            WHERE f.utilizador_id=? 
                            ORDER BY l.nome");
    $stmt->bind_param("i", $utilizadorId);
    $stmt->execute();
    $res = $stmt->get_result();
    $favs = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
    $stmt->close();
    jsonResponse($favs);
}

if ($method === 'POST') {
    $data = getJsonInput();
    $localId = (int)($data['local_id'] ?? 0);

    if ($localId <= 0) {
        jsonResponse(['erro' => 'Local inválido.'], 400);
    }

    if (!localExists($conn, $localId)) {
        jsonResponse(['erro' => 'Local não encontrado.'], 404);
    }

    $stmt = $conn->prepare("INSERT IGNORE INTO favorito (utilizador_id, local_id) VALUES (?, ?)");
    $stmt->bind_param("ii", $utilizadorId, $localId);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Favorito guardado com sucesso.']);
    }
    jsonResponse(['erro' => 'Não foi possível guardar o favorito.'], 400);
}

if ($method === 'DELETE') {
    $localId = (int)($_GET['local_id'] ?? 0);

    if ($localId <= 0) {
        jsonResponse(['erro' => 'Local inválido.'], 400);
    }

    $stmt = $conn->prepare("DELETE FROM favorito WHERE utilizador_id=? AND local_id=?");
    $stmt->bind_param("ii", $utilizadorId, $localId);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Favorito removido com sucesso.']);
    }
    jsonResponse(['erro' => 'Não foi possível remover o favorito.'], 400);
}

jsonResponse(['erro' => 'Método não permitido.'], 405);
