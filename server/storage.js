// CV file storage (REQ-F7-4, SEC-7). In production: a private Supabase Storage
// bucket, opened only through signed links that expire after 5 minutes.
// Without Supabase keys (local development) files go to server/.data/cvs and are
// served by the API through an HMAC-signed link with the same 5-minute expiry.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const here = path.dirname(fileURLToPath(import.meta.url));
const BUCKET = 'cvs';
const LINK_SECONDS = 300;
let supabase = null;
const localDir = path.join(here, '.data', 'cvs');
const localSecret = crypto.randomBytes(32);

export async function initStorage() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: buckets, error } = await supabase.storage.listBuckets();
    if (error) throw new Error(`Supabase Storage is not reachable: ${error.message}`);
    if (!buckets.some((b) => b.name === BUCKET)) {
      const created = await supabase.storage.createBucket(BUCKET, { public: false, fileSizeLimit: 2097151 });
      if (created.error) throw new Error(`Could not create the private CV bucket: ${created.error.message}`);
    } else if (buckets.find((b) => b.name === BUCKET).public) {
      await supabase.storage.updateBucket(BUCKET, { public: false });
    }
    return 'supabase';
  }
  fs.mkdirSync(localDir, { recursive: true });
  return 'local';
}

export async function saveCv(name, buffer) {
  if (supabase) {
    const { error } = await supabase.storage.from(BUCKET).upload(name, buffer, {
      contentType: 'application/pdf',
      upsert: false,
    });
    if (error) throw new Error(`CV upload failed: ${error.message}`);
    return;
  }
  fs.writeFileSync(path.join(localDir, name), buffer);
}

export async function deleteCvs(names) {
  const list = names.filter(Boolean);
  if (!list.length) return;
  if (supabase) {
    const { error } = await supabase.storage.from(BUCKET).remove(list);
    if (error) throw new Error(`CV delete failed: ${error.message}`);
    return;
  }
  for (const name of list) fs.rmSync(path.join(localDir, path.basename(name)), { force: true });
}

export async function signedCvUrl(name) {
  if (supabase) {
    const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(name, LINK_SECONDS);
    if (error) throw new Error(`Could not create the CV link: ${error.message}`);
    return data.signedUrl;
  }
  const exp = Date.now() + LINK_SECONDS * 1000;
  const sig = crypto.createHmac('sha256', localSecret).update(`${name}.${exp}`).digest('hex');
  return `/api/files/cv/${encodeURIComponent(name)}?exp=${exp}&sig=${sig}`;
}

// Local mode only: checks the signature and expiry, then returns the file path.
export function localCvPath(name, exp, sig) {
  if (supabase) return null;
  const safe = path.basename(name);
  if (safe !== name || !/^[0-9a-f-]+\.pdf$/.test(safe)) return null;
  const expected = crypto.createHmac('sha256', localSecret).update(`${safe}.${exp}`).digest('hex');
  const given = Buffer.from(String(sig || ''), 'utf8');
  const want = Buffer.from(expected, 'utf8');
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
  if (!(Number(exp) > Date.now())) return null;
  const file = path.join(localDir, safe);
  return fs.existsSync(file) ? file : null;
}
