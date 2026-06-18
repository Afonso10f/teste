<?php
define('DB_HOST', '127.0.0.1');
define('DB_USER', 'root');
define('DB_PASS', '');
define('DB_NAME', 'turismo');

function getConnection() {
    // Tenta ligar ao MySQL. Se a base de dados não existir, tenta ligar sem base de dados primeiro e criá-la
    $conn = @new mysqli(DB_HOST, DB_USER, DB_PASS);
    if ($conn->connect_error) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['erro' => 'Erro ao ligar ao servidor MySQL: ' . $conn->connect_error], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $dbName = DB_NAME;
    $conn->query("CREATE DATABASE IF NOT EXISTS `$dbName` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $conn->select_db($dbName);
    $conn->set_charset('utf8mb4');

    // Inicia sessão com cookies seguros
    if (session_status() === PHP_SESSION_NONE) {
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'domain' => '',
            'secure' => isset($_SERVER['HTTPS']),
            'httponly' => true,
            'samesite' => 'Lax'
        ]);
        session_start();
    }

    // Auto-setup da base de dados e sementes
    if (empty($_SESSION['db_schema_verified'])) {
        verifyDatabaseSchema($conn);
        $_SESSION['db_schema_verified'] = true;
    }

    return $conn;
}

function jsonResponse($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function verifyDatabaseSchema($conn) {
    $sqlFile = __DIR__ . '/database.sql';
    if (!file_exists($sqlFile)) {
        return;
    }

    $sql = file_get_contents($sqlFile);

    // Executa as múltiplas instruções SQL do ficheiro
    if ($conn->multi_query($sql)) {
        // Limpa os resultados acumulados da multi-query para libertar a ligação
        do {
            if ($result = $conn->store_result()) {
                $result->free();
            }
        } while ($conn->next_result());
    } else {
        error_log("Erro ao inicializar base de dados a partir do SQL: " . $conn->error);
    }
}
