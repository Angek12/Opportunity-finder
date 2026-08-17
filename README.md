# Student Opportunity Finder — Backend

Production-grade REST API (Node.js + Express + TypeScript + PostgreSQL + Prisma).

## 🚀 Quick Start (get it running in ~5 minutes)

### 1. Install dependencies
```bash
cd backend
npm install
```

### 2. Make sure PostgreSQL is running, with a `postgres` user, password `root`
The `.env` file is already created and pre-filled for you with:
```
DATABASE_URL="postgresql://postgres:root@localhost:5432/opportunity_finder?schema=public"
```
If your local Postgres uses different credentials, edit `.env` and change `DATABASE_URL`.

Create the database (skip if it already exists):
```bash
psql -U postgres -h localhost -c "CREATE DATABASE opportunity_finder;"
```
(Password prompt → type `root`)

### 3. Run migrations (creates all tables)
```bash
npx prisma migrate dev --name init
```

### 4. Seed the database (creates YOUR super admin account + demo data)
```bash
npm run seed
```
This creates:
| Role | Email | Password |
|---|---|---|
| **Super Admin (you)** | `angeekevinee@gmail.com` | `ChangeMe!12345` |
| Editor | `editor@opportunityfinder.dev` | `Editor!12345` |
| Student | `student@opportunityfinder.dev` | `Student!12345` |

⚠️ **Log in and change your super admin password immediately** — it's a placeholder. You can override it before seeding by editing `SUPER_ADMIN_PASSWORD` in `.env`.

### 5. Start the server
```bash
npm run dev
```

The API is now running at:
- **API base:** `http://localhost:4000/api/v1`
- **Swagger docs (interactive):** `http://localhost:4000/api-docs`
- **Health check:** `http://localhost:4000/api/v1/health`

### 6. Log in as super admin
```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"angeekevinee@gmail.com","password":"ChangeMe!12345"}'
```
Copy the `accessToken` from the response and use it as `Authorization: Bearer <token>` for admin endpoints like:
- `GET /api/v1/admin/dashboard`
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/moderation-queue`

---

## Project structure
```
src/
  config/        env, logger, database (Prisma client), swagger
  middleware/    auth/RBAC, validation, error handling, rate limiting, audit
  modules/       one folder per feature (auth, profile, opportunities,
                 recommendations, eligibility, saved, applications,
                 documents, notifications, admin, analytics)
                 — each has *.routes.ts, *.controller.ts, *.service.ts, *.validation.ts
  jobs/          cron-scheduled background jobs (deadline sweep, reminders,
                 recommendation refresh)
  routes/        aggregates all module routes under /api/v1
  utils/         AppError, apiResponse, jwt, password, mailer, matching engine
  app.ts         Express app (security, parsing, routes, docs, error handling)
  server.ts      entrypoint — connects DB, starts server, starts cron jobs
prisma/
  schema.prisma  full data model
  seed.ts        creates your super admin + demo data
tests/           Jest unit tests (matching engine, deadline status logic)
```

## Roles
- `STUDENT` — default role on registration
- `EDITOR` — can create/edit opportunities (goes to moderation queue)
- `ADMIN` — can publish/reject/feature opportunities, manage users (except roles), view analytics
- `SUPER_ADMIN` — everything, including changing other users' roles. **This is you.**

## Other useful commands
```bash
npm run build              # compile TypeScript to dist/
npm start                  # run the compiled build
npm test                   # run Jest unit tests
npx prisma studio          # visual database browser
npx prisma migrate dev     # create/apply a new migration after schema changes
```

## Key API groups (see /api-docs for full interactive reference)
- `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password`
- `GET/PATCH /profile/me`
- `GET/POST/PATCH/DELETE /opportunities` (search, filters, pagination, sorting)
- `GET /recommendations` — personalized match scores + reasons
- `GET /eligibility/:opportunityId` — eligibility check + explanations
- `GET/POST/PATCH/DELETE /saved`
- `GET/POST/PATCH/DELETE /applications`, `GET /applications/stats`
- `GET/POST/PATCH/DELETE /opportunities/:opportunityId/documents` — document checklist
- `GET/PATCH /notifications`, `/notifications/preferences`
- `/admin/*` — user management, moderation queue, organizations, audit logs, dashboard
- `/analytics/*` — overview, popular categories, trending, top searches, funnel

## Security features included
Argon2 password hashing, JWT access/refresh tokens with rotation, RBAC middleware, Zod input validation everywhere, Helmet secure headers, CORS, rate limiting (global + stricter on auth), XSS/HPP sanitization, centralized error handling that never leaks internals in production, audit logging on all sensitive admin actions.
