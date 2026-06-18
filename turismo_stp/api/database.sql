-- Base de dados: `turismo`
CREATE DATABASE IF NOT EXISTS `turismo` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `turismo`;

-- Tabela: `categoria`
CREATE TABLE IF NOT EXISTS `categoria` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nome` VARCHAR(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela: `local`
CREATE TABLE IF NOT EXISTS `local` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nome` VARCHAR(150) NOT NULL,
    `descricao` TEXT,
    `distrito` VARCHAR(100) DEFAULT NULL,
    `categoria_id` INT NOT NULL,
    `imagem` VARCHAR(255) DEFAULT NULL,
    `imagens_json` TEXT,
    `subtitulo` VARCHAR(150) DEFAULT NULL,
    `preco` VARCHAR(50) DEFAULT NULL,
    `extras_json` TEXT,
    `pos_x` INT DEFAULT NULL,
    `pos_y` INT DEFAULT NULL,
    `latitude` DECIMAL(10,6) DEFAULT NULL,
    `longitude` DECIMAL(10,6) DEFAULT NULL,
    `mostrar_slider` TINYINT(1) NOT NULL DEFAULT '0',
    FOREIGN KEY (`categoria_id`) REFERENCES `categoria` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela: `utilizador`
CREATE TABLE IF NOT EXISTS `utilizador` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nome` VARCHAR(100) NOT NULL,
    `email` VARCHAR(150) NOT NULL UNIQUE,
    `senha_hash` VARCHAR(255) NOT NULL,
    `e_admin` TINYINT(1) NOT NULL DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela: `favorito`
CREATE TABLE IF NOT EXISTS `favorito` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `utilizador_id` INT NOT NULL,
    `local_id` INT NOT NULL,
    UNIQUE KEY `unique_fav` (`utilizador_id`,`local_id`),
    FOREIGN KEY (`utilizador_id`) REFERENCES `utilizador` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`local_id`) REFERENCES `local` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela: `avaliacao`
CREATE TABLE IF NOT EXISTS `avaliacao` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `nota` INT DEFAULT NULL CHECK (`nota` BETWEEN 1 AND 5),
    `comentario` TEXT,
    `utilizador_id` INT NOT NULL,
    `local_id` INT NOT NULL,
    UNIQUE KEY `unique_rev` (`utilizador_id`,`local_id`),
    FOREIGN KEY (`utilizador_id`) REFERENCES `utilizador` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`local_id`) REFERENCES `local` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela: `conteudo`
CREATE TABLE IF NOT EXISTS `conteudo` (
    `chave` VARCHAR(80) PRIMARY KEY,
    `valor` TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Dados iniciais (Seeds)
INSERT IGNORE INTO `categoria` (`id`, `nome`) VALUES
(1, 'Pontos Turísticos'),
(2, 'Hotéis'),
(3, 'Natureza'),
(4, 'Cultura');

INSERT IGNORE INTO `local` (`id`, `nome`, `descricao`, `distrito`, `categoria_id`, `imagem`, `subtitulo`, `preco`, `extras_json`, `pos_x`, `pos_y`, `latitude`, `longitude`, `mostrar_slider`) VALUES
(1, 'Praia Jalé', 'A Praia Jalé é uma famosa praia tropical agradável e isolada, conhecida principalmente como um santuário para a desova de tartarugas marinhas.', 'São Tomé', 1, 'imagens/praia.jpg', 'Santuário de Tartarugas', NULL, '[\"Areia dourada\",\"Águas cristalinas\"]', 45, 70, 0.018000, 6.527000, 1),
(2, 'Pico Cão Grande', 'Formação vulcânica icónica em forma de agulha no Parque Natural Ôbo. Um dos maiores ícones do país.', 'São Tomé', 1, 'imagens/pico.jpg', 'Formação Vulcânica Icónica', NULL, '[\"Trilhos\",\"Paisagens\"]', 50, 35, 0.116667, 6.566667, 1),
(3, 'Roça São João', 'Herança colonial transformada em experiência cultural e gastronómica.', 'São Tomé', 4, 'imagens/roça.jpg', 'Herança Colonial', NULL, '[\"Cultura\",\"Gastronomia\"]', 60, 55, 0.134170, 6.649440, 0),
(4, 'Lagoa Azul', 'Piscina natural de águas cristalinas e azul-turquesa, ideal para mergulho e snorkeling.', 'São Tomé', 3, 'imagens/lagoa.jpg', 'Águas Cristalinas', NULL, '[\"Snorkeling\",\"Mergulho\"]', 30, 45, 0.406111, 6.610000, 0),
(5, 'Boca do Inferno', 'Penhasco dramático onde as ondas criam um espetáculo natural impressionante.', 'São Tomé', 3, 'imagens/boca.jpg', 'Penhasco Dramático', NULL, '[\"Miradouro\",\"Fotografia\"]', 25, 25, 0.222000, 6.735000, 0),
(6, 'Omali São Tomé', 'Hotel premium com vista para o mar, piscina e restaurante.', 'São Tomé', 2, 'imagens/omali.jpg', 'Premium', '214$/noite', '[\"Wi-Fi\",\"Piscina\",\"Restaurante\",\"Transfer\"]', 55, 20, 0.378000, 6.712000, 0),
(7, 'Pestana São Tomé', 'Resort 5 estrelas com piscina, ginásio e spa.', 'São Tomé', 2, 'imagens/pestana.jpg', '5 Estrelas', '150$/noite', '[\"Wi-Fi\",\"Piscina\",\"Restaurante\",\"Ginásio\"]', 70, 40, 0.332543, 6.741508, 0),
(8, 'Hotel Praia', 'Boa relação qualidade/preço, com piscina e restaurante.', 'São Tomé', 2, 'imagens/hotelpraia.jpg', 'Económico', '80$/noite', '[\"Wi-Fi\",\"Piscina\",\"Restaurante\"]', 40, 60, 0.379000, 6.712000, 0),
(9, 'Club Santana Beach & Resort', 'Resort com praia privada e atividades aquáticas.', 'Santana', 2, 'imagens/clubsantana.jpg', 'Resort', '100$/noite', '[\"Wi-Fi\",\"Piscina\",\"Praia Privada\"]', 65, 65, 0.259000, 6.746000, 0);

INSERT IGNORE INTO `conteudo` (`chave`, `valor`) VALUES
('hero_title', 'Descubra São Tomé e Príncipe'),
('hero_title_en', 'Discover São Tomé and Príncipe'),
('hero_subtitle', 'Um paraíso tropical no coração do Atlântico'),
('hero_subtitle_en', 'A tropical paradise in the heart of the Atlantic'),
('historia_title', 'Um Pouco da História'),
('historia_title_en', 'A Brief History'),
('historia_p1', 'São Tomé e Príncipe é um pequeno país insular localizado no Golfo da Guiné, na costa da África Central. Descoberto por navegadores portugueses no século XV, tornou-se uma importante colónia para a produção de açúcar, cacau e café.'),
('historia_p1_en', 'São Tomé and Príncipe is a small island nation located in the Gulf of Guinea, off the coast of Central Africa. Discovered by Portuguese navigators in the 15th century, it became an important colony for sugar, cocoa and coffee production.'),
('historia_p2', 'A independência foi conquistada em 12 de julho de 1975, marcando o início de uma nova era para o país. Hoje, São Tomé e Príncipe é conhecido pela sua biodiversidade única, praias paradisíacas e cultura vibrante.'),
('historia_p2_en', 'Independence was achieved on July 12, 1975, marking the start of a new era for the country. Today, São Tomé and Príncipe is renowned for its unique biodiversity, paradise beaches, and vibrant culture.'),
('footer_title', 'Turismo São Tomé e Príncipe'),
('footer_title_en', 'Tourism São Tomé and Príncipe'),
('footer_subtitle', 'Descubra o paraíso tropical no coração do Atlântico'),
('footer_subtitle_en', 'Discover the tropical paradise in the heart of the Atlantic'),
('footer_email', 'info@turismostp.com'),
('footer_phone', '+239 222 1234');

-- Administrador padrão
INSERT IGNORE INTO `utilizador` (`nome`, `email`, `senha_hash`, `e_admin`) VALUES
('Administrador', 'admin@turismostp.com', '$2y$10$XOgSH/0istmBVcTqQqPXcOplmCfC13gICf3Tmi7NHF8wy/YvxVVUi', 1);
