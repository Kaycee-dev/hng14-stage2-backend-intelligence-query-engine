const { HttpError } = require('./errors');

const LIST_ALLOWED_KEYS = new Set([
  'gender',
  'age_group',
  'country_id',
  'min_age',
  'max_age',
  'min_gender_probability',
  'min_country_probability',
  'sort_by',
  'order',
  'page',
  'limit',
]);

const SEARCH_ALLOWED_KEYS = new Set(['q', 'sort_by', 'order', 'page', 'limit']);

const SORT_BY_VALUES = new Set(['age', 'created_at', 'gender_probability']);
const ORDER_VALUES = new Set(['asc', 'desc']);
const GENDER_VALUES = new Set(['male', 'female']);
const AGE_GROUP_VALUES = new Set(['child', 'teenager', 'adult', 'senior']);

function invalidQuery() {
  return new HttpError(422, 'Invalid query parameters');
}

function missingParameter() {
  return new HttpError(400, 'Missing or empty parameter');
}

function getScalar(raw, key) {
  const value = raw[key];
  if (value === undefined) return undefined;
  if (Array.isArray(value)) throw invalidQuery();
  if (typeof value !== 'string') throw invalidQuery();
  return value.trim();
}

function parsePositiveInt(raw, key, { min = 1, max = Infinity } = {}) {
  const value = getScalar(raw, key);
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw invalidQuery();
  const parsed = Number(value);
  if (parsed < min || parsed > max) throw invalidQuery();
  return parsed;
}

function parseAge(raw, key) {
  const value = getScalar(raw, key);
  if (value === undefined) return undefined;
  if (!/^\d+$/.test(value)) throw invalidQuery();
  return Number(value);
}

function parseProbability(raw, key) {
  const value = getScalar(raw, key);
  if (value === undefined) return undefined;
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(value)) throw invalidQuery();
  return Number(value);
}

function parseChoice(raw, key, allowed, transform = (value) => value) {
  const value = getScalar(raw, key);
  if (value === undefined) return undefined;
  if (value.length === 0) throw invalidQuery();
  const normalized = transform(value);
  if (!allowed.has(normalized)) throw invalidQuery();
  return normalized;
}

function validateAllowedKeys(raw, allowedKeys) {
  for (const key of Object.keys(raw)) {
    if (!allowedKeys.has(key)) throw invalidQuery();
  }
}

function normalizeFilters(raw, baseFilters = {}) {
  const query = {
    gender: baseFilters.gender,
    age_group: baseFilters.age_group,
    country_id: baseFilters.country_id,
    min_age: baseFilters.min_age,
    max_age: baseFilters.max_age,
    min_gender_probability: baseFilters.min_gender_probability,
    min_country_probability: baseFilters.min_country_probability,
  };

  const gender = parseChoice(raw, 'gender', GENDER_VALUES, (value) => value.toLowerCase());
  if (gender !== undefined) query.gender = gender;

  const ageGroup = parseChoice(raw, 'age_group', AGE_GROUP_VALUES, (value) => value.toLowerCase());
  if (ageGroup !== undefined) query.age_group = ageGroup;

  const countryId = getScalar(raw, 'country_id');
  if (countryId !== undefined) {
    if (!/^[A-Za-z]{2}$/.test(countryId)) throw invalidQuery();
    query.country_id = countryId.toUpperCase();
  }

  const minAge = parseAge(raw, 'min_age');
  if (minAge !== undefined) query.min_age = minAge;

  const maxAge = parseAge(raw, 'max_age');
  if (maxAge !== undefined) query.max_age = maxAge;

  const minGenderProbability = parseProbability(raw, 'min_gender_probability');
  if (minGenderProbability !== undefined) query.min_gender_probability = minGenderProbability;

  const minCountryProbability = parseProbability(raw, 'min_country_probability');
  if (minCountryProbability !== undefined) query.min_country_probability = minCountryProbability;

  if (query.min_age !== undefined && query.max_age !== undefined && query.min_age > query.max_age) {
    throw invalidQuery();
  }

  return query;
}

function normalizeListQuery(raw, { allowedKeys = LIST_ALLOWED_KEYS, baseFilters = {} } = {}) {
  validateAllowedKeys(raw, allowedKeys);
  const filters = normalizeFilters(raw, baseFilters);
  const sort_by = parseChoice(raw, 'sort_by', SORT_BY_VALUES) || 'created_at';
  const order = parseChoice(raw, 'order', ORDER_VALUES, (value) => value.toLowerCase()) || 'asc';
  const page = parsePositiveInt(raw, 'page', { min: 1 }) || 1;
  const limit = parsePositiveInt(raw, 'limit', { min: 1, max: 50 }) || 10;

  return {
    ...filters,
    sort_by,
    order,
    page,
    limit,
  };
}

function normalizeSearchQuery(raw, parseSearch) {
  validateAllowedKeys(raw, SEARCH_ALLOWED_KEYS);
  const q = getScalar(raw, 'q');
  if (q === undefined || q.length === 0) throw missingParameter();
  const filters = parseSearch(q);
  return normalizeListQuery(raw, { allowedKeys: SEARCH_ALLOWED_KEYS, baseFilters: filters });
}

module.exports = {
  normalizeListQuery,
  normalizeSearchQuery,
};

