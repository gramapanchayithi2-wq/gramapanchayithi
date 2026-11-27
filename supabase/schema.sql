-- =====================================================================
--  Kondalaveru Gram Panchayat — Election Opinion Board
--  Schema for Supabase (Postgres)
--
--  HOW TO APPLY
--    1. Open your Supabase project -> SQL Editor -> New query
--    2. Paste this whole file, click Run.
--    3. Re-run it any time. Every statement is idempotent, and the
--       MIGRATION section upgrades a database created by an earlier
--       version of this file without losing anything.
--
--  ORDER MATTERS. This file is arranged so that it works both on an empty
--  database and on one that already holds opinions:
--
--    * CREATE TABLE IF NOT EXISTS builds every table on a fresh database
--      and is a no-op on an existing one. So a NEW column cannot be added
--      there — it has to come from the migration.
--    * The MIGRATION section therefore runs next, bringing an old database
--      up to the current shape.
--    * Only after that do the views run, because they reference columns
--      that the migration is what creates on an existing database.
--
--  Everything runs in one transaction: if any statement fails, the whole
--  thing rolls back and the database is left exactly as it was. That
--  matters most when upgrading a database that already holds opinions — a
--  script that died halfway would leave it in a state neither version
--  understands.
--
--  SECURITY MODEL
--    Every table has Row Level Security ON and *no* policies at all.
--    The browser never talks to the database directly. All reads and
--    writes go through Next.js server code using the service_role key,
--    which bypasses RLS. The anon/authenticated roles are revoked.
-- =====================================================================

begin;

create extension if not exists "pgcrypto";

-- =====================================================================
--  1. TABLES
-- =====================================================================

-- ---------------------------------------------------------------------
-- app_settings — one row (id = 1). The switches you control.
-- ---------------------------------------------------------------------
create table if not exists app_settings (
  id               smallint    primary key default 1,
  -- false = opinions are collected but NOT shown to the public
  -- true  = opinions are public
  opinions_public  boolean     not null default false,
  -- when you plan to reveal, shown as a countdown on the page
  reveal_at        timestamptz,
  -- Whether the public form asks for the writer's name and village.
  -- 'off'      = do not ask (the default: no identity collected)
  -- 'optional' = ask, but a blank answer is accepted
  -- 'required' = ask, and an answer is mandatory
  ask_name         text        not null default 'off'
                               check (ask_name in ('off', 'optional', 'required')),
  ask_village      text        not null default 'off'
                               check (ask_village in ('off', 'optional', 'required')),
  updated_at       timestamptz not null default now(),
  constraint app_settings_singleton check (id = 1)
);

insert into app_settings (id) values (1)
  on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- posts — the Sarpanch post, plus each ward.
-- ---------------------------------------------------------------------
create table if not exists posts (
  id          uuid     primary key default gen_random_uuid(),
  kind        text     not null check (kind in ('sarpanch', 'ward')),
  -- null for the sarpanch post, 1..N for wards
  ward_no     smallint,
  label_te    text     not null,
  label_en    text     not null,
  sort_order  int      not null default 0,
  constraint posts_ward_no_valid check (
    (kind = 'sarpanch' and ward_no is null)
    or (kind = 'ward' and ward_no is not null and ward_no between 1 and 99)
  ),
  constraint posts_kind_ward_unique unique (kind, ward_no)
);

-- A unique index over a nullable column would allow several sarpanch rows,
-- so pin it down explicitly: exactly one sarpanch post, ever.
create unique index if not exists posts_only_one_sarpanch
  on posts ((kind)) where kind = 'sarpanch';

-- ---------------------------------------------------------------------
-- nominees — the candidates. You enter these by hand.
-- ---------------------------------------------------------------------
create table if not exists nominees (
  id          uuid        primary key default gen_random_uuid(),
  post_id     uuid        not null references posts(id) on delete cascade,
  name_en     text        not null,
  name_te     text,
  -- allotted symbol, e.g. 'చెట్టు' / 'Tree'. AP GP polls are not party-based.
  symbol_te   text,
  symbol_en   text,
  notes_en    text,
  notes_te    text,
  is_active   boolean     not null default true,
  sort_order  int         not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint nominees_name_en_len check (char_length(name_en) between 1 and 120),
  constraint nominees_name_te_len check (name_te is null or char_length(name_te) <= 120)
);

create index if not exists nominees_post_idx   on nominees (post_id);
create index if not exists nominees_active_idx on nominees (is_active, sort_order);

-- ---------------------------------------------------------------------
-- opinions — what villagers write.
--
--   topic = 'sarpanch' or 'ward' -> about a candidate; nominee_id is set
--   topic = 'general'            -> about the election generally, or anything
--                                   at all; no candidate. This is what the
--                                   "opinion about elections" box writes.
--
--   author_name and village are NULL when the writer was not asked, or when
--   they were asked optionally and left it blank. They are never filled in
--   unless you switch those fields on in the admin panel.
-- ---------------------------------------------------------------------
create table if not exists opinions (
  id            uuid        primary key default gen_random_uuid(),
  topic         text        not null default 'general',
  -- null for a general opinion
  nominee_id    uuid        references nominees(id) on delete cascade,
  body          text        not null,
  author_name   text,
  village       text,
  -- you can hide any single opinion without deleting it
  hidden        boolean     not null default false,
  created_at    timestamptz not null default now(),
  constraint opinions_body_len   check (char_length(body) between 1 and 1200),
  constraint opinions_author_len check (author_name is null or char_length(author_name) <= 80),
  -- A candidate opinion must name a candidate; a general one must not.
  constraint opinions_topic_target check (
    (topic = 'general' and nominee_id is null)
    or (topic in ('sarpanch', 'ward') and nominee_id is not null)
  ),
  constraint opinions_topic_valid check (topic in ('sarpanch', 'ward', 'general')),
  constraint opinions_village_valid check (
    village is null or village in ('badam', 'bhagirathipuram', 'kondalaveru')
  )
);

create index if not exists opinions_nominee_idx on opinions (nominee_id, created_at desc);
create index if not exists opinions_visible_idx on opinions (hidden, created_at desc);
-- NOTE: deliberately no index on `topic` here — on a database built by an
-- earlier version of this file that column does not exist yet, and creating
-- the index would fail before the migration ever ran. It is created there.

-- ---------------------------------------------------------------------
-- device_stats — what kinds of devices visitors use.
--
-- This exists to answer one question: which devices should the board be
-- designed for? It is deliberately anonymous and deliberately separate from
-- the rest of the data:
--
--   * No IP address, no cookie, no session, no identifier of any kind.
--   * NOT linked to opinions. There is no opinion_id here and no joining
--     key, so a row can never be traced back to something someone wrote.
--     That is the point: a model plus a timestamp plus a village narrows a
--     writer down badly in a village of 1,800 people, and design decisions
--     only need totals.
--
-- Rows are raw observations; the totals are grouped by the view below.
-- ---------------------------------------------------------------------
create table if not exists device_stats (
  id            bigserial   primary key,
  created_at    timestamptz not null default now(),
  -- 'mobile' | 'tablet' | 'desktop' | 'unknown'
  device_class  text,
  os            text,
  os_version    text,
  -- Device model where the browser reports one. Blank on iOS by design.
  model         text,
  -- Layout width in CSS pixels, and the device pixel ratio. These two drive
  -- the actual design decisions, so they matter more than the model.
  screen_width  int,
  dpr           numeric(4, 2),
  lang          text
);

create index if not exists device_stats_created_idx on device_stats (created_at desc);

-- ---------------------------------------------------------------------
-- submit_log — tiny rate limiter. Stores a salted hash of the IP only.
-- ---------------------------------------------------------------------
create table if not exists submit_log (
  id          bigserial   primary key,
  ip_hash     text        not null,
  created_at  timestamptz not null default now()
);

create index if not exists submit_log_ip_idx on submit_log (ip_hash, created_at desc);

-- =====================================================================
--  2. MIGRATION
--     Brings a database created by an earlier version of this file up to
--     the shape above. Every step is guarded, so this does nothing on a
--     fresh database and is safe to run repeatedly.
-- =====================================================================
do $$
begin
  -- --- app_settings: add the name/village switches -------------------
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'app_settings'
                   and column_name = 'ask_name') then
    alter table app_settings
      add column ask_name text not null default 'off'
      check (ask_name in ('off', 'optional', 'required'));
  end if;

  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'app_settings'
                   and column_name = 'ask_village') then
    alter table app_settings
      add column ask_village text not null default 'off'
      check (ask_village in ('off', 'optional', 'required'));
  end if;

  -- --- app_settings: the planned release date and its message ----------
  -- reveal_at already exists (it is in the CREATE TABLE above), so only the
  -- two message columns are new and are added here. They must be added in the
  -- MIGRATION block, never in CREATE TABLE: IF NOT EXISTS skips the whole
  -- statement on an existing table, so a new column added there would never
  -- appear on a database that already holds opinions.
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'app_settings'
                   and column_name = 'reveal_note_te') then
    alter table app_settings add column reveal_note_te text;
  end if;

  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'app_settings'
                   and column_name = 'reveal_note_en') then
    alter table app_settings add column reveal_note_en text;
  end if;

  if not exists (select 1 from pg_constraint where conname = 'app_settings_reveal_note_len') then
    alter table app_settings add constraint app_settings_reveal_note_len check (
      (reveal_note_te is null or char_length(reveal_note_te) <= 280)
      and (reveal_note_en is null or char_length(reveal_note_en) <= 280)
    );
  end if;

  -- --- app_settings: whether villagers can still write opinions --------
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'app_settings'
                   and column_name = 'submissions_open') then
    alter table app_settings
      add column submissions_open boolean not null default true;
  end if;

  -- The "notice on the board" feature was removed. Drop its columns.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'app_settings'
               and column_name = 'notice_te') then
    alter table app_settings drop column notice_te;
  end if;
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'app_settings'
               and column_name = 'notice_en') then
    alter table app_settings drop column notice_en;
  end if;

  -- --- opinions: allow general opinions ------------------------------
  -- A general opinion has no candidate, so the column must accept null.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opinions'
               and column_name = 'nominee_id' and is_nullable = 'NO') then
    alter table opinions alter column nominee_id drop not null;
  end if;

  -- Add `topic`, backfilling existing rows from their candidate's post
  -- before NOT NULL is applied.
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'opinions'
                   and column_name = 'topic') then
    alter table opinions add column topic text;

    update opinions o
       set topic = p.kind
      from nominees n
      join posts p on p.id = n.post_id
     where o.nominee_id = n.id;

    update opinions set topic = 'general' where topic is null;

    alter table opinions alter column topic set not null;
    alter table opinions alter column topic set default 'general';
  end if;

  if not exists (select 1 from pg_constraint where conname = 'opinions_topic_valid') then
    alter table opinions
      add constraint opinions_topic_valid check (topic in ('sarpanch', 'ward', 'general'));
  end if;

  -- Identity became optional, so the old "a named opinion needs a name"
  -- rule no longer applies.
  alter table opinions drop constraint if exists opinions_named_needs_name;

  -- Village is now optional too: replace its NOT NULL and its check
  -- constraint with one that permits null.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opinions'
               and column_name = 'village' and is_nullable = 'NO') then
    alter table opinions alter column village drop not null;
  end if;
  alter table opinions drop constraint if exists opinions_village_check;
  if not exists (select 1 from pg_constraint where conname = 'opinions_village_valid') then
    alter table opinions
      add constraint opinions_village_valid
      check (village is null or village in ('badam', 'bhagirathipuram', 'kondalaveru'));
  end if;

  -- The anonymous checkbox is gone: with the identity fields switchable by
  -- the administrator, a separate per-opinion flag would be a second,
  -- confusing way to say the same thing.
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'opinions'
               and column_name = 'is_anonymous') then
    alter table opinions drop column is_anonymous;
  end if;

  -- Tie topic to the presence of a candidate.
  if not exists (select 1 from pg_constraint where conname = 'opinions_topic_target') then
    alter table opinions
      add constraint opinions_topic_target check (
        (topic = 'general' and nominee_id is null)
        or (topic in ('sarpanch', 'ward') and nominee_id is not null)
      );
  end if;

  if not exists (select 1 from pg_indexes
                 where schemaname = 'public' and indexname = 'opinions_topic_idx') then
    create index opinions_topic_idx on opinions (topic, created_at desc);
  end if;
end
$$;

-- =====================================================================
--  3. VIEWS
--     After the migration, so `topic` exists on both a fresh and an
--     upgraded database.
-- =====================================================================

-- The old per-candidate view is gone: the board no longer shows a count per
-- candidate, because a tally beside each name reads as a scoreboard.
drop view if exists opinion_counts;

-- ---------------------------------------------------------------------
-- topic_counts — how many opinions each category has received.
--
-- The board shows these three numbers and nothing finer, so this view
-- never exposes anything per-candidate. It carries no opinion text.
-- ---------------------------------------------------------------------
drop view if exists topic_counts;

create view topic_counts as
  select topic, count(*)::int as total
  from opinions
  where hidden = false
  group by topic;

comment on view topic_counts is
  'Visible (non-hidden) opinion totals per category. Contains no opinion text.';

-- Defence in depth. By default a view runs with the *view owner's* rights,
-- so it would read straight past row-level security on `opinions`. Making
-- it a security-invoker view means the caller's own permissions apply
-- instead: if anyone ever grants a public role access to this view, RLS
-- still holds. Guarded on the server version — the setting needs PG 15+.
do $$
begin
  if current_setting('server_version_num')::int >= 150000 then
    execute 'alter view public.topic_counts set (security_invoker = true)';
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- device_summary — device observations grouped down to distinct profiles.
--
-- Grouped here rather than in the app so the app never has to pull raw rows.
-- The number of distinct profiles on a site this size is tiny (tens), so the
-- caller can total them by whichever dimension it wants.
-- ---------------------------------------------------------------------
drop view if exists device_summary;

create view device_summary as
  select device_class,
         os,
         os_version,
         model,
         screen_width,
         count(*)::int as total
  from device_stats
  group by device_class, os, os_version, model, screen_width;

comment on view device_summary is
  'Anonymous device-profile totals. Not linked to opinions or to any person.';

do $$
begin
  if current_setting('server_version_num')::int >= 150000 then
    execute 'alter view public.device_summary set (security_invoker = true)';
  end if;
end
$$;

-- =====================================================================
--  4. LOCK EVERYTHING DOWN
-- =====================================================================
alter table app_settings enable row level security;
alter table posts        enable row level security;
alter table nominees     enable row level security;
alter table opinions     enable row level security;
alter table submit_log   enable row level security;
alter table device_stats enable row level security;

-- No policies are created anywhere, so anon/authenticated can read nothing.
-- Belt and braces: also drop the table privileges themselves.
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated;

-- =====================================================================
--  5. SEED
--     The Sarpanch post and wards 1..10. Kondalaveru GP has 10 wards.
--     Add or rename wards in the admin panel.
--
--     NOTE: the Telugu wording below is a best-effort default. Check it
--     against your own usage and correct it in the admin panel.
-- =====================================================================
insert into posts (kind, ward_no, label_te, label_en, sort_order)
values ('sarpanch', null, 'సర్పంచ్', 'Sarpanch', 0)
on conflict do nothing;

insert into posts (kind, ward_no, label_te, label_en, sort_order)
select 'ward', g, g || 'వ వార్డు', 'Ward ' || g, g
from generate_series(1, 10) as g
on conflict do nothing;

commit;
