const { getData } = require('country-list');

function normalizeText(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ');
}

const codesToNames = new Map();
const aliasesToCodes = new Map();

for (const { code, name } of getData()) {
  codesToNames.set(code, name);
  aliasesToCodes.set(normalizeText(name), code);
}

const MANUAL_ALIASES = {
  'democratic republic of congo': 'CD',
  'dr congo': 'CD',
  drc: 'CD',
  'republic of congo': 'CG',
  'congo brazzaville': 'CG',
  'ivory coast': 'CI',
  usa: 'US',
  'united states of america': 'US',
  uk: 'GB',
  britain: 'GB',
  'great britain': 'GB',
  'south korea': 'KR',
  'north korea': 'KP',
  laos: 'LA',
  moldova: 'MD',
  palestine: 'PS',
  russia: 'RU',
  syria: 'SY',
  tanzania: 'TZ',
  venezuela: 'VE',
  vietnam: 'VN',
};

for (const [alias, code] of Object.entries(MANUAL_ALIASES)) {
  aliasesToCodes.set(normalizeText(alias), code);
}

const searchableAliases = Array.from(aliasesToCodes.entries())
  .filter(([alias]) => alias.length >= 3)
  .sort((a, b) => b[0].length - a[0].length);

function lookupCountry(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && codesToNames.has(upper)) {
    return { code: upper, name: codesToNames.get(upper) };
  }

  const normalized = normalizeText(trimmed);
  const code = aliasesToCodes.get(normalized);
  if (!code) return null;

  return {
    code,
    name: codesToNames.get(code) || trimmed,
  };
}

function findCountryInText(text) {
  const normalized = normalizeText(text);
  if (!normalized) return null;

  const padded = ` ${normalized} `;
  const matches = new Set();
  for (const [alias, code] of searchableAliases) {
    if (padded.includes(` ${alias} `)) {
      matches.add(code);
    }
  }

  const codeMatch = normalized.match(/\b(?:from|in)\s+([a-z]{2})\b/);
  if (codeMatch) {
    const resolved = lookupCountry(codeMatch[1]);
    if (resolved) matches.add(resolved.code);
  }

  if (matches.size === 0) return null;
  if (matches.size > 1) return { conflict: true };

  const [code] = matches;
  return { code, name: codesToNames.get(code) };
}

function getCountryName(code) {
  return codesToNames.get(String(code || '').toUpperCase()) || null;
}

module.exports = {
  findCountryInText,
  getCountryName,
  lookupCountry,
  normalizeCountryText: normalizeText,
};
