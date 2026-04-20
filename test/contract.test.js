const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryRepo } = require('./helpers/memoryRepo');

const ISO_Z = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function createTestApp() {
  const repo = createMemoryRepo([
    {
      id: '018f0d1a-0000-7000-8000-000000000001',
      name: 'emmanuel',
      gender: 'male',
      gender_probability: 0.99,
      age: 34,
      age_group: 'adult',
      country_id: 'NG',
      country_name: 'Nigeria',
      country_probability: 0.85,
      created_at: '2026-04-01T12:00:00Z',
    },
    {
      id: '018f0d1a-0000-7000-8000-000000000002',
      name: 'ada',
      gender: 'female',
      gender_probability: 0.98,
      age: 29,
      age_group: 'adult',
      country_id: 'NG',
      country_name: 'Nigeria',
      country_probability: 0.92,
      created_at: '2026-04-02T12:00:00Z',
    },
    {
      id: '018f0d1a-0000-7000-8000-000000000003',
      name: 'tola',
      gender: 'male',
      gender_probability: 0.88,
      age: 18,
      age_group: 'teenager',
      country_id: 'NG',
      country_name: 'Nigeria',
      country_probability: 0.91,
      created_at: '2026-04-03T12:00:00Z',
    },
    {
      id: '018f0d1a-0000-7000-8000-000000000004',
      name: 'zuri',
      gender: 'female',
      gender_probability: 0.95,
      age: 18,
      age_group: 'teenager',
      country_id: 'KE',
      country_name: 'Kenya',
      country_probability: 0.82,
      created_at: '2026-04-04T12:00:00Z',
    },
    {
      id: '018f0d1a-0000-7000-8000-000000000005',
      name: 'sarah',
      gender: 'female',
      gender_probability: 0.97,
      age: 42,
      age_group: 'adult',
      country_id: 'US',
      country_name: 'United States',
      country_probability: 0.8,
      created_at: '2026-04-05T12:00:00Z',
    },
    {
      id: '018f0d1a-0000-7000-8000-000000000006',
      name: 'liam',
      gender: 'male',
      gender_probability: 0.9,
      age: 10,
      age_group: 'child',
      country_id: 'GB',
      country_name: 'United Kingdom',
      country_probability: 0.7,
      created_at: '2026-04-06T12:00:00Z',
    },
  ]);

  return createApp({ profilesRepo: repo });
}

test('GET / returns service health payload', async () => {
  const app = createTestApp();
  const res = await request(app).get('/');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'success');
  assert.match(res.body.message, /Intelligence Query Engine/);
});

test('GET /api/profiles returns exact envelope with full profile shape', async () => {
  const app = createTestApp();
  const res = await request(app).get('/api/profiles');

  assert.equal(res.status, 200);
  assert.equal(res.headers['access-control-allow-origin'], '*');
  assert.equal(res.body.page, 1);
  assert.equal(res.body.limit, 10);
  assert.equal(res.body.total, 6);
  assert.equal(res.body.data.length, 6);

  const profile = res.body.data[0];
  assert.deepEqual(
    Object.keys(profile).sort(),
    [
      'age',
      'age_group',
      'country_id',
      'country_name',
      'country_probability',
      'created_at',
      'gender',
      'gender_probability',
      'id',
      'name',
    ]
  );
  assert.match(profile.created_at, ISO_Z);
});

test('GET /api/profiles applies combined filters, sort, and pagination', async () => {
  const app = createTestApp();
  const res = await request(app)
    .get('/api/profiles?gender=male&country_id=NG&min_age=18&sort_by=age&order=desc&page=1&limit=1');

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 2);
  assert.equal(res.body.data.length, 1);
  assert.equal(res.body.data[0].name, 'emmanuel');
});

test('GET /api/profiles paginates in created_at ascending order by default', async () => {
  const app = createTestApp();
  const res = await request(app).get('/api/profiles?page=2&limit=2');

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 6);
  assert.equal(res.body.page, 2);
  assert.equal(res.body.limit, 2);
  assert.deepEqual(
    res.body.data.map((row) => row.name),
    ['tola', 'zuri']
  );
});

test('GET /api/profiles validates unknown and invalid params', async () => {
  const app = createTestApp();

  const unknown = await request(app).get('/api/profiles?unknown=value');
  assert.equal(unknown.status, 422);
  assert.deepEqual(unknown.body, { status: 'error', message: 'Invalid query parameters' });

  const invalid = await request(app).get('/api/profiles?limit=99');
  assert.equal(invalid.status, 422);
  assert.deepEqual(invalid.body, { status: 'error', message: 'Invalid query parameters' });
});

test('GET /api/profiles/search parses natural language into shared filters', async () => {
  const app = createTestApp();
  const res = await request(app)
    .get('/api/profiles/search?q=young males from nigeria&sort_by=age&order=asc');

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 1);
  assert.equal(res.body.data[0].name, 'tola');
});

test('GET /api/profiles/search drops gender when male and female both appear', async () => {
  const app = createTestApp();
  const res = await request(app)
    .get('/api/profiles/search?q=male and female teenagers above 17&sort_by=created_at&order=asc');

  assert.equal(res.status, 200);
  assert.equal(res.body.total, 2);
  assert.deepEqual(
    res.body.data.map((row) => row.name),
    ['tola', 'zuri']
  );
});

test('GET /api/profiles/search returns 400 for missing or unparseable q', async () => {
  const app = createTestApp();

  const missing = await request(app).get('/api/profiles/search?q=');
  assert.equal(missing.status, 400);
  assert.deepEqual(missing.body, { status: 'error', message: 'Missing or empty parameter' });

  const bad = await request(app).get('/api/profiles/search?q=show me something interesting');
  assert.equal(bad.status, 400);
  assert.deepEqual(bad.body, { status: 'error', message: 'Unable to interpret query' });
});

test('OPTIONS preflight and errors both include CORS headers', async () => {
  const app = createTestApp();

  const preflight = await request(app).options('/api/profiles');
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers['access-control-allow-origin'], '*');
  assert.match(preflight.headers['access-control-allow-methods'], /GET/);

  const bad = await request(app).get('/api/profiles?min_age=abc');
  assert.equal(bad.status, 422);
  assert.equal(bad.headers['access-control-allow-origin'], '*');
});

