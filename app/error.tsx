"use client";

import { useEffect } from "react";

/**
 * Shown when the board cannot talk to its database.
 *
 * The overwhelmingly likely cause is an incomplete .env.local, which is the
 * first thing anyone hits when running this locally — so this screen says so,
 * names the missing variable, and gives the fix. A generic "something went
 * wrong" here would be actively unhelpful.
 *
 * Secrets are never rendered: only the variable's *name* is shown, and a
 * database error message is reduced to its first line.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Board failed to render", error);
  }, [error]);

  const message = (error.message ?? "").split("\n")[0].slice(0, 300);
  const isSetup = error.name === "ConfigError" || /environment variable/i.test(message);
  const isDatabase = /database|supabase|relation|schema|fetch failed/i.test(message);

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pt-10 pb-16">
      <div className="card p-5">
        {isSetup ? (
          <>
            <h1 className="text-lg font-bold">Setup is not finished</h1>
            <p className="text-ink-2 mt-2 text-sm">
              The board started, but it has no database to read from yet.
            </p>

            <pre
              className="mt-3 overflow-x-auto rounded-lg border p-3 text-xs"
              style={{ borderColor: "var(--danger)", background: "var(--danger-soft)", color: "var(--danger)" }}
            >
              {message}
            </pre>

            <ol className="text-ink-2 mt-3 flex list-decimal flex-col gap-2 pl-5 text-sm">
              <li>
                In this folder run:
                <pre
                  className="mt-1 overflow-x-auto rounded border p-2 text-xs"
                  style={{ borderColor: "var(--line)", background: "var(--surface-2)" }}
                >
                  cp .env.example .env.local
                </pre>
              </li>
              <li>
                Open <code className="font-semibold">.env.local</code> and fill in all five values.
                The Supabase ones come from your project&apos;s{' '}
                <span className="font-semibold">Settings → API</span> page.
              </li>
              <li>Stop the server (Ctrl+C) and run <code className="font-semibold">npm run dev</code> again — env changes need a restart.</li>
              <li>
                Make sure <code className="font-semibold">supabase/schema.sql</code> has been run in
                your project&apos;s SQL Editor.
              </li>
            </ol>

            <p className="hint mt-3">
              Full walkthrough: the <span className="font-semibold">Setting it up</span> section of
              README.md.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-lg font-bold">తాత్కాలికంగా సమస్య ఉంది</h1>
            <p className="text-ink-2 mt-2 text-sm">
              బోర్డును తెరవలేకపోయాము. దయచేసి కొద్దిసేపటి తర్వాత మళ్ళీ ప్రయత్నించండి.
            </p>
            <h2 className="mt-4 text-base font-bold">Something went wrong</h2>
            <p className="text-ink-2 mt-1 text-sm">
              The board could not be loaded. Please try again in a little while.
            </p>
            {isDatabase ? (
              <p className="hint mt-2">
                The database could not be reached. If you are setting this up, check the Supabase
                values in <code className="font-semibold">.env.local</code> and confirm{' '}
                <code className="font-semibold">supabase/schema.sql</code> has been run.
              </p>
            ) : null}
          </>
        )}

        {!isSetup ? (
          <button type="button" className="btn btn-primary mt-4" onClick={reset}>
            మళ్ళీ ప్రయత్నించండి · Try again
          </button>
        ) : null}
      </div>
    </main>
  );
}
