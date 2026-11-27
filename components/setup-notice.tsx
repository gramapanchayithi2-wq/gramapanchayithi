/**
 * Rendered instead of the board when the database cannot be reached.
 *
 * Written as a Server Component with no hooks, so it works while streaming and
 * in production, where a client-side error boundary only ever receives a
 * digest. It names the actual problem and the fix — the first thing anyone
 * running this locally hits is a missing .env.local, and "something went wrong"
 * would leave them with nothing to go on.
 *
 * Secrets are never shown: only a variable's name, and the first line of a
 * database message.
 */
import type { SetupIssue } from "@/lib/setup";

const SHELL = "mx-auto w-full max-w-2xl px-4 pt-10 pb-16";
const NOTE =
  "mt-3 overflow-x-auto rounded-lg border p-3 text-xs whitespace-pre-wrap";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <main className={SHELL}>
      <div className="card p-5">{children}</div>
    </main>
  );
}

function Path({ children }: { children: React.ReactNode }) {
  return (
    <code
      className="rounded px-1.5 py-0.5 font-mono text-[0.92em]"
      style={{ background: "var(--surface-2)" }}
    >
      {children}
    </code>
  );
}

export default function SetupNotice({ issue }: { issue: SetupIssue }) {
  const heading =
    issue.kind === "env"
      ? "Setup is not finished"
      : issue.kind === "missing-tables"
        ? "The database has no tables yet"
        : issue.kind === "bad-key"
          ? "The database rejected the key"
          : "The database could not be reached";

  return (
    <Frame>
      <h1 className="text-lg font-bold">{heading}</h1>

      <p className="text-ink-2 mt-2 text-sm">
        The board started, but it cannot reach its database. This is a setup step, not a bug in the
        board.
      </p>

      <pre className={NOTE} style={{ borderColor: "var(--danger)", background: "var(--danger-soft)", color: "var(--danger)" }}>
        {issue.variable ? `Missing ${issue.variable}` : issue.detail}
      </pre>

      {issue.kind === "env" ? (
        <ol className="text-ink-2 mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>
            In this folder, run <Path>cp .env.example .env.local</Path>
          </li>
          <li>
            Open <Path>.env.local</Path> and fill in all five values. The two Supabase ones are on
            your project&apos;s <strong>Settings → API</strong> page.
          </li>
          <li>
            Stop the server and run <Path>npm run dev</Path> again — environment changes need a
            restart.
          </li>
        </ol>
      ) : null}

      {issue.kind === "missing-tables" ? (
        <ol className="text-ink-2 mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>
            Open your Supabase project → <strong>SQL Editor</strong> → <strong>New query</strong>.
          </li>
          <li>
            Paste the whole of <Path>supabase/schema.sql</Path> and click <strong>Run</strong>.
          </li>
          <li>Reload this page.</li>
        </ol>
      ) : null}

      {issue.kind === "bad-key" ? (
        <ol className="text-ink-2 mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>
            Check <Path>SUPABASE_URL</Path> and <Path>SUPABASE_SERVICE_ROLE_KEY</Path> in{' '}
            <Path>.env.local</Path>.
          </li>
          <li>
            The key must be the <strong>service_role</strong> secret, not the{' '}
            <strong>anon</strong> public key. They look similar.
          </li>
          <li>
            Both must come from the <em>same</em> Supabase project.
          </li>
        </ol>
      ) : null}

      {issue.kind === "unreachable" ? (
        <ol className="text-ink-2 mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
          <li>
            Check <Path>SUPABASE_URL</Path> is the full project URL, including{' '}
            <Path>https://</Path>.
          </li>
          <li>Check this machine has internet access.</li>
        </ol>
      ) : null}

      <p className="hint mt-3">
        Step-by-step walkthrough: the <strong>Setting it up</strong> section of README.md.
      </p>

      {issue.detail && issue.kind !== "env" ? (
        <details className="mt-3">
          <summary className="hint cursor-pointer">Technical detail</summary>
          <pre className={NOTE} style={{ borderColor: "var(--line)", background: "var(--surface-2)" }}>
            {issue.detail}
          </pre>
        </details>
      ) : null}
    </Frame>
  );
}
