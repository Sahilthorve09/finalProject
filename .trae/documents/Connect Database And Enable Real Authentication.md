## Summary
We’ll connect your backend to a production Postgres database, deploy the API, and wire the frontend to use it so real authentication (admin/faculty/student) works at https://unispider.vercel.app.

## Findings
- Backend uses Sequelize with env vars: `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (backend/config/database.js:4–24).
- JWT is required: `JWT_SECRET` and optional `JWT_EXPIRES_IN` (backend/controllers/authController.js:6–9).
- CORS allows `process.env.FRONTEND_URL` (backend/middleware/security.js:8–13); must be set to your Vercel domain.
- Demo users are auto-seeded (admin/faculty/student) on first run (backend/models/index.js:1529–1747).
- Frontend reads `VITE_API_BASE_URL` for API calls (frontend/src/utils/api.js:2) and currently may have demo mode enabled.

## Plan
### 1) Provision Postgres
- Create a managed Postgres (Render, Railway, Supabase, Neon). Note host, port, db, user, password, and whether SSL is required.

### 2) Configure Backend Environment
- Create backend `.env` (or provider env vars) with:
  - `NODE_ENV=production`
  - `PORT=5000` (or provider default)
  - `DB_HOST=<your_host>`
  - `DB_PORT=<your_port>`
  - `DB_NAME=<your_db>`
  - `DB_USER=<your_user>`
  - `DB_PASSWORD=<your_password>`
  - `JWT_SECRET=<a-strong-secret>`
  - `FRONTEND_URL=https://unispider.vercel.app`
  - (Optional) `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX_REQUESTS`
- If your Postgres enforces SSL, we’ll add `dialectOptions.ssl` in Sequelize config or use a non-SSL connection string where supported.

### 3) Deploy Backend API
- Choose host (Render/Railway preferred for Express). Configure:
  - Build/Start: `npm install` then `node server.js`
  - Persistent environment vars from step 2
  - Health check: `/health` should return status OK
- On first boot, the app syncs models and seeds demo users automatically.

### 4) Wire Frontend To Backend
- Set frontend production vars:
  - `VITE_API_BASE_URL=https://<your-backend-domain>/api`
  - Disable demo mode: `VITE_DEMO_MODE=false`
- Redeploy frontend on Vercel.

### 5) Security & CORS
- Confirm `FRONTEND_URL` matches the Vercel domain (and any preview domains, if needed).
- Verify rate limit behavior; adjust if too strict.

### 6) Verification
- Test login: `admin@unispider.com / 123456`, `faculty@unispider.com / 123456`, `student@unispider.com / 123456` → receive JWT and correct role.
- Test `GET /api/auth/profile` with `Authorization: Bearer <token>` → returns user info.
- Frontend: login routes to Admin/Faculty/Student views (frontend/src/App.jsx:52–58).

### 7) Optional Enhancements
- Support a single `DATABASE_URL` env (with SSL) in Sequelize.
- Add backups and monitoring on the DB provider.

## Deliverables After Approval
- Backend deployed and reachable at a stable URL.
- Frontend updated to use the backend API and demo mode disabled.
- Verified authentication for admin/faculty/student.
- Short report with the URLs and test results.