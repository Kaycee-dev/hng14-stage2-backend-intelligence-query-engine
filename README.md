# Backend Wizards Stage 2 — Intelligence Query Engine

Submission-focused implementation for the HNG14 Backend Wizards Stage 2 assessment. This API exposes SQL-backed filtering, sorting, pagination, and rule-based natural-language search over a seeded `profiles` dataset.

## Stack

- Node.js 20+
- Express 4
- PostgreSQL 16 via `pg`
- UUID v7 via `uuidv7`
- Tests: `node:test` + `supertest`

## Endpoints

### `GET /`

Health endpoint for deploy verification.

Example:

```json
{
  "status": "success",
  "message": "Backend Wizards Stage 2 - Intelligence Query Engine"
}
```

### `GET /api/profiles`

Supported query parameters:

- Filters: `gender`, `age_group`, `country_id`, `min_age`, `max_age`, `min_gender_probability`, `min_country_probability`
- Sort: `sort_by=age|created_at|gender_probability`, `order=asc|desc`
- Pagination: `page` default `1`, `limit` default `10`, max `50`

Example:

```bash
curl -i "http://localhost:3000/api/profiles?gender=male&country_id=NG&min_age=25&sort_by=age&order=desc&page=1&limit=10"
```

Success shape:

```json
{
  "status": "success",
  "page": 1,
  "limit": 10,
  "total": 2026,
  "data": [
    {
      "id": "018f0d1a-0000-7000-8000-000000000001",
      "name": "emmanuel",
      "gender": "male",
      "gender_probability": 0.99,
      "age": 34,
      "age_group": "adult",
      "country_id": "NG",
      "country_name": "Nigeria",
      "country_probability": 0.85,
      "created_at": "2026-04-01T12:00:00Z"
    }
  ]
}
```

### `GET /api/profiles/search?q=...`

Rule-based natural-language parsing only. No AI/LLM usage.

Supported keyword groups:

- Gender: `male`, `males`, `man`, `men`, `boy`, `boys`, `female`, `females`, `woman`, `women`, `girl`, `girls`
- Age groups: `child`, `children`, `kid`, `kids`, `teen`, `teens`, `teenager`, `teenagers`, `adult`, `adults`, `senior`, `seniors`
- Special age keyword: `young` maps to `min_age=16` and `max_age=24`
- Numeric comparators: `above 30`, `over 30`, `older than 30`, `below 20`, `under 20`, `younger than 20`
- Countries: ISO-2 codes and country names, resolved locally

Example mappings:

- `young males from nigeria` -> `gender=male`, `min_age=16`, `max_age=24`, `country_id=NG`
- `females above 30` -> `gender=female`, `min_age=30`
- `people from angola` -> `country_id=AO`
- `adult males from kenya` -> `gender=male`, `age_group=adult`, `country_id=KE`
- `male and female teenagers above 17` -> `age_group=teenager`, `min_age=17`

### Validation and errors

- Unknown query params are rejected
- Invalid types or ranges return `422 { "status": "error", "message": "Invalid query parameters" }`
- Missing or empty `q` returns `400 { "status": "error", "message": "Missing or empty parameter" }`
- Unparseable natural-language queries return `400 { "status": "error", "message": "Unable to interpret query" }`
- All responses include `Access-Control-Allow-Origin: *`

## Parser approach

The parser is deterministic and token-based:

1. Normalize the input to lowercase words and collapse punctuation.
2. Extract gender keywords. If both male and female terms appear, gender is dropped instead of treated as an error.
3. Extract one age group keyword. Multiple age groups in the same query are treated as ambiguous.
4. Apply `young => 16-24`.
5. Apply numeric age comparators using digit-only matching.
6. Resolve country names or ISO codes from a local lookup table.
7. Reject the query if no usable filters remain or if the extracted constraints conflict.

## Limitations

- Spelled-out numbers such as `above thirty` are not supported
- The parser does not support free-form comparative phrases outside the documented keywords
- Multiple countries in one query are treated as ambiguous
- Only one age-group keyword can be used per query
- The parser does not infer intent beyond explicit rule matches

## Local setup

```bash
cp .env.example .env
npm install
npm run migrate
npm run seed
npm test
npm start
```

Required environment variables:

- `DATABASE_URL`
- `DIRECT_URL` optional, recommended for Supabase migrations and seed runs
- `PORT` optional, defaults to `3000`

## Seed data

Manually download the official 2026 dataset from:

`https://drive.google.com/file/d/1Up06dcS9OfUEnDj_u6OV_xTRntupFhPH/view?usp=sharing`

Place it at:

`data/profiles_2026.json`

The seed command is idempotent by `name` and uses `ON CONFLICT (name) DO NOTHING`.

The task requirement is to seed the target database before submission. The deployed app does not need the JSON file at runtime after the target database has been seeded.

### Supabase note

If you use Supabase as the Postgres provider:

- use `DATABASE_URL` for normal app traffic
- use `DIRECT_URL` for migrations and seeding when Supabase provides a separate direct or non-pooled connection string
- Supabase SSL is auto-enabled by the app for `supabase.com` connection strings

Example:

```env
DATABASE_URL=postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.<project-ref>:[YOUR-PASSWORD]@aws-0-<region>.pooler.supabase.com:5432/postgres
PORT=3000
```

## Tests

```bash
npm test
```

The default suite covers:

- list endpoint response contract
- combined filters, sorting, pagination
- natural-language parsing behavior
- CORS headers
- invalid query handling
- seed normalization and idempotency

## Deployment (Railway)

1. Create a Railway project and provision PostgreSQL.
2. Add this repo as a service.
3. Set `DATABASE_URL` and optionally `PORT=3000`.
4. Point your local `.env` to the target submission database and run `npm run migrate`.
5. With `data/profiles_2026.json` present locally, run `npm run seed` from your machine against that target database.
6. Start command: `npm start`

Smoke checks:

```bash
curl -i https://<railway-host>/
curl -i "https://<railway-host>/api/profiles?limit=2"
curl -i "https://<railway-host>/api/profiles/search?q=young%20males%20from%20nigeria"
```

Recommended submission workflow:

1. Download the official JSON file locally to `data/profiles_2026.json`.
2. Set `DATABASE_URL` to the same database your deployed API will use.
3. Run `npm run migrate`.
4. Run `npm run seed`.
5. Start or redeploy the app.
6. Verify `/api/profiles` returns seeded data before submitting.

## Submission

- API base URL: https://hng14-stage2-backend-intelligence-query-engine-production.up.railway.app
- GitHub repo URL: https://github.com/Kaycee-dev/hng14-stage2-backend-intelligence-query-engine
