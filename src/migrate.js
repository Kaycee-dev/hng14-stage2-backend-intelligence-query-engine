const fs = require('fs');
const path = require('path');
const { getPool } = require('./db');

async function runMigrations() {
  const pool = getPool({ preferDirect: true });
  const dir = path.join(__dirname, '..', 'migrations');
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.sql')).sort();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    console.log(`[migrate] applying ${file}`);
    await pool.query(sql);
  }

  console.log('[migrate] done');
}

if (require.main === module) {
  runMigrations().then(() => process.exit(0)).catch((err) => {
    console.error('[migrate] error:', err.message);
    process.exit(1);
  });
}

module.exports = { runMigrations };
