import { env, ConfigError } from "@/lib/config";

/**
 * Recognises the failure modes you hit while setting this up, so the board can
 * say what is actually wrong instead of "something went wrong".
 *
 * This runs on the *server*, and the result is rendered as ordinary markup.
 * That is deliberate: Next.js replaces a server error's message with a generic
 * one before it reaches the browser in production, so a screen that inspected
 * `error.message` on the client would work locally and then go silent in
 * production — exactly when you would want it.
 */

export type SetupIssueKind = "env" | "missing-tables" | "bad-key" | "unreachable";

export type SetupIssue = {
  kind: SetupIssueKind;
  /** For `env`: which variable is missing. */
  variable?: string;
  /** The underlying message, first line only. Never contains a secret. */
  detail: string;
};

export function classifySetupIssue(error: unknown): SetupIssue | null {
  if (error instanceof ConfigError) {
    return {
      kind: "env",
      variable: error.variable,
      detail: error.message.split("\n")[0].slice(0, 300),
    };
  }

  const message = error instanceof Error ? error.message : String(error);
  const firstLine = message.split("\n")[0].slice(0, 300);

  // The schema script has not been run in the Supabase project.
  if (
    /relation .* does not exist|could not find the table|schema cache|does not exist in the schema/i.test(
      message,
    )
  ) {
    return { kind: "missing-tables", detail: firstLine };
  }

  // The service_role key is wrong, or the url points at the wrong project.
  if (/invalid api key|no api key found|jwt|unauthorized|permission denied/i.test(message)) {
    return { kind: "bad-key", detail: firstLine };
  }

  // Could not reach Supabase at all.
  if (/fetch failed|enotfound|getaddrinfo|econnrefused|etimedout|network/i.test(message)) {
    return { kind: "unreachable", detail: firstLine };
  }

  return null;
}

/**
 * Checks that every required variable is present and usable.
 *
 * Used by the admin page before it offers a login form — without these there
 * is no password to check against and no session to sign, so presenting a
 * password box would only waste your time. Returns the first problem found.
 */
export function checkEnvironment(): SetupIssue | null {
  const readers: Array<() => string> = [
    env.supabaseUrl,
    env.supabaseServiceRoleKey,
    env.adminPassword,
    env.sessionSecret,
    env.ipHashSalt,
  ];

  for (const read of readers) {
    try {
      read();
    } catch (error) {
      const issue = classifySetupIssue(error);
      if (issue) return issue;
    }
  }

  return null;
}
