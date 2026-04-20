const { toIsoUtc } = require('../../src/lib/time');

function createMemoryRepo(initialRecords = []) {
  const rows = new Map();

  function clone(row) {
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

  function insert(record) {
    if (rows.has(record.name)) return false;
    const stored = {
      ...record,
      created_at: record.created_at || toIsoUtc(new Date()),
    };
    rows.set(stored.name, stored);
    return true;
  }

  for (const record of initialRecords) {
    insert(record);
  }

  return {
    async list(query) {
      let data = Array.from(rows.values()).map(clone);

      if (query.gender) {
        data = data.filter((row) => row.gender === query.gender);
      }
      if (query.age_group) {
        data = data.filter((row) => row.age_group === query.age_group);
      }
      if (query.country_id) {
        data = data.filter((row) => row.country_id === query.country_id);
      }
      if (query.min_age !== undefined) {
        data = data.filter((row) => row.age >= query.min_age);
      }
      if (query.max_age !== undefined) {
        data = data.filter((row) => row.age <= query.max_age);
      }
      if (query.min_gender_probability !== undefined) {
        data = data.filter((row) => row.gender_probability >= query.min_gender_probability);
      }
      if (query.min_country_probability !== undefined) {
        data = data.filter((row) => row.country_probability >= query.min_country_probability);
      }

      data.sort((left, right) => {
        const leftValue = left[query.sort_by];
        const rightValue = right[query.sort_by];
        if (leftValue < rightValue) return query.order === 'asc' ? -1 : 1;
        if (leftValue > rightValue) return query.order === 'asc' ? 1 : -1;
        return left.id.localeCompare(right.id);
      });

      const total = data.length;
      const offset = (query.page - 1) * query.limit;
      const paged = data.slice(offset, offset + query.limit);

      return {
        page: query.page,
        limit: query.limit,
        total,
        data: paged,
      };
    },

    async insertSeedRecords(records) {
      let inserted = 0;
      for (const record of records) {
        if (insert(record)) inserted += 1;
      }
      return {
        inserted,
        total: rows.size,
      };
    },

    getByName(name) {
      const row = rows.get(name);
      return row ? clone(row) : null;
    },

    size() {
      return rows.size;
    },
  };
}

module.exports = { createMemoryRepo };

