-- SKEMA BASIS DATA SISTEM INFORMASI KEPEGAWAIAN (MySQL)
-- PT HARA SUKSES BERSAMA
-- Import file ini ke phpMyAdmin pada database 'sistem_kepegawaian'

CREATE DATABASE IF NOT EXISTS sistem_kepegawaian;
USE sistem_kepegawaian;

-- 1. Membuat Tabel Pegawai
CREATE TABLE IF NOT EXISTS pegawai (
    id VARCHAR(36) PRIMARY KEY,
    nip VARCHAR(20) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(100) NOT NULL,
    tempat_lahir VARCHAR(50),
    tanggal_lahir DATE,
    jabatan VARCHAR(50),
    divisi VARCHAR(50),
    atasan VARCHAR(100),
    role ENUM('Pegawai', 'HR') DEFAULT 'Pegawai',
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- Menyimpan bcrypt hash
    aktif BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Membuat Tabel Absensi
CREATE TABLE IF NOT EXISTS absensi (
    id VARCHAR(36) PRIMARY KEY,
    pegawai_id VARCHAR(36) NOT NULL,
    tgl_absensi DATE NOT NULL,
    jam_masuk TIME,
    jam_keluar TIME,
    keterangan VARCHAR(50) DEFAULT 'Datang Tepat Waktu',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Membuat Tabel Cuti
CREATE TABLE IF NOT EXISTS cuti (
    id VARCHAR(36) PRIMARY KEY,
    pegawai_id VARCHAR(36) NOT NULL,
    tgl_dibuat DATE NOT NULL,
    awal_cuti DATE NOT NULL,
    akhir_cuti DATE NOT NULL,
    durasi_hari INT NOT NULL,
    alasan TEXT,
    file_attachment TEXT, -- Berkas pendukung cuti (Base64)
    status ENUM('PROCESS', 'APPROVE', 'REJECT') DEFAULT 'PROCESS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Membuat Tabel Izin
CREATE TABLE IF NOT EXISTS izin (
    id VARCHAR(36) PRIMARY KEY,
    pegawai_id VARCHAR(36) NOT NULL,
    tgl_dibuat DATE NOT NULL,
    tgl_izin DATE NOT NULL,
    jenis_izin VARCHAR(50) NOT NULL,
    keterangan TEXT,
    status ENUM('PROCESS', 'APPROVE', 'REJECT') DEFAULT 'PROCESS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Membuat Tabel Reimbursement
CREATE TABLE IF NOT EXISTS reimbursement (
    id VARCHAR(36) PRIMARY KEY,
    pegawai_id VARCHAR(36) NOT NULL,
    tgl_dibuat DATE NOT NULL,
    tgl_kwitansi DATE NOT NULL,
    tipe_klaim ENUM('Obat', 'Rawat Inap/Jalan') NOT NULL,
    total_biaya DECIMAL(12, 2) NOT NULL,
    file_attachment TEXT,
    status ENUM('PROCESS', 'APPROVE', 'REJECT') DEFAULT 'PROCESS',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE
) ENGINE=InnoDB;


-- 6. Membuat Tabel Permintaan Perubahan Identitas
-- Semua perubahan identitas (oleh Pegawai maupun HR) wajib disetujui HRD
CREATE TABLE IF NOT EXISTS perubahan_identitas (
    id VARCHAR(36) PRIMARY KEY,
    pegawai_id VARCHAR(36) NOT NULL,
    tgl_dibuat DATE NOT NULL,
    perubahan TEXT NOT NULL, -- JSON: daftar field { label, old, new }
    catatan TEXT, -- Alasan / keterangan pengajuan
    status ENUM('PROCESS', 'APPROVE', 'REJECT') DEFAULT 'PROCESS',
    reviewed_by VARCHAR(36) NULL,
    reviewed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pegawai_id) REFERENCES pegawai(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES pegawai(id) ON DELETE SET NULL
) ENGINE=InnoDB;


-- SEED DATA PEGAWAI UJI (Optional)
-- Menambahkan data awal untuk Login Pegawai & HRD
-- 1. Akun HRD / Admin (Username: admin | Password: admin123)
INSERT INTO pegawai (id, nip, nama_lengkap, tempat_lahir, tanggal_lahir, jabatan, divisi, role, username, password, aktif)
VALUES (
    '8ca9129d-41a4-4f05-83e9-a3d8b0222a00',
    '11220845',
    'Evita Vilianti',
    'Banjarnegara',
    '2000-03-27',
    'HR Manager',
    'Personalia',
    'HR',
    'admin',
    '$2b$10$OKSM2fepAojsCGaLC0oVI./9j3IRS7pHTwJSSdRmSA3wdgODRFw/.',
    1
) ON DUPLICATE KEY UPDATE nip=nip;

-- 2. Akun Pegawai Biasa (Username: pegawai | Password: pegawai123)
INSERT INTO pegawai (id, nip, nama_lengkap, tempat_lahir, tanggal_lahir, jabatan, divisi, role, username, password, aktif)
VALUES (
    'a53bb09a-41e9-4e08-bfb1-912a2aa77711',
    '11220843',
    'Rohimah Muthmainnah',
    'Bekasi',
    '1998-03-30',
    'Frontend Developer',
    'Engineering',
    'Pegawai',
    'pegawai',
    '$2b$10$JVcGAgBf7B7.I0p269jOCeGwC3apjg.VwxHhCeGSl41X4sWZV0nkq',
    1
) ON DUPLICATE KEY UPDATE nip=nip;
