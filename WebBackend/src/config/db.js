import mysql from 'mysql2/promise';

/**
 * MySQL connection pool.
 * Uses mysql2/promise so all queries return Promises naturally.
 * connectionLimit keeps a pool of reusable connections rather than
 * opening a new TCP connection per request.
 */
const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               Number(process.env.DB_PORT) || 3306,
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASS     || '',
  database:           process.env.DB_NAME     || 'cloudstorage',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           'Z',           // store/retrieve as UTC
  decimalNumbers:     true,
});

/**
 * Test the DB connection and log the result.
 * Called once at server startup.
 */
export async function testConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    const [[{ version }]] = await conn.query('SELECT VERSION() AS version');
    console.log(`✅ MySQL connected → ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME} (v${version})`);
    return true;
  } catch (err) {
    console.error('❌ MySQL connection failed:', err.message);
    console.error('   Check DB_HOST / DB_PORT / DB_USER / DB_PASS / DB_NAME in .env');
    return false;
  } finally {
    if (conn) conn.release();
  }
}

export default pool;
