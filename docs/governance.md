# Governance

## Goal

Keep the repository aligned to the HNG14 Stage 2 grading contract. Any change that risks output shape, parser behavior, schema exactness, or deployment reproducibility should be treated as a release-affecting change.

## Guardrails

- Keep the `profiles` table to the exact required columns only
- Preserve the response envelope on both success and error paths
- Keep filtering, sorting, and pagination in SQL for the production repo
- Keep natural-language parsing rule-based only
- Keep CORS enabled on success, errors, and `OPTIONS`
- Keep README and release checklist synchronized with runtime behavior

## Definition of Done

- `npm test` passes
- `GET /api/profiles` supports all required filters, sorting, and pagination
- `GET /api/profiles/search` parses documented keywords and rejects unsupported queries cleanly
- migrations run successfully against PostgreSQL
- the seed command is idempotent
- README documents parser approach and limitations
- deployment checklist can be followed without tribal knowledge

## Change Control

- Treat schema changes as breaking unless the task requires them
- Treat parser keyword changes as contract changes and update tests plus README together
- Treat validation changes as contract changes and update the release checklist
- Do not add extra endpoints unless the assessment explicitly requires them

