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

function getRequestData() {
    if (!empty($_POST) || !empty($_FILES)) {
        return $_POST;
    }
    return getJsonInput();
}

function saveBase64Image($base64Data, $originalName = 'imagem') {
    $base64Data = trim((string)$base64Data);
    if ($base64Data === '') {
        return null;
    }

    if (!preg_match('/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/', $base64Data, $matches)) {
        jsonResponse(['erro' => 'Formato de imagem inválido.'], 400);
    }

    $mime = strtolower($matches[1]);
    $binary = base64_decode($matches[2], true);
    if ($binary === false) {
        jsonResponse(['erro' => 'Não foi possível descodificar a imagem.'], 400);
    }

    $allowedTypes = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/gif' => 'gif',
        'image/webp' => 'webp',
    ];

    if (!isset($allowedTypes[$mime])) {
        jsonResponse(['erro' => 'Formato de imagem não suportado.'], 400);
    }

    $uploadDir = dirname(__DIR__) . DIRECTORY_SEPARATOR . 'imagens';
    if (!is_dir($uploadDir) && !mkdir($uploadDir, 0777, true) && !is_dir($uploadDir)) {
        jsonResponse(['erro' => 'Não foi possível criar a pasta de imagens.'], 500);
    }

    $safeName = pathinfo((string)$originalName, PATHINFO_FILENAME);
    $safeName = preg_replace('/[^a-zA-Z0-9_-]/', '-', $safeName);
    $safeName = trim($safeName, '-');
    if ($safeName === '') {
        $safeName = 'imagem';
    }

    $fileName = $safeName . '-' . uniqid('', true) . '.' . $allowedTypes[$mime];
    $targetPath = $uploadDir . DIRECTORY_SEPARATOR . $fileName;

    if (file_put_contents($targetPath, $binary) === false) {
        jsonResponse(['erro' => 'Erro ao guardar a imagem no servidor.'], 500);
    }

    return 'imagens/' . $fileName;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$conn = getConnection();

if ($method === 'GET') {
    $id = (int)($_GET['id'] ?? 0);
    $categoriaId = (int)($_GET['categoria_id'] ?? 0);
    $slider = isset($_GET['slider']) ? (int)$_GET['slider'] : null;
    $q = trim((string)($_GET['q'] ?? ''));

    $sql = "SELECT l.*, c.nome as categoria_nome FROM local l LEFT JOIN categoria c ON l.categoria_id = c.id";
    $params = [];
    $types = "";
    $where = [];

    if ($id > 0) {
        $where[] = "l.id = ?";
        $types .= "i";
        $params[] = $id;
    }

    if ($categoriaId > 0) {
        $where[] = "l.categoria_id = ?";
        $types .= "i";
        $params[] = $categoriaId;
    }

    if ($slider === 1) {
        $where[] = "l.mostrar_slider = 1";
    }

    if ($q !== '') {
        $where[] = "(l.nome LIKE ? OR l.descricao LIKE ? OR l.distrito LIKE ?)";
        $types .= "sss";
        $like = "%" . $q . "%";
        $params[] = $like;
        $params[] = $like;
        $params[] = $like;
    }

    if (count($where) > 0) {
        $sql .= " WHERE " . implode(" AND ", $where);
    }

    $sql .= " ORDER BY l.id";

    if (count($params) === 0) {
        $stmt = $conn->query($sql);
        $locais = $stmt ? $stmt->fetch_all(MYSQLI_ASSOC) : [];
        if ($id > 0) {
            jsonResponse($locais[0] ?? null, $locais ? 200 : 404);
        }
        jsonResponse($locais);
    }

    $stmt = $conn->prepare($sql);
    $stmt->bind_param($types, ...$params);
    $stmt->execute();
    $res = $stmt->get_result();
    $locais = $res ? $res->fetch_all(MYSQLI_ASSOC) : [];
    $stmt->close();

    if ($id > 0) {
        jsonResponse($locais[0] ?? null, $locais ? 200 : 404);
    }
    jsonResponse($locais);
}

if ($method === 'POST') {
    requireAdmin();
    $data = getRequestData();
    $id = (int)($data['id'] ?? 0);

    $nome = trim((string)($data['nome'] ?? ''));
    $descricao = trim((string)($data['descricao'] ?? ''));
    $distrito = trim((string)($data['distrito'] ?? ''));
    $categoria_id = (int)($data['categoria_id'] ?? 1);
    $imagem = trim((string)($data['imagem'] ?? ''));
    $imagens_json = trim((string)($data['imagens_json'] ?? '[]'));
    $subtitulo = trim((string)($data['subtitulo'] ?? ''));
    $preco = trim((string)($data['preco'] ?? ''));
    $extras_json = trim((string)($data['extras_json'] ?? '[]'));
    $pos_x = (!isset($data['pos_x']) || $data['pos_x'] === '' || $data['pos_x'] === null) ? null : (int)$data['pos_x'];
    $pos_y = (!isset($data['pos_y']) || $data['pos_y'] === '' || $data['pos_y'] === null) ? null : (int)$data['pos_y'];
    $latitude = (!isset($data['latitude']) || $data['latitude'] === '' || $data['latitude'] === null) ? null : (float)$data['latitude'];
    $longitude = (!isset($data['longitude']) || $data['longitude'] === '' || $data['longitude'] === null) ? null : (float)$data['longitude'];
    $mostrar_slider = !empty($data['mostrar_slider']) ? 1 : 0;

    if ($nome === '') {
        jsonResponse(['erro' => 'O nome é obrigatório.'], 400);
    }

    // Se houver upload de imagem de capa em base64
    if (!empty($data['imagem_base64'])) {
        $uploaded = saveBase64Image($data['imagem_base64'], $data['imagem_nome'] ?? 'capa');
        if ($uploaded) {
            $imagem = $uploaded;
        }
    }

    // Se houver upload de múltiplas imagens da galeria em base64
    if (!empty($data['galeria_base64']) && is_array($data['galeria_base64'])) {
        $gallery = json_decode($imagens_json, true) ?: [];
        $names = $data['galeria_nomes'] ?? [];
        foreach ($data['galeria_base64'] as $idx => $base64) {
            $name = is_array($names) && isset($names[$idx]) ? $names[$idx] : 'galeria';
            $saved = saveBase64Image($base64, $name);
            if ($saved) {
                $gallery[] = $saved;
            }
        }
        $imagens_json = json_encode($gallery, JSON_UNESCAPED_UNICODE);
    }

    if ($id > 0) {
        // Atualizar
        $stmt = $conn->prepare("UPDATE local SET nome=?, descricao=?, distrito=?, categoria_id=?, imagem=?, imagens_json=?, subtitulo=?, preco=?, extras_json=?, pos_x=?, pos_y=?, latitude=?, longitude=?, mostrar_slider=? WHERE id=?");
        $stmt->bind_param("sssisssssiiddii", $nome, $descricao, $distrito, $categoria_id, $imagem, $imagens_json, $subtitulo, $preco, $extras_json, $pos_x, $pos_y, $latitude, $longitude, $mostrar_slider, $id);
        if ($stmt->execute()) {
            jsonResponse(['mensagem' => 'Local atualizado com sucesso.']);
        }
        jsonResponse(['erro' => 'Erro ao atualizar o local.'], 400);
    } else {
        // Criar
        $stmt = $conn->prepare("INSERT INTO local (nome, descricao, distrito, categoria_id, imagem, imagens_json, subtitulo, preco, extras_json, pos_x, pos_y, latitude, longitude, mostrar_slider) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("sssisssssiiddi", $nome, $descricao, $distrito, $categoria_id, $imagem, $imagens_json, $subtitulo, $preco, $extras_json, $pos_x, $pos_y, $latitude, $longitude, $mostrar_slider);
        if ($stmt->execute()) {
            jsonResponse(['mensagem' => 'Local criado com sucesso.', 'id' => $conn->insert_id]);
        }
        jsonResponse(['erro' => 'Erro ao criar o local.'], 400);
    }
}

if ($method === 'DELETE') {
    requireAdmin();
    $id = (int)($_GET['id'] ?? 0);

    if ($id <= 0) {
        jsonResponse(['erro' => 'Local inválido.'], 400);
    }

    $stmt = $conn->prepare("DELETE FROM local WHERE id=?");
    $stmt->bind_param("i", $id);
    if ($stmt->execute()) {
        jsonResponse(['mensagem' => 'Local eliminado com sucesso.']);
    }
    jsonResponse(['erro' => 'Erro ao eliminar o local.'], 400);
}

jsonResponse(['erro' => 'Método não permitido.'], 405);
