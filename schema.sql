CREATE DATABASE IF NOT EXISTS pendakian_db;
USE pendakian_db;

-- Registered users (password column stores a bcrypt hash, never plain text)
  CREATE TABLE user (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','user') NOT NULL DEFAULT 'user'
) ENGINE=InnoDB;

-- Master table for mountains (shared by all users)
CREATE TABLE gunung (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  provinsi VARCHAR(100),
  ketinggian_mdpl INT,
  kesulitan ENUM('mudah','sedang','sulit') DEFAULT 'sedang'
) ENGINE=InnoDB;

-- Trails belong to a mountain
CREATE TABLE jalur (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_gunung INT NOT NULL,
  nama_jalur VARCHAR(100) NOT NULL,
  jarak_km DECIMAL(5,2),
  FOREIGN KEY (id_gunung) REFERENCES gunung(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Each hike belongs to one user and one trail
-- RESTRICT on id_jalur: a trail that is already used by a hike cannot be deleted
CREATE TABLE pendakian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_user INT NOT NULL,
  id_jalur INT NOT NULL,
  tgl_naik DATE NOT NULL,
  tgl_turun DATE,
  jumlah_peserta INT,
  catatan TEXT,
  FOREIGN KEY (id_user) REFERENCES user(id) ON DELETE CASCADE,
  FOREIGN KEY (id_jalur) REFERENCES jalur(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- Participants of a hike
CREATE TABLE peserta (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_pendakian INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  kontak VARCHAR(50),
  FOREIGN KEY (id_pendakian) REFERENCES pendakian(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE perlengkapan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  id_pendakian INT NOT NULL,
  nama_barang VARCHAR(100) NOT NULL,
  jumlah INT NOT NULL DEFAULT 1,
  sudah_dibawa TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (id_pendakian) REFERENCES pendakian(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- Seed data (optional) ----------
INSERT INTO gunung (nama, provinsi, ketinggian_mdpl, kesulitan) VALUES
  ('Gede',      'Jawa Barat',  2958, 'sedang'),
  ('Pangrango', 'Jawa Barat',  3019, 'sedang'),
  ('Papandayan','Jawa Barat',  2665, 'mudah'),
  ('Ciremai',   'Jawa Barat',  3078, 'sulit'),
  ('Prau',      'Jawa Tengah', 2565, 'mudah'),
  ('Merbabu',   'Jawa Tengah', 3145, 'sedang'),
  ('Semeru',    'Jawa Timur',  3676, 'sulit'),
  ('Rinjani',   'NTB',         3726, 'sulit');

-- jarak_km is left empty on purpose: fill it in from your own trail data
INSERT INTO jalur (id_gunung, nama_jalur)
SELECT g.id, t.nama_jalur
FROM gunung g
JOIN (
  SELECT 'Gede' AS gunung, 'Cibodas' AS nama_jalur
  UNION ALL SELECT 'Gede', 'Gunung Putri'
  UNION ALL SELECT 'Gede', 'Salabintana'
  UNION ALL SELECT 'Pangrango', 'Cibodas'
  UNION ALL SELECT 'Papandayan', 'Camp David'
  UNION ALL SELECT 'Ciremai', 'Linggarjati'
  UNION ALL SELECT 'Ciremai', 'Apuy'
  UNION ALL SELECT 'Ciremai', 'Palutungan'
  UNION ALL SELECT 'Prau', 'Patak Banteng'
  UNION ALL SELECT 'Prau', 'Dieng Kulon'
  UNION ALL SELECT 'Merbabu', 'Selo'
  UNION ALL SELECT 'Merbabu', 'Suwanting'
  UNION ALL SELECT 'Merbabu', 'Wekas'
  UNION ALL SELECT 'Semeru', 'Ranu Pani'
  UNION ALL SELECT 'Rinjani', 'Sembalun'
  UNION ALL SELECT 'Rinjani', 'Senaru'
) t ON t.gunung = g.nama;
