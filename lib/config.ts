/**
 * Environment configuration.
 *
 * These are read lazily (through functions, not at module scope) so that
 * `next build` succeeds on a machine with no .env.local — the error surfaces
 * on the first actual request instead, with a message that says what to do.
 */

/**
 * Thrown when a required environment variable is missing or unusable.
 *
 * Pages catch this specifically so that a half-finished setup produces
 * instructions rather than a generic "something went wrong" — the first thing
 * anyone hits when running this locally is a missing .env.local.
 */
export class ConfigError extends Error {
  readonly variable: string;

  constructor(variable: string, message: string) {
    super(message);
    this.name = 'ConfigError';
    this.variable = variable;
  }
}

function required(name: string, hint: string): string {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    throw new ConfigError(
      name,
      `Missing environment variable ${name}.\n` +
        `Copy .env.example to .env.local and fill it in — ${hint}`,
    );
  }
  return raw.trim();
}

function requiredLong(name: string, minLength: number, hint: string): string {
  const value = required(name, hint);
  if (value.length < minLength) {
    throw new ConfigError(
      name,
      `Environment variable ${name} is too short (${value.length} characters).\n` +
        `Use at least ${minLength} characters — ${hint}`,
    );
  }
  return value;
}

export const env = {
  supabaseUrl: () => required('SUPABASE_URL', 'the Project URL from Supabase → Settings → API.'),

  /**
   * service_role key. Bypasses Row Level Security, so it must never reach
   * the browser. Nothing in this codebase reads it outside of server code.
   */
  supabaseServiceRoleKey: () =>
    required('SUPABASE_SERVICE_ROLE_KEY', 'the service_role key from Supabase → Settings → API.'),

  adminPassword: () =>
    requiredLong('ADMIN_PASSWORD', 10, 'the password you will type at /admin.'),

  sessionSecret: () =>
    requiredLong(
      'SESSION_SECRET',
      32,
      'a random string. Generate one with: openssl rand -hex 32',
    ),

  ipHashSalt: () => required('IP_HASH_SALT', 'any random string. Try: openssl rand -hex 16'),
};
