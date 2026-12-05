# Deployment

Benchform AI separates static frontend hosting from its Spring Boot API.

## Render backend

Use `render.yaml`. It builds `Dockerfile.render`, runs Java 21 as a non-root
user, honors Render's `PORT`, and exposes `/health` and `/actuator/health`.
Set either `DATABASE_URL` plus `DB_USERNAME`/`DB_PASSWORD`, or
`SPRING_DATASOURCE_URL` plus `SPRING_DATASOURCE_USERNAME`/
`SPRING_DATASOURCE_PASSWORD`; also set `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`, and
`FRONTEND_BASE_URL` in Render. Optional services (`OPENAI_API_KEY`, Redis,
email, and an isolated code runner) remain disabled when absent.

Use a separate Neon database for testing and production. Local or CI database
tests may use only `TEST_DATABASE_URL`, `TEST_DATABASE_USERNAME`, and
`TEST_DATABASE_PASSWORD`; never point them at a production database.

## Vercel frontend

Deploy `frontend/` and set `VITE_API_BASE_URL` to the exact HTTPS origin of
the Benchform Render API (without a trailing slash). `frontend/vercel.json`
preserves SPA routing. No inherited Render URL is used as a fallback.

## Free-tier boundaries

Cold starts, limited memory, and provider quotas are expected. The core
assessment workflow must continue with deterministic scoring and human review
when optional AI or isolated code execution providers are not configured.
