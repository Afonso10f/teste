<?php
require_once __DIR__ . '/db.php';

session_start();

function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function requireUser() {
    if (empty($_SESSION['utilizador_id'])) {
        jsonResponse(['erro' => 'Precisa de iniciar sessão.'], 401);
    }
    return (int)$_SESSION['utilizador_id'];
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

if ($method === 'GET') {
    $localId = (int)($_GET['local_id'] ?? 0);
    $minhas = ($_GET['minhas'] ?? '') === '1';

    if ($localId <= 0 && $minhas) {
        $utilizadorId = requireUser();
        $stmt = $conn->prepare("SELECT a.id, a.nota, a.comentario, a.local_id, l.nome AS local_nome, l.imagem, l.subtitulo, l.categoria_id 
                                FROM avaliacao a 
                                INNER JOIN local l ON l.id = a.local_id 
                                WHERE a.utilizador_id=? 
                                ORDER BY a.id DESC");
        $stmt->bind_param("i", $utilizadorId);
        $stmt->execute();
        $res = $stmt->get_result();
        $revs = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
        $stmt->close();
        jsonResponse($revs);
    }

    if ($localId <= 0) {
        jsonResponse(['erro' => 'Local inválido.'], 400);
    }

    if (!localExists($conn, $localId)) {
        jsonResponse(['erro' => 'Local não encontrado.'], 404);
    }

    // Obter resumo (média e contagem)
    $stmt = $conn->prepare("SELECT COUNT(*) AS total, COALESCE(AVG(nota), 0) AS media FROM avaliacao WHERE local_id=?");
    $stmt->bind_param("i", $localId);
    $stmt->execute();
    $res = $stmt->get_result();
    $summary = $res ? $res->fetch_assoc() : ['total' => 0, 'media' => 0];
    $stmt->close();

    // Obter lista das avaliações
    $stmt = $conn->prepare("SELECT a.id, a.nota, a.comentario, u.nome AS utilizador_nome 
                            FROM avaliacao a 
                            INNER JOIN utilizador u ON u.id = a.utilizador_id 
                            WHERE a.local_id=? 
                            ORDER BY a.id DESC");
    $stmt->bind_param("i", $localId);
    $stmt->execute();
    $res = $stmt->get_result();
    $avaliacoes = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
    $stmt->close();

    // Obter a avaliação do próprio utilizador logado para este local, se houver
    $minha = null;
    if (!empty($_SESSION['utilizador_id'])) {
        $userId = (int)$_SESSION['utilizador_id'];
        $stmt = $conn->prepare("SELECT nota, comentario FROM avaliacao WHERE utilizador_id=? AND local_id=? LIMIT 1");
        $stmt->bind_param("ii", $userId, $localId);
        $stmt->execute();
        $res = $stmt->get_result();
        $minha = $res ? $res->fetch_assoc() : null;
        $stmt->close();
    }

    jsonResponse([
        'total' => (int)($summary['total'] ?? 0),
        'media' => round((float)($summary['media'] ?? 0), 1),
        'avaliacoes' => $avaliacoes,
        'minha_avaliacao' => $minha
    ]);
}

if ($method === 'POST') {
    $utilizadorId = requireUser();
    $data = getJsonInput();

    $localId = (int)($data['local_id'] ?? 0);
    $nota = (int)($data['nota'] ?? 0);
    $comentario = trim((string)($data['comentario'] ?? ''));

    if ($localId <= 0) {
        jsonResponse(['erro' => 'Local inválido.'], 400);
    }

    if (!localExists($conn, $localId)) {
        jsonResponse(['erro' => 'Local não encontrado.'], 404);
    }

    if ($nota < 1 || $nota > 5) {
        jsonResponse(['erro' => 'A nota deve estar entre 1 e 5.'], 400);
    }

    $stmt = $conn->prepare("INSERT INTO avaliacao (nota, comentario, utilizador_id, local_id) 
                            VALUES (?, ?, ?, ?) 
                            ON DUPLICATE KEY UPDATE nota=VALUES(nota), comentario=VALUES(comentario)");
    $stmt->bind_param("isii", $nota, $comentario, $utilizadorId, $localId);

    if ($stmt->execute()) {
        $stmt->close();
        jsonResponse(['mensagem' => 'Avaliação guardada com sucesso.']);
    }
    $stmt->close();
    jsonResponse(['erro' => 'Não foi possível guardar a avaliação.'], 400);
}

jsonResponse(['erro' => 'Método não permitido.'], 405);
