// Hirely API server (Node.js + Express). It also serves the built React front end from
// ../dist, so the site and the API share one address and the login cookie works
// without a custom domain.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { initDb } from './db.js';
import { initStorage, localCvPath } from './storage.js';
import { loadSession } from './auth.js';
import { ApiError } from './util.js';
import { seedAdmin, seedSampleData, seedSkills } from './seed.js';
import { checkJobKey, runDailyJob } from './jobs.js';
import authRoutes from './routes/auth.js';
import accountRoutes from './routes/account.js';
import listingRoutes from './routes/listings.js';
import applicationRoutes from './routes/applications.js';
import employerRoutes from './routes/employer.js';
import adminRoutes from './routes/admin.js';
import communityRoutes from './routes/community.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(here, '..', 'dist');
const production = process.env.NODE_ENV === 'production';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // Render sits in front of the app; this gives the real client IP for rate limits

// CI-1: redirect plain HTTP to HTTPS when hosted.
if (production) {
  app.use((req, res, next) => {
    if (req.secure || req.path === '/api/health') return next();
    res.redirect(301, `https://${req.get('host')}${req.originalUrl}`);
  });
}

app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// SEC-15: refuse any data-changing request whose Origin is not this site.
app.use((req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next(); // browsers always send Origin on cross-site requests; tools such as the daily trigger do not
  let ok = false;
  try {
    const host = req.get('x-forwarded-host') || req.get('host');
    ok = new URL(origin).host === host;
  } catch {
    ok = false;
  }
  if (!ok) return res.status(403).json({ error: 'This request was refused.' });
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.get('/api/config', (req, res) => res.json({ teamEmail: process.env.TEAM_EMAIL || 'hirely.team@example.com' }));

app.post('/api/jobs/daily', async (req, res) => {
  checkJobKey(req);
  const result = await runDailyJob();
  console.log('Daily job finished:', JSON.stringify(result));
  res.json(result);
});

// Local development only: CVs saved on disk, opened through a 5-minute signed link.
app.get('/api/files/cv/:name', (req, res) => {
  const file = localCvPath(req.params.name, req.query.exp, req.query.sig);
  if (!file) return res.status(404).json({ error: 'This link has expired or is not valid.' });
  res.set('Cache-Control', 'no-store');
  res.type('application/pdf').sendFile(file, { dotfiles: 'allow' });
});

app.use('/api', loadSession);
app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api', listingRoutes);
app.use('/api', applicationRoutes);
app.use('/api/employer', employerRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', communityRoutes);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// The React front end (production build). Unknown paths return index.html so the router can handle them.
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get('/{*splat}', (req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

// UI-4: plain-English errors only; technical details go to the server log, never to the user.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, field: err.field, code: err.code });
  }
  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') {
    return res.status(400).json({ error: 'The request could not be read. Please try again.' });
  }
  console.error(`Error on ${req.method} ${req.path}:`, err?.message || err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});

async function start() {
  const dbKind = await initDb();
  const storageKind = await initStorage();
  await seedSkills();
  await seedAdmin();
  await seedSampleData();
  if (production && dbKind !== 'postgres') console.warn('WARNING: DATABASE_URL is not set, so data is kept only on this server and will be lost on restart.');
  if (production && storageKind !== 'supabase') console.warn('WARNING: Supabase Storage keys are not set, so CVs are kept only on this server and will be lost on restart.');
  const port = Number(process.env.PORT) || 3001;
  app.listen(port, () => console.log(`Hirely API listening on port ${port} (database: ${dbKind}, CV storage: ${storageKind}).`));
}

start().catch((err) => {
  console.error('Hirely could not start:', err.message);
  process.exit(1);
});
