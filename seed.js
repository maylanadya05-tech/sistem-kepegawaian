const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function main() {
  // 1. Baca berkas .env.local secara manual untuk mendapatkan kredensial
  const envPath = path.join(__dirname, '.env.local');
  if (!fs.existsSync(envPath)) {
    console.error('.env.local tidak ditemukan. Pastikan file tersebut ada.');
    process.exit(1);
  }

  const envContent = fs.readFileSync(envPath, 'utf8');
  const env = {};
  envContent.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const key = trimmed.substring(0, eqIdx).trim();
      const val = trimmed.substring(eqIdx + 1).trim();
      env[key] = val;
    }
  });

  const dbHost = env.DB_HOST || 'localhost';
  const dbPort = Number(env.DB_PORT) || 3306;
  const dbUser = env.DB_USER || 'root';
  const dbPass = env.DB_PASSWORD || '';
  const dbName = env.DB_NAME || 'sistem_kepegawaian';

  console.log(`Menghubungkan ke MySQL di ${dbHost}:${dbPort} sebagai ${dbUser}...`);

  // 2. Konek ke MySQL tanpa menunjuk database (karena database mungkin belum ada)
  const connection = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPass,
  });

  // 3. Buat database jika belum ada
  console.log(`Membuat database '${dbName}' jika belum ada...`);
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  
  // Pilih database
  await connection.query(`USE \`${dbName}\``);
  console.log(`Database '${dbName}' berhasil diaktifkan.`);

  // 4. Baca berkas schema.sql
  const schemaPath = path.join(__dirname, 'schema.sql');
  if (!fs.existsSync(schemaPath)) {
    console.error('schema.sql tidak ditemukan.');
    process.exit(1);
  }
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  // Bersihkan komentar dan bagi berdasarkan karakter semicolon (;)
  // Catatan: Ini membagi perintah SQL satu per satu agar mysql2 dapat mengeksekusinya dengan benar
  const queries = schemaSql
    .split(';')
    .map(q => q.trim())
    .filter(q => {
      // Hilangkan query kosong dan hilangkan baris komentar
      return q.length > 0 && !q.startsWith('USE') && !q.startsWith('CREATE DATABASE');
    });

  console.log(`Mengeksekusi ${queries.length} perintah SQL dari schema.sql...`);

  for (let q of queries) {
    try {
      // Hapus baris komentar di dalam query jika ada
      const cleanedQuery = q
        .split('\n')
        .filter(line => !line.trim().startsWith('--'))
        .join('\n')
        .trim();

      if (cleanedQuery) {
        await connection.query(cleanedQuery);
      }
    } catch (err) {
      console.warn(`Peringatan saat menjalankan query: ${err.message}`);
    }
  }

  console.log('\nStruktur database dan akun default berhasil ditambahkan dengan sukses!');
  await connection.end();
}

main().catch((err) => {
  console.error('Terjadi kesalahan saat menjalankan seed script:', err.message);
  process.exit(1);
});
