const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createMemoryRepo } = require('./helpers/memoryRepo');
const { normalizeRecord, readSeedFile, runSeed } = require('../src/seed');

test('readSeedFile fails clearly when the file is missing', () => {
  assert.throws(
    () => readSeedFile(path.join(os.tmpdir(), 'missing-profiles-file.json')),
    /Seed file not found/
  );
});

test('normalizeRecord trims, lowercases, derives age_group, and resolves country', () => {
  const record = normalizeRecord({
    name: '  Ada Lovelace  ',
    gender: 'FEMALE',
    gender_probability: '0.99',
    age: 17,
    country_name: 'Kenya',
    country_probability: '0.91',
  });

  assert.equal(record.name, 'Ada Lovelace');
  assert.equal(record.gender, 'female');
  assert.equal(record.age_group, 'teenager');
  assert.equal(record.country_id, 'KE');
  assert.equal(record.country_name, 'Kenya');
});

test('runSeed is idempotent against duplicate names', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'iqe-seed-'));
  const filePath = path.join(tmpDir, 'profiles.json');
  const repo = createMemoryRepo();

  fs.writeFileSync(filePath, JSON.stringify([
    {
      name: '  Ada Lovelace  ',
      gender: 'FEMALE',
      gender_probability: 0.99,
      age: 36,
      country_id: 'ng',
      country_probability: 0.85,
    },
    {
      name: 'Ken Adams',
      gender: 'male',
      gender_probability: 0.75,
      age: 17,
      country_name: 'Kenya',
      country_probability: 0.91,
    },
  ], null, 2));

  const first = await runSeed({ filePath, profilesRepo: repo });
  const second = await runSeed({ filePath, profilesRepo: repo });

  assert.deepEqual(first, { inserted: 2, total: 2 });
  assert.deepEqual(second, { inserted: 0, total: 2 });

  const ada = repo.getByName('Ada Lovelace');
  assert.equal(ada.gender, 'female');
  assert.equal(ada.country_id, 'NG');
  assert.equal(ada.age_group, 'adult');
});

