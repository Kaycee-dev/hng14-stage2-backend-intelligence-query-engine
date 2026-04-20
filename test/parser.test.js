const test = require('node:test');
const assert = require('node:assert/strict');
const { parseNaturalLanguage } = require('../src/services/parser');

test('parses young males from nigeria', () => {
  assert.deepEqual(parseNaturalLanguage('young males from nigeria'), {
    gender: 'male',
    min_age: 16,
    max_age: 24,
    country_id: 'NG',
  });
});

test('parses females above 30', () => {
  assert.deepEqual(parseNaturalLanguage('females above 30'), {
    gender: 'female',
    min_age: 30,
  });
});

test('parses people from angola', () => {
  assert.deepEqual(parseNaturalLanguage('people from angola'), {
    country_id: 'AO',
  });
});

test('parses adult males from kenya with filler words', () => {
  assert.deepEqual(parseNaturalLanguage('show me all adult males from kenya please'), {
    gender: 'male',
    age_group: 'adult',
    country_id: 'KE',
  });
});

test('male and female neutralizes gender', () => {
  assert.deepEqual(parseNaturalLanguage('male and female teenagers above 17'), {
    age_group: 'teenager',
    min_age: 17,
  });
});

test('supports country ISO codes when introduced as location', () => {
  assert.deepEqual(parseNaturalLanguage('people from KE'), {
    country_id: 'KE',
  });
});

test('rejects conflicting countries and unsupported wording', async () => {
  assert.throws(
    () => parseNaturalLanguage('adults from kenya and nigeria'),
    /Unable to interpret query/
  );
  assert.throws(
    () => parseNaturalLanguage('females above thirty'),
    /Unable to interpret query/
  );
});

