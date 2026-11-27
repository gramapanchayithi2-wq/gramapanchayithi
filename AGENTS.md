<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Kondalaveru Opinion Board — agent notes

Village election opinion board for Kondalaveru Gram Panchayat (Badam, Bhagirathipuram Agraharam,
Kondalaveru — ~1,800 real named neighbours). Telugu-first, mobile. Next 16 + React 19 + Supabase
Postgres + Tailwind v4, deployed on Vercel.

**Setup, deploy, and the full file map are in `README.md`.** This file is only what will break the
app if you don't know it.

## Never break these

1. **Opinion text reaches the public page only through `getPublicBoard()`** (`lib/queries.ts`), and
   only when `app_settings.opinions_public` is true. Never add `'use cache'` to it or to anything it
   calls — a cached private/public read is exactly how opinions leak. `listAllOpinions()` serves the
   session-gated admin page. There is no third reader of that table.
2. **Never import `@/lib/db` from a `'use client'` file** — it holds the service-role key. Types live
   in `@/lib/types`. Check: `grep -rl '"use client"' app components | xargs grep -l '@/lib/db'` must
   print nothing.
3. **Never silently capture identity.** `ask_name`/`ask_village` default to `'off'`; when off the
   field is not rendered *and* the server stores nothing. `device_stats` is anonymous with no key
   linking it to opinions — keep it that way.
4. **Never touch `.env.local`** — the owner fills it in. `.env.example` is the template. Never commit
   a secret, and never give one a `NEXT_PUBLIC_` prefix.

## Next 16 gotchas

`cacheComponents: true` is set in `next.config.ts`, so:

- No `export const dynamic | revalidate | fetchCache | runtime` — build error. Leave reads uncached
  and put them inside `<Suspense>`.
- Reading `cookies()` outside a `<Suspense>` boundary — build error. `/` and `/admin` already follow
  this shape; copy it for new pages.
- `middleware.ts` is now `proxy.ts`. `cookies()`, `params`, `searchParams` are async.
- `'use cache'` is opt-in and used nowhere here. Don't start.
- Read `node_modules/next/dist/docs/` before writing unfamiliar Next code.

**React 19 resets a form's DOM fields when its action completes.** Any form that echoes values back
must key its fields on the action result and re-seed from the returned values — see
`components/opinion-form.tsx`. Otherwise a submit rejected on one field silently clears the others.

## Schema

`supabase/schema.sql` is pasted into the Supabase SQL Editor by a non-developer. It must work twice
and upgrade an existing database without data loss. Order is load-bearing: **tables → MIGRATION →
views.**

- **Never add a new column to the CREATE TABLE section.** `IF NOT EXISTS` skips the whole statement on
  an existing table, so the column never appears. Add it guarded in the MIGRATION block instead.
- Views may reference a new column only after the migration creates it.
- Test a schema change against a **reconstruction of the previous schema with rows in it** — never a
  fresh database. A fresh test passes while the migration is broken; that bug shipped once.

## Verify before claiming it works

Build passing is not enough — two real bugs here compiled cleanly.

1. `npm run build` and `npx eslint .` (should be silent).
2. Drive it in a browser at a **375px** viewport. Hydration bugs are invisible to curl.
3. For anything touching the reveal gate, check the **negative**: with `opinions_public = false`,
   opinion text and collected names must be *absent from the response body*, not merely hidden by CSS.

## Conventions

- Telugu is the default language. Every string lives in `lib/i18n.ts`; the English table is the source
  of truth and the Telugu table is typed to require all keys, so a missing translation fails the build.
- The Telugu **place names in that file are unverified transliterations** — flag them, don't trust them.
- Server Components by default; only seven files use `'use client'`.
- Comments explain **why**, especially where the code looks odd.
- No analytics, ads, tracking scripts or third-party embeds.
