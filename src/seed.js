const fs = require('fs');
const path = require('path');
const { uuidv7 } = require('uuidv7');
const repo = require('./repo/profiles');
const { ageGroup } = require('./services/classify');
const { getCountryName, lookupCountry } = require('./services/countries');

function defaultSeedPath() {
  return path.join(__dirname, '..', 'data', 'profiles_2026.json');
}

function numberField(value, fieldName) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return parsed;
}

function integerField(value, fieldName) {
  const parsed = numberField(value, fieldName);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid ${fieldName}`);
  }
  return parsed;
}

function resolveCountry(record) {
  const codeSource = record.country_id ?? record.countryId ?? record.country_code ?? record.countryCode;
  const nameSource = record.country_name ?? record.countryName ?? record.country;

  const byCode = lookupCountry(String(codeSource || ''));
  const byName = lookupCountry(String(nameSource || ''));

  if (!byCode && !byName) {
    throw new Error('Invalid country');
  }
  if (byCode && byName && byCode.code !== byName.code) {
    throw new Error('Conflicting country values');
  }

  const resolved = byCode || byName;
  return {
    country_id: resolved.code,
    country_name: byName?.name || getCountryName(resolved.code) || resolved.name,
  };
}

function normalizeRecord(record) {
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const gender = typeof record.gender === 'string' ? record.gender.trim().toLowerCase() : '';
  if (!name) throw new Error('Invalid name');
  if (!['male', 'female'].includes(gender)) throw new Error('Invalid gender');

  const age = integerField(record.age, 'age');
  const genderProbability = numberField(record.gender_probability ?? record.genderProbability, 'gender_probability');
  const countryProbability = numberField(
    record.country_probability ?? record.countryProbability,
    'country_probability'
  );

  if (genderProbability < 0 || genderProbability > 1) throw new Error('Invalid gender_probability');
  if (countryProbability < 0 || countryProbability > 1) throw new Error('Invalid country_probability');

  const country = resolveCountry(record);

  return {
    id: uuidv7(),
    name,
    gender,
    gender_probability: genderProbability,
    age,
    age_group: ageGroup(age),
    country_id: country.country_id,
    country_name: country.country_name,
    country_probability: countryProbability,
  };
}

function readSeedFile(filePath = defaultSeedPath()) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Seed file not found at ${filePath}`);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw);
  const records = Array.isArray(parsed) ? parsed : parsed?.profiles;
  if (!Array.isArray(records)) {
    throw new Error('Seed file must contain an array of profiles');
  }
  return records;
}

async function runSeed({ filePath = defaultSeedPath(), profilesRepo = repo } = {}) {
  const records = readSeedFile(filePath).map(normalizeRecord);
  return profilesRepo.insertSeedRecords(records, { preferDirect: true });
}

if (require.main === module) {
  runSeed().then((result) => {
    console.log(`[seed] inserted=${result.inserted} total=${result.total}`);
    process.exit(0);
  }).catch((err) => {
    console.error('[seed] error:', err.message);
    process.exit(1);
  });
}

module.exports = {
  defaultSeedPath,
  normalizeRecord,
  readSeedFile,
  runSeed,
};
