import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { env } from '@/lib/config';
import { db } from '@/lib/db';

/**
 * A deliberately small rate limiter for public submissions.
 *
 * IP addresses are never stored — only a salted SHA-256 hash, which is enough
 * to count attempts without keeping anything that identifies a person. For a
 * village of ~1,800 people sharing a handful of connections this is a spam
 * brake, not a security control.
 */

const WINDOW_SECONDS = 10 * 60;
const MAX_PER_WINDOW = 5;
const DAY_SECONDS = 24 * 60 * 60;
const MAX_PER_DAY = 20;
const RETENTION_SECONDS = 2 * 24 * 60 * 60;

function hashIp(ip: string): string {
  return createHash('sha256').update(`${env.ipHashSalt()}|${ip}`).digest('hex');
}

/**
 * Best-effort client IP. On Vercel `x-forwarded-for` is set by the platform.
 * If no header is present we fall back to a single shared bucket, which
 * throttles more aggressively rather than not at all.
 */
async function clientIpHash(): Promise<string> {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for');
  const ip =
    forwarded?.split(',')[0]?.trim() ||
    h.get('x-real-ip')?.trim() ||
    h.get('cf-connecting-ip')?.trim() ||
    'unknown';
  return hashIp(ip);
}

/**
 * True when this caller has been sending too much, too fast.
 *
 * One read covers both windows: the day cap is 20, so at most a handful of
 * rows come back and both counts are derived in memory — cheaper than the two
 * separate count queries this used to issue.
 */
export async function isRateLimited(): Promise<boolean> {
  const ipHash = await clientIpHash();
  const since = new Date(Date.now() - DAY_SECONDS * 1000).toISOString();

  const { data, error } = await db()
    .from('submit_log')
    .select('created_at')
    .eq('ip_hash', ipHash)
    .gte('created_at', since);

  if (error) throw new Error(`Rate limit check failed: ${error.message}`);

  const windowStart = Date.now() - WINDOW_SECONDS * 1000;
  let inWindow = 0;
  for (const row of data ?? []) {
    if (Date.parse(row.created_at) >= windowStart) inWindow += 1;
  }

  return inWindow >= MAX_PER_WINDOW || (data?.length ?? 0) >= MAX_PER_DAY;
}

/** Records a successful submission. Call only after the row is written. */
export async function recordSubmission(): Promise<void> {
  const ipHash = await clientIpHash();

  // The log entry and the tidy-up are independent: the row being pruned is at
  // least two days old, never the one just written, so they can run together
  // instead of as two sequential round trips. Both are still awaited — on a
  // serverless platform an un-awaited promise can be frozen away with the
  // response, and the prune would then silently stop happening.
  const cutoff = new Date(Date.now() - RETENTION_SECONDS * 1000).toISOString();
  await Promise.all([
    db().from('submit_log').insert({ ip_hash: ipHash }),
    db().from('submit_log').delete().eq('ip_hash', ipHash).lt('created_at', cutoff),
  ]);
}
