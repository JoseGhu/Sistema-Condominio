import mysql from 'mysql2/promise';
import 'dotenv/config';

export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'condominio',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'condominio_db',
  dateStrings: ['DATE'],
  decimalNumbers: true,
  connectionLimit: 10,
  queueLimit: 50,
  connectTimeout: 5000,
});

export async function testConnection() {
  await pool.query('SELECT 1');
}
