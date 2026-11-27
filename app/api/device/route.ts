import { createHash } from "node:crypto";
import { env } from "@/lib/config";
import { db } from "@/lib/db";
import { readDevice } from "@/lib/devices";

/**
 * A modest brake on the beacon.
 *
 * This is an unauthenticated endpoint that writes a row, so without a limit
 * anyone could inflate the table and skew the very numbers the data exists to
 * inform. In-memory and per-instance, like the login throttle — it resets on
 * deploy and does not coordinate between instances. That is proportionate for
 * a spam brake on a village board; the real protection is that nothing here is
 * worth attacking.
 */
const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 6;
const recent = new Map<string, number[]>();

function throttled(headers: Headers): boolean {
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    "unknown";
  const key = createHash("sha256").update(`${env.ipHashSalt()}|${ip}`).digest("hex").slice(0, 32);

  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const hits = (recent.get(key) ?? []).filter((at) => at > cutoff);

  // Keep the map from growing without bound on a long-lived instance.
  if (recent.size > 5000) recent.clear();

  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(key, hits);
    return true;
  }

  hits.push(now);
  recent.set(key, hits);
  return false;
}

/**
 * Records one anonymous device observation.
 *
 * Called by a small beacon on page load. What is stored is the device profile
 * only — never an IP, never a cookie, never a link to an opinion. See the
 * comment on the device_stats table for why that separation is deliberate.
 *
 * This is a fire-and-forget endpoint: it always answers 204, and a storage
 * failure is logged rather than surfaced, because nothing on the page depends
 * on it.
 */
export async function POST(request: Request) {
  try {
    const headers = request.headers;
    if (throttled(headers)) return new Response(null, { status: 204 });

    const info = readDevice(headers);
    // A bot or a command-line client: not a design signal, so do not record it.
    if (!info) return new Response(null, { status: 204 });

    // Screen size comes from the browser rather than the headers, because
    // those two numbers are what actually decide a layout. Bounded so a
    // nonsense value cannot be stored.
    let screenWidth: number | null = null;
    let dpr: number | null = null;

    try {
      const body: unknown = await request.json();
      if (body && typeof body === 'object') {
        const raw = body as { w?: unknown; d?: unknown };
        const width = Number(raw.w);
        const ratio = Number(raw.d);

        if (Number.isFinite(width) && width > 0 && width <= 10000) {
          screenWidth = Math.round(width);
        }
        if (Number.isFinite(ratio) && ratio > 0 && ratio <= 10) {
          dpr = Math.round(ratio * 100) / 100;
        }
      }
    } catch {
      // No body, or not JSON: the header-derived fields are still worth
      // keeping, so carry on.
    }

    const lang = headers.get('accept-language')?.split(',')[0]?.slice(0, 12) ?? null;

    const { error } = await db().from('device_stats').insert({
      device_class: info.deviceClass,
      os: info.os,
      os_version: info.osVersion,
      model: info.model,
      screen_width: screenWidth,
      dpr,
      lang,
    });

    if (error) console.error('device_stats insert failed:', error.message);
  } catch (error) {
    console.error('device beacon failed:', error);
  }

  // Always the same answer. The browser does not wait for it and there is
  // nothing useful to report back.
  return new Response(null, { status: 204 });
}
