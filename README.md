# Hirely

Hirely is a web platform where GIKI students find **verified remote part-time work**. Employers register and
an administrator checks every employer and every listing before students can see them. Students search, apply
with a PDF CV, and track every application in one place.

Course project of Group 6, CS-325 Software Engineering, GIKI. It is not an official GIKI service.

## Roles

| Role | What they can do |
| --- | --- |
| Student (`@giki.edu.pk` email) | Search and filter verified listings, apply with a PDF CV (under 2 MB) and a note, track applications and follow-up dates, report listings, request mentor sessions, take part in discussions |
| Employer | Register (checked by the administrator), create and edit listings (each one reviewed), review applications, move them through Submitted, Under review, Shortlisted, Accepted or Rejected |
| Administrator | Verify or reject employers and listings, handle reports, suspend employers, remove listings, manage mentors and forward their requests, moderate discussions, issue password reset links, read the action log |

## Technology

- **Front end:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui (`src/`)
- **API:** Node.js and Express (`server/`)
- **Database:** PostgreSQL on Supabase (local development uses an embedded PGlite database)
- **CV files:** Supabase Storage, private bucket `cvs`, opened through 5-minute signed links
- **Hosting:** one Render web service that serves both the site and the API from the same address
- **Daily job:** GitHub Actions (`.github/workflows/daily-job.yml`)

## Run it on your computer

Needs Node.js 20 or newer.

```bash
npm install
cp .env.example .env     # then fill in ADMIN_PASSWORD, SEED_PASSWORD and DAILY_JOB_KEY
npm run dev              # API on http://localhost:3001, site on http://localhost:5173
```

With `DATABASE_URL` and the `SUPABASE_*` keys left empty, data is kept in `server/.data/` (delete that folder
to start again).

To run it the way it runs online:

```bash
npm run build
npm start                # http://localhost:3001
```

## Settings

All settings are environment variables; `.env.example` lists them with notes. The administrator account and
(optionally) the sample data are created when the server starts.

## Folder guide

```
server/
  index.js          Express app: security headers, routes, serves the built site
  schema.sql        Database tables (applied automatically at start-up)
  auth.js           Sessions, cookie, role checks
  routes/           auth, account, listings, applications, employer, admin, community
  jobs.js           Daily job (close listings, delete old CVs, clean up)
  seed.js           Administrator account and sample data
  storage.js        CV storage (Supabase or local folder)
src/app/
  pages/public      Landing, log in, sign-up, password reset, privacy notice, help
  pages/student     Search, listing, apply, tracker, mentors, discussions
  pages/employer    Account status, listings, listing form, applications
  pages/admin       Review queues and moderation
  lib/api.ts        All calls to the API
```

## Known differences from the SRS

Hirely has no domain name of its own, so it cannot send email. Account activation, emailed password resets,
confirmation and reminder emails are replaced as follows: students set their password when they sign up,
password reset links are made by the administrator, and mentor requests are forwarded by the team.
