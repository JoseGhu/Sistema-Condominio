CREATE TABLE IF NOT EXISTS usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  senha VARCHAR(255) NOT NULL,
  papel ENUM('administrador', 'sindico', 'porteiro', 'morador') NOT NULL,
  status ENUM('ativo', 'inativo') NOT NULL DEFAULT 'ativo',
  ultimo_acesso DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS blocos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  descricao VARCHAR(500) NULL,
  total_andares SMALLINT UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS apartamentos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  numero VARCHAR(30) NOT NULL,
  bloco_id INT UNSIGNED NOT NULL,
  tipo ENUM('1_quarto','2_quartos','3_quartos','cobertura','studio') NOT NULL,
  status ENUM('livre','ocupado','em_reforma') NOT NULL DEFAULT 'livre',
  area_m2 DECIMAL(10,2) NULL,
  UNIQUE KEY uq_apartamentos_bloco_numero (bloco_id, numero),
  FOREIGN KEY (bloco_id) REFERENCES blocos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS moradores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  cpf VARCHAR(14) NOT NULL UNIQUE,
  telefone VARCHAR(30) NULL,
  email VARCHAR(254) NULL UNIQUE,
  apartamento_id INT UNSIGNED NULL,
  status ENUM('ativo','inativo') NOT NULL DEFAULT 'ativo',
  data_entrada DATE NULL,
  data_saida DATE NULL,
  KEY idx_moradores_apartamento_status (apartamento_id, status),
  FOREIGN KEY (apartamento_id) REFERENCES apartamentos(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS morador_fotos (
  morador_id INT UNSIGNED PRIMARY KEY,
  imagem MEDIUMBLOB NOT NULL,
  FOREIGN KEY (morador_id) REFERENCES moradores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS encomendas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  morador_id INT UNSIGNED NULL,
  destinatario VARCHAR(150) NOT NULL,
  apartamento VARCHAR(30) NULL,
  bloco VARCHAR(100) NULL,
  loja VARCHAR(150) NOT NULL,
  recebido_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  recebido_por_id INT UNSIGNED NULL,
  recebido_por_nome VARCHAR(150) NOT NULL,
  FOREIGN KEY (morador_id) REFERENCES moradores(id) ON DELETE SET NULL,
  FOREIGN KEY (recebido_por_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS morador_acessos (
  morador_id INT UNSIGNED PRIMARY KEY,
  usuario_id INT UNSIGNED NOT NULL UNIQUE,
  FOREIGN KEY (morador_id) REFERENCES moradores(id) ON DELETE CASCADE,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS visitas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  morador_id INT UNSIGNED NOT NULL,
  visitante VARCHAR(150) NOT NULL,
  codigo CHAR(12) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  inicio DATETIME NOT NULL,
  fim DATETIME NOT NULL,
  cancelada BOOLEAN NOT NULL DEFAULT FALSE,
  KEY idx_visitas_morador (morador_id, id),
  FOREIGN KEY (morador_id) REFERENCES moradores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
