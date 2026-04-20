# Implementation Brief

## Objective

Deliver a submission-safe Stage 2 backend that matches the grading contract exactly: schema, response envelope, SQL-backed querying, rule-based natural-language parsing, idempotent seeding, Railway-ready deployment notes, and documented parser limitations.

## Core constraints

- Node.js 20+, Express 4, PostgreSQL 16
- no extra CRUD endpoints
- no extra `profiles` columns
- natural-language parsing must stay rule-based
- default test suite must run without a live database

## Required commands

- `npm run migrate`
- `npm run seed`
- `npm test`
- `npm start`

## Known operational gap

The official dataset is not committed here. Download it manually from the Google Drive link in the README and place it at `data/profiles_2026.json`, then run the seed command against the target submission database before submitting. The deployed app does not need the JSON file after that database has been seeded.
