const { getPool, query } = require('../db');
const { toIsoUtc } = require('../lib/time');

const SORT_COLUMN_MAP = {
  age: 'age',
  created_at: 'created_at',
  gender_probability: 'gender_probability',
};

function serialize(row) {
  return {
    id: row.id,
    name: row.name,
    gender: row.gender,
    gender_probability: Number(row.gender_probability),
    age: Number(row.age),
    age_group: row.age_group,
    country_id: row.country_id,
    country_name: row.country_name,
    country_probability: Number(row.country_probability),
    created_at: toIsoUtc(row.created_at),
  };
}

function buildWhereClause(filters) {
  const conditions = [];
  const params = [];

  if (filters.gender) {
    params.push(filters.gender);
    conditions.push(`gender = $${params.length}`);
  }
  if (filters.age_group) {
    params.push(filters.age_group);
    conditions.push(`age_group = $${params.length}`);
  }
  if (filters.country_id) {
    params.push(filters.country_id);
    conditions.push(`country_id = $${params.length}`);
  }
  if (filters.min_age !== undefined) {
    params.push(filters.min_age);
    conditions.push(`age >= $${params.length}`);
  }
  if (filters.max_age !== undefined) {
    params.push(filters.max_age);
    conditions.push(`age <= $${params.length}`);
  }
  if (filters.min_gender_probability !== undefined) {
    params.push(filters.min_gender_probability);
    conditions.push(`gender_probability >= $${params.length}`);
  }
  if (filters.min_country_probability !== undefined) {
    params.push(filters.min_country_probability);
    conditions.push(`country_probability >= $${params.length}`);
  }

  return {
    where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

async function list(filters) {
  const { where, params } = buildWhereClause(filters);
  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM profiles ${where}`,
    params
  );
  const total = Number(countResult.rows[0].total);

  const sortColumn = SORT_COLUMN_MAP[filters.sort_by];
  const page = filters.page;
  const limit = filters.limit;
  const offset = (page - 1) * limit;
  const listParams = params.concat([limit, offset]);
  const limitIndex = params.length + 1;
  const offsetIndex = params.length + 2;

  const listSql = `
    SELECT *
    FROM profiles
    ${where}
    ORDER BY ${sortColumn} ${filters.order.toUpperCase()}, id ASC
    LIMIT $${limitIndex}
    OFFSET $${offsetIndex}
  `;

  const result = await query(listSql, listParams);
  return {
    page,
    limit,
    total,
    data: result.rows.map(serialize),
  };
}

async function insertSeedRecords(records, options = {}) {
  const pool = getPool(options);
  const client = await pool.connect();
  let inserted = 0;

  try {
    await client.query('BEGIN');
    for (const record of records) {
      const result = await client.query(
        `
          INSERT INTO profiles
            (id, name, gender, gender_probability, age, age_group, country_id, country_name, country_probability)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
          ON CONFLICT (name) DO NOTHING
        `,
        [
          record.id,
          record.name,
          record.gender,
          record.gender_probability,
          record.age,
          record.age_group,
          record.country_id,
          record.country_name,
          record.country_probability,
        ]
      );
      inserted += result.rowCount;
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }

  const totalResult = await query('SELECT COUNT(*)::int AS total FROM profiles', [], options);
  return {
    inserted,
    total: Number(totalResult.rows[0].total),
  };
}

module.exports = {
  insertSeedRecords,
  list,
  serialize,
};
