# కొండలవేరు అభిప్రాయాల బోర్డు — Kondalaveru Opinion Board

A small, mobile-first board where villagers of **Badam**, **Bhagirathipuram Agraharam** and
**Kondalaveru** can write what they think about the candidates standing in the Kondalaveru Gram
Panchayat election — and where you decide, with one switch, when those opinions become public.

Telugu is the default language. A switch in the header turns the whole interface into English.

---

## How it works

The board has two phases, and only you decide when the second one starts.

**Phase 1 — collecting.** Villagers open the site and write an opinion. They can see how many
opinions have come in *per category* — Sarpanch, ward members, opinions about the election — but not a single
word of what anyone wrote, and never a total beside an individual candidate. Nothing is public.

**Phase 2 — published.** When you are ready, you log in at `/admin` and press
*Make opinions public*. Every opinion appears at once. You can still hide or delete any single
opinion afterwards, and switch the whole board back to private if you need to.

The form asks for nothing about the writer by default. If you want names or villages, switch them
on under *Writer's details* in the admin panel — each can be off, optional, or required.

While the board is private, opinion text never leaves the server. It is not hidden with CSS or
sent to the browser and concealed — the page simply is not given the text.

---

## Setting it up

### 1. Database (Supabase)

1. Create a project at [supabase.com](https://supabase.com). Pick the **Mumbai** region if
   offered — it is the closest to Andhra Pradesh.
2. In the dashboard, open **SQL Editor → New query**.
3. Paste the entire contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.

   This creates the tables, seeds the Sarpanch post plus wards 1–10, and locks everything down.
   It is safe to run again — every statement is idempotent.
4. Go to **Settings → API** and copy two values:
   - **Project URL**
   - **`service_role` secret** (under "Project API keys"). This one bypasses all security rules,
     so treat it like the keys to your house.

### 2. Run it locally

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Where it comes from |
|---|---|
| `SUPABASE_URL` | the Project URL you copied |
| `SUPABASE_SERVICE_ROLE_KEY` | the `service_role` secret you copied |
| `ADMIN_PASSWORD` | make one up — **use at least 20 characters** |
| `SESSION_SECRET` | `openssl rand -hex 32` |
| `IP_HASH_SALT` | `openssl rand -hex 16` |

Then:

```bash
npm install
npm run dev
```

- Public board: <http://localhost:3000>
- Admin panel: <http://localhost:3000/admin>

If you open either page before `.env.local` is filled in, you'll get a **Setup is not finished**
screen naming the variable that's missing and the step to fix it, rather than a blank error. Once
the five values are in, stop the server and start it again — environment changes need a restart.

### If something is wrong, run the doctor

```bash
npm run doctor
```

This checks the whole setup in one pass — are all five variables present and filled in, does the
Project URL's hostname actually exist, does the key authenticate, have the tables been created —
and tells you what to do about whatever fails. It never prints a secret value; it reports a key
only by its length and which kind it is.

### Getting the two Supabase values

Both live in your Supabase project dashboard, and they must come from the **same** project.

| Value | Where |
|---|---|
| `SUPABASE_URL` | **Settings → General → Project URL**. Or click the green **Connect** button in the top bar. Looks like `https://abcdefghijklmnop.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | **Settings → API Keys → Secret keys**, the row named `default`. Click the eye icon, then copy. Starts with `sb_secret_` |

**Use the Secret key, not the Publishable key.** The Publishable key (`sb_publishable_…`) is
read-only and the dashboard says it can be shared publicly — it cannot write to the database, so
opinions would never save. Older projects show the same pair as `service_role` and `anon`.

`SUPABASE_URL` is safe to share. The **Secret key is not** — keep it in `.env.local` only, and
never in a file that gets committed to GitHub, in a message, or with a `NEXT_PUBLIC_` prefix.
A `NEXT_PUBLIC_` prefix would ship it to every visitor's browser.

### 3. Put it online (Vercel)

1. Push this folder to a GitHub repository.
2. At [vercel.com](https://vercel.com) choose **Add New → Project** and import that repository.
   Vercel detects Next.js on its own — leave the build settings alone.
3. Before the first deploy, open **Environment Variables** and add the same five variables from
   `.env.local`, for **Production** and **Preview**.

   `SUPABASE_SERVICE_ROLE_KEY` must be stored exactly as written — **never** rename it with a
   `NEXT_PUBLIC_` prefix. That prefix would ship the key to every visitor's browser.
4. Deploy. Add your own domain under **Settings → Domains** if you want one.
5. Set the server region to match the database: **Settings → Functions → Function Region →
   Mumbai (`bom1`)**. The default is Washington DC, and leaving it there means every page load
   waits on a round trip from America to Mumbai and back. This is the single biggest speed
   difference you can make, and it is one dropdown.

You will want to set `ADMIN_PASSWORD` to something different in production than the one you used
locally.

---

## Running the election day

### Entering the candidates

The official **Form IX** list of contesting candidates is published by the Returning Officer
*after withdrawals close*. There is no usable public API for it — the Election Commission's
candidate endpoint is a CSRF-protected HTML form that returns a page, not data — so names are
typed in by hand.

In **/admin**, use *Add a candidate*. Pick the post (Sarpanch or a ward), then type the name.
Add the Telugu spelling and the allotted symbol if you want them shown.

The list of candidates below it is collapsed to one row each. Click the arrow on a row to open
the editor and change the name, reorder, hide, or delete.

A candidate you untick under *Show on the public board* disappears from the site without being
deleted, and their opinions are kept.

### Reading the board

Each candidate is one collapsed row. Click the arrow to read what people wrote about that person;
the opinions are numbered in order. With thirty candidates on the sheet, this keeps the page a
list of names rather than a wall of text.

Ward members are grouped under their ward, and each ward is labelled with the village it sits in —
with a ward member you also want to know which place they are from. The form asks for the ward
first, shows the village, then lists the people standing there.

### Publishing

**Publishing control → Make opinions public.** The button asks for confirmation, because once
your neighbours have read something, hiding it again is not really an undo.

**Publishing schedule** (just below the switch) lets you set the date you plan to publish and an
optional short message — in Telugu, English, or both. While opinions are still private the board
shows that message and the date, so villagers know when to come back. Setting a date does **not**
publish anything by itself: the reveal still happens only when you press *Make opinions public*.

### Stopping opinions

**Opinion writing → Stop accepting opinions.** Closes the form and refuses any new opinion, while
changing nothing that has already been collected and nothing about whether the board is public — it
only decides whether more opinions can come in. **Accept opinions again** reopens it, so it is safe
to switch on and off.

### Moderating

Every opinion on the admin page has **Hide** and **Delete**.

- **Hide** removes it from the public board but keeps it in the database, so you can put it back.
- **Delete** is permanent, and asks first.

Opinions are split into three groups — about the Sarpanch candidates, about the ward candidates,
and opinions about the election. The admin page shows whatever the writer supplied, if you had the name or
village field switched on.

---

## What is recorded about visitors

Two things, and neither identifies anyone:

**For spam prevention** — a salted hash of the IP address, in `submit_log`. The raw IP is never
stored, and hashes are deleted after two days. This is what the rate limiter counts.

**For design decisions** — one anonymous row per visit in `device_stats`: device type, operating
system and version, device model where the browser reports one, screen width, pixel ratio, and
language. Shown to you as totals under **Devices** in the admin panel, so you can see which
screens the board actually needs to work well on.

The important part: **`device_stats` is not linked to opinions.** There is no opinion id on it and
no key to join on, deliberately. A device model plus a timestamp plus a village would narrow a
writer down badly in a village of 1,800 people, and design decisions only need totals.

Nothing else is captured. No name, no phone number, no contacts, no location — a browser cannot
read those, and the app never asks for them unless you switch the name and village fields on.

Two honest caveats:

- The **Model** column is often blank. Android Chrome usually reports it; iOS Safari never does,
  by Apple's design. Screen width is the row that actually drives layout decisions.
- The name and village fields are **off by default**, so by default nothing at all about a writer
  is stored.

If someone asks what the site collects, that is the accurate answer.

---

## Things to check before you share the link

**The Telugu place names.** They are a best-effort transliteration and should be confirmed by
someone local. They live in one place, [`lib/i18n.ts`](lib/i18n.ts), in the `VILLAGES` list at the
top, and are used everywhere on the site:

| | currently written as |
|---|---|
| Badam | బాదం |
| Bhagirathipuram Agraharam | భగీరథిపురం అగ్రహారం |
| Kondalaveru | కొండలవేరు |

The polling and counting dates in the footer are also plain strings in that file
(`pollingDate`, `countingDate`) — update them if the schedule moves.

**The disclaimer.** The footer states plainly that this is a board of villagers' personal
opinions, not a government or Election Commission website, and that each opinion is only the view
of whoever wrote it. Please leave it there — during an election it is the single most useful
sentence on the page.

---

## Notes for whoever maintains this

If you are an AI agent, read [`AGENTS.md`](AGENTS.md) first — it is the short list of rules that must
not be broken. This section is the fuller explanation for a human.

**Why this app is careful about privacy.** The readers are real named neighbours in an election, in
villages of a few hundred people each. An opinion that accidentally carries its writer's identity is
not a bug — it is a person who can be retaliated against. That is why identity is off by default, why
device data is anonymous and unlinked, and why the reveal gate is enforced in server code rather than
in the browser.

**The one rule.** `lib/queries.ts` has exactly one function that can put opinion text onto the public
page, `getPublicBoard()`, and it only reads opinions when `app_settings.opinions_public` is true.
Do not add `'use cache'` to it, to anything it calls, or to the components that render its output —
caching that read is what would let a stale "private"/"public" state serve the wrong page. Everything
is deliberately uncached so the toggle takes effect on the very next request. `listAllOpinions()` is
the other reader, and it serves the session-gated admin page; do not add a third.

**The board loads in two stages.** `app/page.tsx` renders its header, status and form from
`getBoardSummary()` — a companion to `getPublicBoard()` that reads no opinion text — and streams the
opinions themselves from `getPublicBoard()` in a second `<Suspense>` boundary below. The reads the two
share (settings, posts, nominees, counts) are wrapped in `React.cache`, which is *request-scoped only*
and keeps nothing between requests, so it can never serve a stale private/public value the way
`'use cache'` would; it only stops a single request from querying twice.

**The secret key must never reach the browser.** `lib/db.ts` reads `SUPABASE_SERVICE_ROLE_KEY` and
must not be imported from any file marked `'use client'`, not even for a type. The domain types live
in `lib/types.ts` so client components have somewhere safe to import from. To check:

```bash
grep -rl '"use client"' app components | xargs grep -l '@/lib/db'   # must print nothing
```

**The schema is order-sensitive.** `supabase/schema.sql` is arranged *tables → MIGRATION → views*, and
the order is load-bearing: `CREATE TABLE IF NOT EXISTS` skips the whole statement on an existing
table, so a newly added column there never appears. New columns go in the MIGRATION block, guarded by
an `information_schema` check. Views may reference a new column only after the migration creates it.
The whole script is one transaction, so a failure rolls back rather than leaving a half-migrated
database.

When testing a schema change, reconstruct the **previous** schema, put rows in it, then apply the new
file. A fresh-database test passes while the migration is broken — that is exactly how a broken
migration shipped once already.

**Next 16 specifics.** This app runs with `cacheComponents: true`, so `export const dynamic =
'force-dynamic'`, `revalidate`, `fetchCache` and `runtime` are removed — adding one is a build error.
Request-time reads (`cookies()`, database queries) must sit inside a `<Suspense>` boundary; reading a
cookie outside one is also a build error. Both `/` and `/admin` are structured that way. `middleware.ts`
is now `proxy.ts`, and `cookies()`, `params`, `searchParams` are async. The matching documentation
ships in `node_modules/next/dist/docs/` — read it rather than guessing.

**React 19 resets a form's DOM fields when its action completes.** Any form that echoes values back
must key its fields on the action result and re-seed from the returned values — see
`components/opinion-form.tsx`. Without that, a submission rejected on one field silently clears the
others, and the user's corrected retry fails again on things they had already filled in.

**Design decisions worth not undoing.**

- Opinions are counted **per category**, never per candidate. A tally beside each name reads as a
  scoreboard during an election; the disclaimer says the numbers are not votes.
- Candidates are **collapsed rows** rather than one long page, so a full ballot stays a short list.
- Ward members are **grouped under their ward**, each ward labelled with the village it sits in —
  you find a person by their ward first, then by name.
- The palette avoids red, yellow and green as dominant colours, because in a village election those
  read as party colours.

**Where things are.**

```
app/
  layout.tsx                root shell — kept static on purpose
  page.tsx                  the public board (Server Component + Suspense)
  admin/page.tsx            the admin panel
  actions.ts                public Server Actions: submit an opinion, switch language
  admin/actions.ts          admin Server Actions: login, toggle, settings, candidates,
                            moderation. Every one starts with requireAdmin().
  api/device/route.ts       anonymous device beacon receiver
  error.tsx                 client-side error boundary
  globals.css               design tokens and component classes (Tailwind v4)

components/
  opinion-form.tsx          the public form (3 topic buttons, candidate dropdown)
  board-view.tsx            the public board (collapsible candidates, numbered opinions)
  lang-toggle.tsx           the Telugu/English switch
  lang-sync.tsx             corrects <html lang> after hydration
  device-beacon.tsx         sends screen size once per page load
  setup-notice.tsx          what you see when the database is unreachable
  admin/
    login-form.tsx          password form
    reveal-control.tsx      the publish toggle
    reveal-schedule-form.tsx    the planned release date and its message
    submission-control.tsx      open / close opinion writing
    identity-settings-form.tsx  off / optional / required for name and village
    add-nominee-form.tsx    add one candidate
    nominee-list.tsx        candidate list, collapsed rows with an expand arrow
    opinion-list.tsx        moderation list, grouped by topic
    device-summary.tsx      anonymous device totals
    confirm-button.tsx      submit button that asks before a destructive action

lib/
  db.ts                     THE DATABASE CLIENT — SERVER-ONLY, holds the secret key
  types.ts                  domain types — safe to import from anywhere
  queries.ts                ALL database access, and the reveal gate
  validation.ts             opinion validation, runs on the server
  auth.ts                   admin password check and session cookie
  config.ts                 environment variables, read lazily
  i18n.ts                   every Telugu and English string
  setup.ts                  classifies setup failures into a helpful message
  devices.ts                parses device hints out of request headers
  rate-limit.ts             IP-hash throttle for public submissions
  format.ts                 date formatting
  lang.ts                   language cookie
  form-state.ts             shared state types for useActionState forms

scripts/doctor.mjs          `npm run doctor` — checks the whole setup end to end
supabase/schema.sql         the database schema, migrations and seed
```

**Security posture.** The browser never holds a database key and never talks to Supabase. Every table
has Row Level Security on with no policies, and the `anon` role's privileges are revoked, so even if
the project URL leaked there would be nothing to read. All access goes through server code using the
`service_role` key. The admin session is an HMAC-signed, HTTP-only cookie, verified on every request
and re-checked inside every admin action.

**What is stored about visitors** is described in its own section above. The short version: a salted
IP hash for rate limiting (raw IP never written), and one anonymous device row per visit that is not
linked to any opinion. Nothing else.

---

## Verifying a change

`npm run build` passing is not enough. Two real bugs in this codebase compiled cleanly.

```bash
npm run build      # types, and Next 16 config errors
npx eslint .       # should be silent
npm run doctor     # env vars, project URL, key, and that the tables exist
```

Then exercise it in a **real browser at a 375px viewport** — several bugs were invisible to curl
because they only appear after hydration (the React form-reset behaviour, and `html lang` never
updating on the language switch).

For anything touching the reveal gate, check the **negative**: with `opinions_public = false`, fetch
`/` and confirm opinion text and any collected names are absent from the response body — not merely
hidden with CSS.

A throwaway Supabase stack is the quickest way to test for real:

```bash
npx supabase start -x gotrue,studio,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor,realtime
psql "$(npx supabase status -o env | grep DB_URL | cut -d= -f2- | tr -d '"')" -f supabase/schema.sql
```

Supabase's client always requests `/rest/v1/...`, so a bare PostgREST answers 404 on its own — use the
Kong gateway the local stack provides (port 54321).

---

## Known limitations

Honest list, so nobody assumes these are already handled.

- **One shared admin password**, no accounts. Anyone who learns it has full control. The login
  throttle is in-memory and resets on every deploy, so the real protection is the password's length.
- **The bulk paste-in importer was removed** at the maintainer's request; candidates are now typed in
  one at a time. It is in git history if wanted back.
- **Device model is often blank** — iOS Safari does not report one, by Apple's design. Not fixable.
- **No edit history on opinions.** Hiding is reversible; deleting is permanent.
- **No automated test suite.** Verification is manual, as described above. Adding one would be welcome.

---

## Development

```bash
npm run dev            # local server on :3000
npm run build          # production build; also typechecks
npx eslint .           # lint — should be silent
npm run doctor         # checks env vars, project URL, key, and that the tables exist
```

`npm run doctor` needs a filled-in `.env.local`. It never prints a secret — a key is reported only by
its length and kind, which is what makes its output safe to paste into a chat.
