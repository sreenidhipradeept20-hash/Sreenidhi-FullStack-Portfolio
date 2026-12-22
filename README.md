# SREENIDHI PRADEEP T. — Portfolio Management Application

A full-stack portfolio web application for **SREENIDHI PRADEEP T.**, a 4th-year Integrated MSc Data Science student.
It pairs a public academic/professional portfolio (Home, About Me, Projects, Skills, Education, Certifications, Contact)
with a secure admin dashboard for managing every piece of content.

- **Frontend:** React 19, TypeScript, Tailwind CSS, Vite, React Router
- **Backend:** Node.js, Express 5, TypeScript
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security + Supabase Auth email/password)

## Features

- Dark navy theme with cyan / electric-blue accents, fully responsive (mobile, tablet, desktop)
- Two-column homepage hero with a neutral initials-based profile photo placeholder (no stock photos)
- Public pages read live data from the API (`GET /api/portfolio`)
- Contact form with client + server validation, saving messages to PostgreSQL
- Secure admin dashboard (`/admin`): sign in with a Supabase Auth admin account, then:
  - update profile / portfolio information
  - add, edit and delete projects, skills, education entries and certifications
  - read, mark read/archived and delete contact messages
- Loading states, error states and toast feedback everywhere; no fake success messages
- All data persists in PostgreSQL and survives page refreshes

## Project structure

```
.
├── client/                 React + TypeScript + Tailwind frontend (Vite)
│   └── src/
│       ├── components/     Reusable UI (Layout, Modal, FormField, States, …)
│       ├── context/        Auth, Portfolio data and Toast providers
│       ├── lib/            Typed API client, formatting & validation helpers
│       └── pages/          Public pages, AdminSignIn, Admin dashboard + admin panels
├── server/                 Express 5 API + static hosting of the built client
│   └── src/
│       ├── lib/            Supabase clients, auth guard, validation, data access
│       └── routes/         public, contact, auth, admin routers
├── supabase/schema.sql     Idempotent schema: tables, RLS policies, seed data
├── .env.example            Environment variable template (no real secrets)
└── package.json            Workspace scripts (build, start, typecheck)
```

## 1. Local setup

Requirements: Node.js >= 20.19 (LTS recommended) and npm.

```bash
npm install
cp .env.example .env       # then fill in your Supabase values (see below)
```

## 2. Configure Supabase

1. Create a project at <https://supabase.com> (or open an existing one).
2. In the Supabase dashboard go to **Project Settings → API** (or **Connect**) and copy:
   - **Project URL** → `SUPABASE_URL`
   - **anon public key** → `SUPABASE_ANON_KEY`
   - the **session pooler** PostgreSQL connection string (port 5432) → `DATABASE_URL`
   - the project **database CA certificate** (PEM) → `SUPABASE_DB_CA_CERT` (used for strict TLS)
   The server talks to PostgreSQL with `pg` over `DATABASE_URL`; no `service_role` key is needed.
3. The schema is applied automatically on server startup: when the portfolio tables are missing, the server runs [`supabase/schema.sql`](supabase/schema.sql) once. You can also run it manually in **SQL Editor → New query**.
   It is idempotent (safe to re-run) and creates:
   - tables `profiles`, `projects`, `skills`, `education`, `certifications`, `contact_messages`, `admin_users`
   - Row Level Security policies: public read for portfolio content, public insert for contact messages,
     admin-only access for all writes and messages (admins are verified server-side via Supabase Auth)
   - seed rows matching the portfolio brief (SREENIDHI PRADEEP T., Integrated MSc Data Science, the three projects, interests)
   - an `admin_users` allow-list row for `sreenidhipradeept20@gmail.com`
4. Create your admin user: in **Authentication → Users → Add user**, create an email + password user
   (enable **Auto Confirm User**). The seeded allow-list grants admin access to
   `sreenidhipradeept20@gmail.com`; to use a different email, either
   - add it to `ADMIN_EMAILS` in your environment (comma-separated), or
   - insert it into `public.admin_users` from the SQL editor.

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | yes | Supabase project HTTPS URL |
| `SUPABASE_ANON_KEY` | yes | Supabase anon key (Auth sign-in + token verification) |
| `DATABASE_URL` | yes | Pooled PostgreSQL connection string for Supabase (server-side database access) |
| `SUPABASE_DB_CA_CERT` | recommended | Supabase database CA certificate PEM for strict TLS |
| `ADMIN_EMAILS` | no | Comma-separated admin emails (alternative to `admin_users` table) |
| `PORT` | no | Server port (default `3000`, set automatically on AppJet) |

On AppJet, connecting the project in **Settings → Supabase** configures `SUPABASE_URL`, `SUPABASE_ANON_KEY`,
`DATABASE_URL` and `SUPABASE_DB_CA_CERT` automatically. Never commit real values; `.env` is git-ignored.

## 3. Run

Development:

```bash
npm run dev:server     # API on http://localhost:3000
npm run dev:client     # Vite dev server with /api proxy on http://localhost:5173
```

Production build & run (single Node server serves the API and built client):

```bash
npm run build
npm start              # http://localhost:3000
```

Checks:

```bash
npm run typecheck      # tsc for server and client
npm run build          # client production build (tsc + vite)
```

## 4. How the app behaves when Supabase is not configured

The public site always loads: if Supabase credentials are missing, the API returns a clearly labelled
`static-baseline` payload built from the portfolio brief and the UI shows a notice instead of pretending the
database is live (`GET /api/health` reports `database.configured: false`).
Contact submissions and admin login return an explicit `503`/`401` error explaining that Supabase must be
configured — no fake successes are ever returned. Once the variables above are set, all pages read/write PostgreSQL.

## 5. API overview

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | public | Service + database status |
| GET | `/api/portfolio` | public | Profile, projects, skills, education, certifications |
| POST | `/api/contact` | public (rate-limited) | Validate and store a contact message |
| POST | `/api/auth/login` | public | Supabase Auth email/password sign-in (admin only) |
| POST | `/api/auth/logout` | admin | Revoke session |
| GET | `/api/auth/me` | admin | Current admin user |
| PUT | `/api/admin/profile` | admin | Update portfolio profile |
| GET/POST | `/api/admin/{projects,skills,education,certifications}` | admin | List / create items |
| PUT/DELETE | `/api/admin/{projects,skills,education,certifications}/:id` | admin | Update / delete item |
| GET | `/api/admin/messages` | admin | List contact messages |
| PATCH/DELETE | `/api/admin/messages/:id` | admin | Change status / delete message |

Admin routes require `Authorization: Bearer <supabase access token>`; the token is verified with Supabase and the user
must be on the admin allow-list.

## 6. Deployment

The included `Dockerfile` builds the client and runs the Node server on `0.0.0.0:$PORT`.
Deploy with AppJet (or any container host) and set the environment variables above in the host settings.
