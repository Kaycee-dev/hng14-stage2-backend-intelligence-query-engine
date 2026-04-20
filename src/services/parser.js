const { HttpError } = require('../lib/errors');
const { findCountryInText } = require('./countries');

const GENDER_GROUPS = {
  male: ['male', 'males', 'man', 'men', 'boy', 'boys'],
  female: ['female', 'females', 'woman', 'women', 'girl', 'girls'],
};

const AGE_GROUPS = {
  child: ['child', 'children', 'kid', 'kids'],
  teenager: ['teenager', 'teenagers', 'teen', 'teens'],
  adult: ['adult', 'adults'],
  senior: ['senior', 'seniors', 'elder', 'elders'],
};

function normalizeText(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(value) {
  return normalizeText(value).split(' ').filter(Boolean);
}

function parseAgeComparators(text) {
  let minAge;
  let maxAge;

  const aboveRegex = /\b(?:above|over|older than)\s+(\d+)\b/g;
  const belowRegex = /\b(?:below|under|younger than)\s+(\d+)\b/g;
  let match;

  while ((match = aboveRegex.exec(text)) !== null) {
    const age = Number(match[1]);
    minAge = minAge === undefined ? age : Math.max(minAge, age);
  }

  while ((match = belowRegex.exec(text)) !== null) {
    const age = Number(match[1]);
    maxAge = maxAge === undefined ? age : Math.min(maxAge, age);
  }

  return { minAge, maxAge };
}

function parseGender(tokens) {
  const tokenSet = new Set(tokens);
  const genders = [];
  for (const [gender, variants] of Object.entries(GENDER_GROUPS)) {
    if (variants.some((variant) => tokenSet.has(variant))) {
      genders.push(gender);
    }
  }
  if (genders.length === 1) return genders[0];
  return undefined;
}

function parseAgeGroup(tokens) {
  const tokenSet = new Set(tokens);
  const groups = [];
  for (const [group, variants] of Object.entries(AGE_GROUPS)) {
    if (variants.some((variant) => tokenSet.has(variant))) {
      groups.push(group);
    }
  }
  if (groups.length > 1) {
    throw new HttpError(400, 'Unable to interpret query');
  }
  return groups[0];
}

function parseNaturalLanguage(query) {
  const normalized = normalizeText(query);
  const tokens = tokenize(normalized);
  const filters = {};
  const hasComparatorHint = /\b(?:above|over|older than|below|under|younger than)\b/.test(normalized);

  const gender = parseGender(tokens);
  if (gender) filters.gender = gender;

  const age_group = parseAgeGroup(tokens);
  if (age_group) filters.age_group = age_group;

  if (tokens.includes('young')) {
    filters.min_age = 16;
    filters.max_age = 24;
  }

  const ageComparators = parseAgeComparators(normalized);
  if (hasComparatorHint
    && ageComparators.minAge === undefined
    && ageComparators.maxAge === undefined) {
    throw new HttpError(400, 'Unable to interpret query');
  }
  if (ageComparators.minAge !== undefined) {
    filters.min_age = filters.min_age === undefined
      ? ageComparators.minAge
      : Math.max(filters.min_age, ageComparators.minAge);
  }
  if (ageComparators.maxAge !== undefined) {
    filters.max_age = filters.max_age === undefined
      ? ageComparators.maxAge
      : Math.min(filters.max_age, ageComparators.maxAge);
  }

  const country = findCountryInText(normalized);
  if (country && country.conflict) {
    throw new HttpError(400, 'Unable to interpret query');
  }
  if (country) {
    filters.country_id = country.code;
  }

  if (filters.min_age !== undefined && filters.max_age !== undefined && filters.min_age > filters.max_age) {
    throw new HttpError(400, 'Unable to interpret query');
  }

  if (Object.keys(filters).length === 0) {
    throw new HttpError(400, 'Unable to interpret query');
  }

  return filters;
}

module.exports = { parseNaturalLanguage };
