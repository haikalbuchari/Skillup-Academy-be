-- Jalankan file ini pada database Skillup Academy yang sudah berisi tabel utama.
-- Tabel aplikasi memakai awalan app_ agar tidak menghapus/mengubah tabel UAS yang sudah ada.

CREATE TABLE IF NOT EXISTS app_users (
  id BIGSERIAL PRIMARY KEY,
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('mahasiswa', 'tentor')),
  mentor_id VARCHAR(50),
  dibuat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT app_tentor_mentor_id_check
    CHECK ((role = 'mahasiswa' AND mentor_id IS NULL) OR (role = 'tentor' AND mentor_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS app_pendaftaran_kelas (
  id BIGSERIAL PRIMARY KEY,
  kode VARCHAR(80) NOT NULL UNIQUE,
  dibuat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  no_hp VARCHAR(30) NOT NULL,
  id_kelas INTEGER NOT NULL CHECK (id_kelas BETWEEN 1 AND 12),
  nama_kelas VARCHAR(255) NOT NULL DEFAULT '',
  metode VARCHAR(30) NOT NULL CHECK (metode IN ('transfer-bank', 'e-wallet', 'qris')),
  catatan TEXT NOT NULL DEFAULT '',
  total_bayar INTEGER NOT NULL DEFAULT 0 CHECK (total_bayar >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'menunggu'
    CHECK (status IN ('menunggu', 'diterima', 'ditolak'))
);

CREATE INDEX IF NOT EXISTS idx_app_pendaftaran_kelas_email
  ON app_pendaftaran_kelas (lower(email));
CREATE INDEX IF NOT EXISTS idx_app_pendaftaran_kelas_id_kelas
  ON app_pendaftaran_kelas (id_kelas);

CREATE TABLE IF NOT EXISTS app_pendaftaran_mentor (
  id BIGSERIAL PRIMARY KEY,
  kode VARCHAR(80) NOT NULL UNIQUE,
  dibuat TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  nama VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  no_hp VARCHAR(30) NOT NULL,
  bidang VARCHAR(150) NOT NULL,
  id_kategori VARCHAR(80) NOT NULL,
  nama_kategori VARCHAR(150) NOT NULL DEFAULT '',
  pengalaman TEXT NOT NULL,
  portofolio TEXT NOT NULL,
  alasan TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'baru'
    CHECK (status IN ('baru', 'diterima', 'ditolak'))
);

CREATE INDEX IF NOT EXISTS idx_app_pendaftaran_mentor_email
  ON app_pendaftaran_mentor (lower(email));
