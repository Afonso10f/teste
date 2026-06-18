<?php
require_once __DIR__ . '/db.php';

$conn = getConnection();

$adminEmail = 'admin@turismostp.com';
$adminName = 'Administrador';
$newPassword = 'admin';
$adminPasswordHash = password_hash($newPassword, PASSWORD_DEFAULT);

// Verifica se o utilizador já existe
$res = $conn->query("SELECT id FROM utilizador WHERE email='$adminEmail' LIMIT 1");

if ($res && $res->num_rows > 0) {
    // Se já existe, atualiza a palavra-passe e garante que é admin
    $stmt = $conn->prepare("UPDATE utilizador SET nome=?, senha_hash=?, e_admin=1 WHERE email=?");
    $stmt->bind_param("sss", $adminName, $adminPasswordHash, $adminEmail);
    $stmt->execute();
    $stmt->close();
    echo "<h1>Sucesso!</h1><p>A conta de administrador com o e-mail <strong>$adminEmail</strong> foi atualizada. A nova palavra-passe é <strong>$newPassword</strong>.</p>";
} else {
    // Se não existe, cria
    $stmt = $conn->prepare("INSERT INTO utilizador (nome, email, senha_hash, e_admin) VALUES (?, ?, ?, 1)");
    $stmt->bind_param("sss", $adminName, $adminEmail, $adminPasswordHash);
    $stmt->execute();
    $stmt->close();
    echo "<h1>Sucesso!</h1><p>A conta de administrador com o e-mail <strong>$adminEmail</strong> foi criada. A palavra-passe é <strong>$newPassword</strong>.</p>";
}

// Listar todos os administradores na base de dados para ajudar o utilizador
$resAdmins = $conn->query("SELECT nome, email FROM utilizador WHERE e_admin=1");
if ($resAdmins && $resAdmins->num_rows > 0) {
    echo "<h3>Administradores registados:</h3><ul>";
    while ($row = $resAdmins->fetch_assoc()) {
        echo "<li><strong>" . htmlspecialchars($row['nome']) . "</strong> (" . htmlspecialchars($row['email']) . ")</li>";
    }
    echo "</ul>";
}
?>
