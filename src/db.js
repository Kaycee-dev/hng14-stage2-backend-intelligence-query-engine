const { Pool } = require('pg');

const pools = new Map();

function resolveConnectionString({ preferDirect = false } = {}) {
  const connectionString = preferDirect && process.env.DIRECT_URL
    ? process.env.DIRECT_URL
    : process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is not set');
  }

  return connectionString;
}

function resolveSsl(connectionString) {
  if (
    /supabase\.com/i.test(connectionString)
    || /sslmode=require/i.test(connectionString)
    || process.env.PGSSL === 'true'
  ) {
    return { rejectUnauthorized: false };
  }
  return false;
}

function getPool(options = {}) {
  const connectionString = resolveConnectionString(options);
  if (pools.has(connectionString)) {
    return pools.get(connectionString);
  }

  const pool = new Pool({
    connectionString,
    ssl: resolveSsl(connectionString),
  });
  pools.set(connectionString, pool);
  return pool;
}

async function query(text, params, options) {
  return getPool(options).query(text, params);
}

module.exports = { getPool, query, resolveConnectionString, resolveSsl };
