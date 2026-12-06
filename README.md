# BenchForm AI

[Live demo](https://benchform-ai.vercel.app/) · [API health](https://benchform-ai-backend-23eq.onrender.com/health)

BenchForm AI is a technical interview practice and hiring assessment platform built with React, TypeScript, Spring Boot, and PostgreSQL. Candidates can practice interviews and take assessments they are invited to. Recruiters can maintain a question bank, compose assessments, and review candidate results.

BenchForm AI builds on [EntrevistaAi (Entrevix)](https://github.com/guilhermepg23/EntrevistaAi). Some API routes, enum values, filenames, and interface labels retain their original Portuguese names. Use the exact identifiers shown here when calling the API or configuring the application.

> **Live demo limits:** The Vercel Hobby frontend, Render Free API, and Neon Free database are live. Render may take a minute or longer to wake on the first request after inactivity. Email delivery, OpenAI, and the optional code runner are disabled on this deployment. New recruiters can register, sign in, and use the question bank, but they cannot create assessments until they verify their email. Features that require OpenAI are not available on the public demo.

## What the application supports

### Candidates

- **Practice interviews:** Complete technical or behavioral interviews. The AI integration can adapt the next question to prior answers, stream it in real time, and produce a final feedback report. Behavioral feedback uses Situation, Task, Action, and Result (STAR).
- **Voice input and playback:** Use the browser's text-to-speech to read questions aloud. When OpenAI is configured, the backend can transcribe a recorded answer so the candidate can review it before submitting. The backend does not store the audio.
- **Résumé feedback:** Optionally attach a PDF to an interview or submit it separately for a score, verdict, and suggested improvements. The interview attachment can inform follow-up questions and the final report. A standalone review is saved in the candidate's review history.
- **Practice history and goals:** Track scores, recurring weaknesses, practice streaks, and goals. Goal reminders require email and a configured scheduled job.
- **Reports and invitations:** View transcripts, abandon a practice session, and create or revoke a public report link. Hiring invitations use a single-use, email-bound link. Candidates cannot see hiring assessment scores, model answers, or recruiter reports.

### Recruiters

- **Company and team management:** Company administrators manage the profile, branding, and team membership. Multiple administrators are allowed, but each company must retain at least one. Team members sign in with individual accounts.
- **Assessments:** Maintain a question bank and compose assessments by role, stack, level, and question count. Assessments can include fixed questions, expire after three months by default, and can be archived. Editing is locked once a candidate has started.
- **Candidate invitations:** Invite candidates with a single-use link tied to their email address. Only the token hash is stored. Each invitation allows one assessment attempt.
- **Results and evaluation:** Review progress, scores, recommendations, and individual answers. BenchForm persists evaluation jobs in PostgreSQL and processes them with a lease-based worker so pending jobs can be recovered after a restart without Redis. Recruiters can compare two to four candidates, export results as CSV, or print reports to PDF.
- **Assessment integrity:** The company assessment flow blocks paste and drag-and-drop in the answer field and records signals such as attempts to paste, time spent outside the tab, and submission time. Candidates are notified before starting. These controls do not apply to practice interviews.
- **Completion notifications:** Assessment creators can opt in to an email when a candidate finishes or abandons an assessment, provided email delivery is configured.

## Architecture

| Component | Implementation |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, Fetch, Vitest, and Testing Library |
| Backend | Java 21, Spring Boot, Spring Security, JWT authentication, Swagger/OpenAPI, and Maven |
| Storage | PostgreSQL, JPA/Hibernate, and Flyway migrations |
| Evaluation | PostgreSQL-backed job queue, worker leases, retries, and deterministic scoring where supported |
| AI integration | OpenAI `gpt-4o-mini` for adaptive interviews and feedback; `gpt-4o-mini-transcribe` for audio transcription |
| Email | Brevo HTTPS API in production, with SMTP as an alternative in environments that allow it |

- [`backend/`](backend/) contains the REST API, persistence layer, migrations, and evaluation worker.
- [`frontend/`](frontend/) contains the browser application, API clients, routes, and tests.
- [`docs/`](docs/) contains screenshots and historical roadmaps.
- [`Dockerfile.render`](Dockerfile.render) and [`render.yaml`](render.yaml) define the Render deployment.

### Implementation notes

- Account type is selected at registration. Candidate registration validates the Brazilian CPF (individual taxpayer ID) in both the browser and backend, stores digits only, and rejects duplicates. Recruiters do not provide a CPF; the company CNPJ (business registration ID) is optional in the documented flow.
- Password resets use single-use tokens whose SHA-256 hashes are stored in the database. The reset request returns the same response whether or not the address is registered. Email confirmation links expire after 48 hours by default. Account deletion also removes associated interview records, résumé reviews, and reset tokens.
- Answer evaluation and next-question generation are separate operations. Adaptive questions stream through server-sent events (`delta` and `done`) on a dedicated executor.
- PDFBox extracts résumé text. An interview attachment (`ResumeAnalysis`) is distinct from a standalone review (`ResumeReview`); every standalone submission creates a new history entry.
- Flyway owns schema changes. Hibernate validates the schema at startup. Open Session in View is intentionally enabled for mappings that access lazy relationships outside service transactions.
- IP-based rate limits protect authentication and AI endpoints. `RATE_LIMIT_AUTH_PER_MINUTE`, `RATE_LIMIT_AI_PER_MINUTE`, and `RATE_LIMIT_SUPPORT_PER_MINUTE` tune the limits.

## Run locally

### Requirements

- JDK 21 and Maven
- Node.js and npm
- Docker with Docker Compose
- Bash (Git Bash on Windows)

From the repository root:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
cd frontend && npm ci && cd ..
```

Set local values for `DB_PASSWORD` and `JWT_SECRET` in `.env`. Leave `OPENAI_API_KEY` empty unless you intend to enable features that call OpenAI and accept the associated usage charges. Do not commit either `.env` file.

```bash
./dev.sh
```

The script starts PostgreSQL in Docker, runs the Spring Boot API through Maven, and starts Vite. Open [the frontend](http://localhost:5173), [the API health check](http://localhost:8080/health), or [Swagger UI](http://localhost:8080/swagger-ui/index.html). Press Ctrl+C to stop the frontend and backend. To stop PostgreSQL separately:

```bash
docker compose stop postgres
```

### Run the backend separately

Start PostgreSQL and set `DB_USERNAME`, `DB_PASSWORD`, `DB_PORT`, and `JWT_SECRET` in your IDE run configuration or shell. Then:

```bash
cd backend
mvn spring-boot:run
```

Alternatively, after creating and configuring the root `.env`, run the backend and PostgreSQL together with `docker compose up -d`. The API uses port `8080` by default; `BACKEND_PORT` changes the host port for Compose. Run the frontend separately with `npm run dev` from `frontend/`.

### Tests

```bash
cd backend
mvn test
```

```bash
cd frontend
npm ci
npm test
npm run build
```

Backend coverage includes service and controller behavior, authentication, validation, rate limits, streaming, and PostgreSQL integration through Testcontainers. Integration tests configured to skip without Docker do not provide database coverage when Docker is unavailable. Frontend tests cover API clients, hooks, components, and user flows. See the [CI workflow](.github/workflows/ci.yml) for the checks run in GitHub Actions.

## Production deployment

The live stack is **Vercel Hobby** for the frontend, **Render Free** for the Docker API, and a separate **Neon Free** PostgreSQL project for production.

1. **Neon:** Create a dedicated production database. Use its pooled connection with SSL required. In Render, set `DATABASE_URL` to the JDBC URL (`jdbc:postgresql://<pooled-host>/<database>?sslmode=require`) and supply credentials separately through `DB_USERNAME` and `DB_PASSWORD`. The deployed service also sets the corresponding `SPRING_DATASOURCE_*` variables. Keep all credentials in Render, not in Git or Vercel.
2. **Render:** Deploy with [`render.yaml`](render.yaml) and [`Dockerfile.render`](Dockerfile.render). Use the Free plan and keep `/health` as the health check. Let Render generate `JWT_SECRET`. Set `CORS_ALLOWED_ORIGINS` and `FRONTEND_BASE_URL` to the exact production Vercel origin, without a trailing slash. Flyway applies migrations at startup.
3. **Vercel:** Import the repository with `frontend` as the root directory and Vite as the framework. Use `npm ci`, `npm run build`, and `dist` for the install command, build command, and output directory. Set the production build variable `VITE_API_BASE_URL` to the Render API origin, without a trailing slash. Frontend environment variables are public; never put secrets there.
4. **Verify:** Check that the API returns HTTP 200 at `/health`, open the frontend, and verify that the browser calls the correct API. Test registration, sign-in, and question-bank persistence with synthetic data. For full assessment testing, configure email verification and any integrations the selected question types require.

### Optional integrations

| Feature | Configuration |
| --- | --- |
| Email confirmation, password resets, and notifications | On Render, set `BREVO_API_KEY` and a verified `MAIL_FROM`; `MAIL_FROM_NAME` is optional. In environments with SMTP, use `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, and `MAIL_PASSWORD`. Do not expose verification or reset links in production logs. |
| AI interviews, résumé analysis, and transcription | Set `OPENAI_API_KEY` on the backend only. Leave it unset for the free public deployment. |
| Assessment lifetime | Set `ASSESSMENT_VALIDITY_MONTHS` to override the three-month default. |
| Scheduled reminders | Configure `JOBS_TOKEN` on the backend and in your scheduler. A scheduler can call `POST /jobs/lembretes` with the `X-Job-Token` header. |
| Error monitoring | Set `SENTRY_DSN` on Render and `VITE_SENTRY_DSN` on Vercel if you explicitly enable Sentry. Rebuild the frontend after changing its DSN. |

## Roadmap and history

- [v1.1](docs/ROADMAP-v1.1.md): Separate candidate and recruiter accounts, company teams, assessments, invitations, and results.
- [v1.2](docs/ROADMAP-v1.2.md): Draft recovery, accessibility, clearer errors, company logos, and public company profiles.
- [v1.3](docs/ROADMAP-v1.3.md): Candidate progress, recurring weak topics, recruiter avatars, company colors, and an account-independent support chatbot.
- [v1.4–v1.9](docs/ROADMAP-v1.4.md): Public landing page, STAR practice, integrity signals, question playback, goals, reminders, candidate comparison, completion notifications, and email confirmation.

The linked roadmaps document earlier design decisions and deployment history. They are not the configuration reference for the current BenchForm AI release.
