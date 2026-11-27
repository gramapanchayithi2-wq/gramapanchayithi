/**
 * Shared domain types.
 *
 * Deliberately kept out of `lib/db.ts`. That module holds the database client
 * and reads the service_role key from the environment, so it is server-only;
 * client components need several of these types, and if they imported them
 * from there it would be a value import away from shipping the key to the
 * browser. A type-only import is erased at build time and is safe today, but
 * it is one careless edit from not being safe.
 *
 * With the types here, no file marked 'use client' imports `@/lib/db` at all.
 * That is a rule that can be checked at a glance, rather than one that depends
 * on every future edit remembering to write `import type`.
 */

/** How hard the public form pushes for a piece of the writer's identity. */
export type AskLevel = 'off' | 'optional' | 'required';

/** The three things an opinion can be about. */
export type OpinionTopic = 'sarpanch' | 'ward' | 'general';

/** Which of the two kinds of candidate post. */
export type PostKind = 'sarpanch' | 'ward';

/** The single row in app_settings. */
export type AppSettings = {
  opinions_public: boolean;
  /** The date the administrator plans to publish, shown while private. */
  reveal_at: string | null;
  /**
   * Whether villagers can still send opinions. The administrator can close
   * writing without publishing; defaults to true.
   */
  submissions_open: boolean;
  /**
   * Optional message shown on the board while opinions are still private —
   * e.g. "within a few days". Per-language; either may be null.
   */
  reveal_note_te: string | null;
  reveal_note_en: string | null;
  /** Whether the form asks for the writer's name. Default 'off'. */
  ask_name: AskLevel;
  /** Whether the form asks for the writer's village. Default 'off'. */
  ask_village: AskLevel;
  updated_at: string;
};

/** A post: the Sarpanch seat, or one ward. */
export type Post = {
  id: string;
  kind: PostKind;
  ward_no: number | null;
  label_te: string;
  label_en: string;
  sort_order: number;
};

/** A candidate. */
export type Nominee = {
  id: string;
  post_id: string;
  name_en: string;
  name_te: string | null;
  symbol_te: string | null;
  symbol_en: string | null;
  notes_te: string | null;
  notes_en: string | null;
  is_active: boolean;
  sort_order: number;
};

/** One opinion as it exists in the database. */
export type Opinion = {
  id: string;
  topic: OpinionTopic;
  /** null for a general opinion, which is about no candidate. */
  nominee_id: string | null;
  body: string;
  /** null when identity was not collected, or was left blank. */
  author_name: string | null;
  village: string | null;
  hidden: boolean;
  created_at: string;
};
