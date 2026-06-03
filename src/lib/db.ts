import mysql from 'mysql2/promise';

// Aktifkan SSL bila DB_SSL=true (wajib untuk MySQL cloud seperti Aiven / TiDB Cloud).
// rejectUnauthorized=false agar tetap terhubung tanpa perlu meng-upload file CA.
const ssl =
  process.env.DB_SSL === 'true'
    ? { rejectUnauthorized: false }
    : undefined;

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'sistem_kepegawaian',
  ssl,
  waitForConnections: true,
  // Di lingkungan serverless (Vercel) sebaiknya kecil agar tidak menghabiskan
  // kuota koneksi database gratis. Bisa diatur lewat env DB_CONNECTION_LIMIT.
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 5,
  queueLimit: 0,
});

export default pool;

// Helper function to query the database
export async function query<T = any>(sql: string, params?: any[]): Promise<T> {
  const [results] = await pool.execute(sql, params);
  return results as T;
}
