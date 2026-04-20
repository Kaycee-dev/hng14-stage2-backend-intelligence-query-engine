# Test Matrix

| ID | Area | Scenario |
|---|---|---|
| T-001 | Health | `GET /` returns success payload |
| T-002 | List | default envelope and full row shape |
| T-003 | List | combined filters intersect correctly |
| T-004 | List | default ordering is `created_at asc` |
| T-005 | List | pagination returns `page`, `limit`, `total`, and paged rows |
| T-006 | Validation | unknown query param returns `422 Invalid query parameters` |
| T-007 | Validation | invalid range or type returns `422 Invalid query parameters` |
| T-008 | Search | `young males from nigeria` maps to age + gender + country filters |
| T-009 | Search | male and female terms neutralize gender |
| T-010 | Search | unparseable query returns `400 Unable to interpret query` |
| T-011 | Search | empty `q` returns `400 Missing or empty parameter` |
| T-012 | CORS | success, error, and `OPTIONS` include `Access-Control-Allow-Origin: *` |
| T-013 | Parser | country names and ISO codes resolve locally |
| T-014 | Parser | filler words do not break documented queries |
| T-015 | Seeder | missing file fails clearly |
| T-016 | Seeder | record normalization trims and derives fields |
| T-017 | Seeder | rerunning the same file does not insert duplicates |

