#!/usr/bin/env node
/**
 * Checks the whole setup in one command:  npm run doctor
 *
 * Reports on each piece in turn — are the variables present, does the URL's
 * host exist, does the key work, have the tables been created — and says what
 * to do about whatever fails.
 *
 * It NEVER prints a secret value. A key is reported only by its length and
 * which kind it is, since that is exactly what you need to know and nothing
 * more.
 *
 * Usage:
 *   npm run doctor
 *   npm run doctor -- --env-file=.env.local.someother
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lookup } from 'node:dns/promises';

const REQUIRED = [
  ['SUPABASE_URL', 'the Project URL, from Supabase -> Settings -> General'],
  ['SUPABASE_SERVICE_ROLE_KEY', 'the Secret key (sb_secret_...), from Settings -> API Keys'],
  ['ADMIN_PASSWORD', 'the password you will type at /admin (10+ characters)'],
  ['SESSION_SECRET', 'a random string (openssl rand -hex 32)'],
  ['IP_HASH_SALT', 'a random string (openssl rand -hex 16)'],
];

const MIN_LENGTH = { ADMIN_PASSWORD: 10, SESSION_SECRET: 32 };

const args = process.argv.slice(2);
const envArg = args.find((a) => a.startsWith('--env-file='));
const envPath = resolve(process.cwd(), envArg ? envArg.split('=')[1] : '.env.local');

let fail = 0;

function ok(label, detail = '') {
  console.log(`  ✓ ${label}${detail ? `  (${detail})` : ''}`);
}
function bad(label, how) {
  fail++;
  console.log(`  ✗ ${label}`);
  if (how) console.log(`      -> ${how}`);
}

// ---------------------------------------------------------------------
console.log('\n1. Reading the configuration file\n');

let raw = '';
try {
  raw = readFileSync(envPath, 'utf8');
  ok(`found ${envPath}`);
} catch {
  bad(
    `cannot read ${envPath}`,
    'Run:  cp .env.example .env.local   then fill it in. See README.md, "Setting it up".',
  );
  process.exit(1);
}

/** Parses KEY=value lines, ignoring comments. Values may be quoted. */
function parse(text) {
  const out = {};
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

const config = parse(raw);

/** Describes a secret without revealing it. */
function describeKey(value) {
  if (value.startsWith('sb_secret_')) return 'new-style Secret key';
  if (value.startsWith('sb_publishable_')) return 'new-style Publishable key';
  if (value.startsWith('eyJ')) {
    try {
      const payload = JSON.parse(Buffer.from(value.split('.')[1], 'base64url').toString());
      if (payload.role) return `legacy JWT, role="${payload.role}"`;
    } catch {
      /* fall through */
    }
    return 'legacy JWT (role unreadable)';
  }
  return 'unrecognised format';
}

// ---------------------------------------------------------------------
console.log('\n2. Checking the variables are filled in\n');

for (const [name, hint] of REQUIRED) {
  const value = config[name];
  if (value === undefined) {
    bad(`${name} is missing`, `Add a line:  ${name}=...   (${hint})`);
    continue;
  }
  if (value === '') {
    bad(`${name} is empty`, `Fill it in — ${hint}`);
    continue;
  }
  if (/^change[-_]?me/i.test(value)) {
    bad(`${name} is still the placeholder`, `Replace it with a real value — ${hint}`);
    continue;
  }
  const min = MIN_LENGTH[name];
  if (min && value.length < min) {
    bad(`${name} is too short (${value.length} characters)`, `Use at least ${min} characters`);
    continue;
  }

  if (name === 'SUPABASE_SERVICE_ROLE_KEY') {
    const kind = describeKey(value);
    if (kind === 'new-style Publishable key') {
      bad(
        `${name} is the PUBLISHABLE key, which cannot write to the database`,
        'Use the Secret key instead — it starts with sb_secret_',
      );
      continue;
    }
    if (kind === 'legacy JWT, role="anon"') {
      bad(
        `${name} is the legacy "anon" key, which cannot write to the database`,
        'Use the service_role key instead',
      );
      continue;
    }
    ok(`${name} is set`, kind);
    continue;
  }

  if (name === 'SUPABASE_URL') {
    if (!/^https:\/\//.test(value)) {
      bad(`${name} does not start with https://`, `It must look like https://xxxx.supabase.co`);
      continue;
    }
    ok(`${name} is set`, value);
    continue;
  }

  ok(`${name} is set`, `${value.length} characters`);
}

if (fail > 0) {
  console.log('\nFix the problems above, then run the check again.\n');
  process.exit(1);
}

// ---------------------------------------------------------------------
console.log('\n3. Does the project URL exist?\n');

const baseUrl = config.SUPABASE_URL.replace(/\/+$/, '');
const host = new URL(baseUrl).hostname;

try {
  const { address } = await lookup(host);
  ok(`${host} resolves`, address);
} catch {
  bad(
    `${host} does not exist`,
    'The Project URL is wrong. Open Supabase -> Settings -> General and copy the Project URL exactly. ' +
      'A project that is still being created, or was deleted, also fails here.',
  );
  console.log('');
  process.exit(1);
}

// ---------------------------------------------------------------------
console.log('\n4. Can the app reach the database with this key?\n');

const key = config.SUPABASE_SERVICE_ROLE_KEY;

async function get(path) {
  const url = `${baseUrl}${path}`;
  try {
    const response = await fetch(url, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(20000),
    });
    let body = '';
    try {
      body = (await response.text()).slice(0, 400);
    } catch {
      /* ignore */
    }
    return { status: response.status, body };
  } catch (error) {
    return { status: 0, body: String(error?.message ?? error) };
  }
}

const ping = await get('/rest/v1/');

if (ping.status === 0) {
  bad('no response from the project', `Network problem: ${ping.body}`);
  console.log('');
  process.exit(1);
}
if (ping.status === 401 || ping.status === 403) {
  bad(
    `the project rejected the key (HTTP ${ping.status})`,
    'The Secret key is wrong, or it belongs to a different project than the URL. ' +
      'Copy both from the same project. If you changed the key recently, restart the dev server.',
  );
  console.log('');
  process.exit(1);
}
ok('the project answers', `HTTP ${ping.status}`);

// ---------------------------------------------------------------------
console.log('\n5. Have the tables been created?\n');

const settings = await get('/rest/v1/app_settings?select=id,opinions_public&limit=1');

if (settings.status === 200) {
  let isPublic = null;
  try {
    const rows = JSON.parse(settings.body);
    isPublic = rows[0]?.opinions_public ?? null;
  } catch {
    /* ignore */
  }
  ok('the app_settings table exists', isPublic === null ? '' : `opinions_public=${isPublic}`);

  const posts = await get('/rest/v1/posts?select=id&limit=1');
  if (posts.status === 200) {
    ok('the posts table exists');
  } else {
    bad('the posts table is missing', 'Run supabase/schema.sql again in the SQL Editor');
  }
} else if (/relation|does not exist|schema cache/i.test(settings.body)) {
  bad(
    'the tables have not been created yet',
    'In Supabase open SQL Editor -> New query, paste the whole of supabase/schema.sql, and click Run.',
  );
  console.log('');
  process.exit(1);
} else {
  bad(`could not read app_settings (HTTP ${settings.status})`, settings.body.slice(0, 200));
  console.log('');
  process.exit(1);
}

// ---------------------------------------------------------------------
console.log('\n' + '='.repeat(60));
console.log('Everything checks out. The board should work now.');
console.log('If it still does not, stop the dev server and run npm run dev again,');
console.log('so the environment variables are re-read.');
console.log('='.repeat(60) + '\n');
