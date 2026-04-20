# Release Checklist

## Before deploy

- `npm install`
- `npm test`
- confirm `.env` contains a valid `DATABASE_URL`
- place the official dataset at `data/profiles_2026.json`
- run `npm run migrate`
- run `npm run seed`
- confirm the target submission database now contains the seeded rows

## Railway deploy

- create or update the Railway service
- attach PostgreSQL and confirm `DATABASE_URL`
- deploy with `npm start`
- if the deployed API uses a remote database, run `npm run migrate` and `npm run seed` from your machine against that same target database before submission
- the deployed app does not need the JSON seed file after the database has been seeded

## Live smoke checks

- `GET /` returns `200`
- `GET /api/profiles?limit=2` returns `200` with `status=success`
- `GET /api/profiles?gender=male&country_id=NG&sort_by=age&order=desc&page=1&limit=2` returns `200`
- `GET /api/profiles/search?q=young%20males%20from%20nigeria` returns `200`
- verify `Access-Control-Allow-Origin: *` on success and error responses
- verify timestamps end with `Z`

## Submission evidence

- deployed base URL
- GitHub repo URL
- confirmation that the 2026 dataset was seeded
- brief note of the exact parser limitations documented in the README
