ALTER TABLE usuarios
  MODIFY papel ENUM('administrador', 'sindico', 'porteiro', 'morador') NOT NULL;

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
