import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '@/lib/config';

/**
 * The one and only database client. SERVER-ONLY.
 *
 * It uses the service_role key (or, on newer Supabase projects, the sb_secret_
 * key, which fills the same role), and that bypasses Row Level Security. That
 * is intentional: every table has RLS on with no policies, so the anon key can
 * read nothing at all. All database work happens in this process, and the
 * reveal gate is enforced in our own code rather than trusted to the client.
 *
 * Because this module reads a secret from the environment, no file marked
 * 'use client' may import it — not even for a type. The domain types live in
 * `@/lib/types` precisely so that is possible; import them from there in any
 * client component.
 */
let cached: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!cached) {
    cached = createClient(env.supabaseUrl(), env.supabaseServiceRoleKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { 'x-application-name': 'kondalaveru-opinions' } },
    });
  }
  return cached;
}

// Re-exported for the convenience of server-side callers, which need the client
// and the types together. Client components must import from '@/lib/types'.
export type {
  AppSettings,
  AskLevel,
  Nominee,
  Opinion,
  OpinionTopic,
  Post,
  PostKind,
} from '@/lib/types';
