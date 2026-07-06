import pg from 'pg';

/**
 * PostgreSQL connection pool.
 */
const pool = new pg.Pool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               Number(process.env.DB_PORT) || 5432,
  user:               process.env.DB_USER     || 'postgres',
  password:           process.env.DB_PASS     || '',
  database:           process.env.DB_NAME     || 'cloudstorage',
  max:                10,
});

/**
 * Test the DB connection and log the result.
 * Called once at server startup.
 */
export async function testConnection() {
  let client;
  try {
    client = await pool.connect();
    const { rows } = await client.query('SELECT VERSION() AS version');
    console.log(`✅ PostgreSQL connected → ${process.env.DB_HOST}:${process.env.DB_PORT || 5432}/${process.env.DB_NAME}`);
    console.log(`   ${rows[0].version}`);
    return true;
  } catch (err) {
    console.error('❌ PostgreSQL connection failed:', err.message);
    console.error('   Check DB_HOST / DB_PORT / DB_USER / DB_PASS / DB_NAME in .env');
    return false;
  } finally {
    if (client) client.release();
  }
}

export default pool;
