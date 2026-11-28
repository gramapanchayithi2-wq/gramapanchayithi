import { cache } from 'react';
import { db } from '@/lib/db';
import type { AppSettings, AskLevel, Nominee, Opinion, Post } from '@/lib/types';
import type { CleanOpinion } from '@/lib/validation';

/**
 * Every database read and write in the app lives here.
 *
 * The important rule: opinion *text* leaves this module only through
 * getPublicBoard(), and only when app_settings.opinions_public is true.
 * Nothing downstream has to remember to check the toggle.
 */

type SupabaseResponse<T> = {
  data: T | null;
  error: { message: string } | null;
};

function unwrap<T>(response: SupabaseResponse<T>, what: string): T {
  if (response.error) {
    throw new Error(`Database error while ${what}: ${response.error.message}`);
  }
  if (response.data === null) {
    throw new Error(`Database returned no rows while ${what}.`);
  }
  return response.data;
}

function unwrapMaybe<T>(response: SupabaseResponse<T>, what: string): T | null {
  if (response.error) {
    throw new Error(`Database error while ${what}: ${response.error.message}`);
  }
  return response.data;
}

// ---------------------------------------------------------------------
// Settings — the reveal toggle and the identity questions
// ---------------------------------------------------------------------

/**
 * The shared reads below are wrapped in React.cache so that the page shell and
 * the board body can each ask for them within one request and share a single
 * database round trip.
 *
 * This is NOT `'use cache'`. React.cache is scoped to the current request and
 * keeps nothing between requests (Next's own docs say so), so it can never
 * serve a stale private/public value — the reveal gate stays instant. It only
 * stops the same request from querying twice.
 */
export const getSettings = cache(async (): Promise<AppSettings> => {
  const rows = unwrap<AppSettings[]>(
    await db().from('app_settings').select('*').eq('id', 1).limit(1),
    'reading settings',
  );
  const row = rows[0];
  if (!row) throw new Error('app_settings is empty. Run supabase/schema.sql first.');
  return row;
});

/**
 * Turns the public board on or off.
 *
 * It deliberately leaves reveal_at alone: that is the administrator's planned
 * release date, set separately, and it only ever governs the collecting-phase
 * message. Publishing used to stamp it with the current time, which would have
 * thrown that planned date away.
 */
export async function setOpinionsPublic(opinionsPublic: boolean): Promise<void> {
  const { error } = await db()
    .from('app_settings')
    .update({ opinions_public: opinionsPublic, updated_at: new Date().toISOString() })
    .eq('id', 1);

  if (error) throw new Error(`Could not update the publish setting: ${error.message}`);
}

/**
 * Sets the planned public release date and the optional collecting-phase note.
 *
 * `revealAt` is an absolute instant (the admin's wall-clock time is interpreted
 * as IST before it reaches here), or null to clear it. It does not publish
 * anything — the reveal stays manual, on the publishing control above.
 */
export async function setRevealSchedule(
  revealAt: string | null,
  noteTe: string | null,
  noteEn: string | null,
): Promise<void> {
  const { error } = await db()
    .from('app_settings')
    .update({
      reveal_at: revealAt,
      reveal_note_te: noteTe,
      reveal_note_en: noteEn,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 1);

  if (error) throw new Error(`Could not save the publishing schedule: ${error.message}`);
}

/**
 * Opens or closes opinion writing.
 *
 * Closing stops new opinions being sent but publishes and hides nothing —
 * everything already collected stays exactly where it is.
 */
export async function setSubmissionsOpen(open: boolean): Promise<void> {
  const { error } = await db()
    .from('app_settings')
    .update({ submissions_open: open, updated_at: new Date().toISOString() })
    .eq('id', 1);

  if (error) throw new Error(`Could not update the writing setting: ${error.message}`);
}

/** Sets whether the public form asks for the writer's name and village. */
export async function setAskSettings(askName: AskLevel, askVillage: AskLevel): Promise<void> {
  const { error } = await db()
    .from('app_settings')
    .update({ ask_name: askName, ask_village: askVillage, updated_at: new Date().toISOString() })
    .eq('id', 1);

  if (error) throw new Error(`Could not save the identity settings: ${error.message}`);
}

// ---------------------------------------------------------------------
// Posts and nominees
// ---------------------------------------------------------------------

export const listPosts = cache(async (): Promise<Post[]> => {
  return unwrap<Post[]>(
    await db().from('posts').select('*').order('sort_order', { ascending: true }),
    'reading posts',
  );
});

export const listActiveNominees = cache(async (): Promise<Nominee[]> => {
  return unwrap<Nominee[]>(
    await db()
      .from('nominees')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    'reading candidates',
  );
});

export async function listAllNominees(): Promise<Nominee[]> {
  return unwrap<Nominee[]>(
    await db()
      .from('nominees')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true }),
    'reading candidates',
  );
}

/**
 * Looks up a candidate that is open for opinions, and the post they stand for.
 *
 * The submission action uses this to confirm the candidate exists and to learn
 * which post they really belong to — the form's own ids are not taken at face
 * value, and `kind` decides whether the opinion counts towards the Sarpanch or
 * the ward-member tally.
 *
 * One embedded read rather than two sequential ones. This is the path a
 * villager waits on when they press Send, and the second round trip was pure
 * latency. The result is identical: the foreign key
 * (nominees.post_id -> posts.id) guarantees the post row exists, so the join
 * can never drop a candidate the two-step lookup would have found.
 */
export async function findActiveNominee(
  id: string,
): Promise<{ id: string; post_id: string; kind: 'sarpanch' | 'ward' } | null> {
  // PostgREST returns a to-one embed as a single object, but supabase-js types
  // every embedded resource as an array — normalise both shapes.
  type NomineePostRow = {
    id: string;
    post_id: string;
    posts: { kind: 'sarpanch' | 'ward' } | { kind: 'sarpanch' | 'ward' }[] | null;
  };

  const rows = unwrapMaybe<NomineePostRow[]>(
    await db()
      .from('nominees')
      .select('id, post_id, posts(kind)')
      .eq('id', id)
      .eq('is_active', true)
      .limit(1),
    'finding a candidate',
  );

  const row = rows?.[0];
  if (!row) return null;

  const post = Array.isArray(row.posts) ? row.posts[0] : row.posts;
  if (!post) return null;

  return { id: row.id, post_id: row.post_id, kind: post.kind };
}

export type NomineeInput = {
  postId: string;
  nameEn: string;
  nameTe: string | null;
  symbolEn: string | null;
  symbolTe: string | null;
  notesEn: string | null;
  notesTe: string | null;
  isActive: boolean;
  sortOrder: number;
};

export async function createNominee(input: NomineeInput): Promise<void> {
  const { error } = await db().from('nominees').insert({
    post_id: input.postId,
    name_en: input.nameEn,
    name_te: input.nameTe,
    symbol_en: input.symbolEn,
    symbol_te: input.symbolTe,
    notes_en: input.notesEn,
    notes_te: input.notesTe,
    is_active: input.isActive,
    sort_order: input.sortOrder,
  });
  if (error) throw new Error(`Could not add the candidate: ${error.message}`);
}

export async function updateNominee(
  id: string,
  patch: Partial<
    Pick<
      NomineeInput,
      'nameEn' | 'nameTe' | 'symbolEn' | 'symbolTe' | 'notesEn' | 'notesTe' | 'isActive' | 'sortOrder'
    >
  >,
): Promise<void> {
  const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.nameEn !== undefined) row.name_en = patch.nameEn;
  if (patch.nameTe !== undefined) row.name_te = patch.nameTe;
  if (patch.symbolEn !== undefined) row.symbol_en = patch.symbolEn;
  if (patch.symbolTe !== undefined) row.symbol_te = patch.symbolTe;
  if (patch.notesEn !== undefined) row.notes_en = patch.notesEn;
  if (patch.notesTe !== undefined) row.notes_te = patch.notesTe;
  if (patch.isActive !== undefined) row.is_active = patch.isActive;
  if (patch.sortOrder !== undefined) row.sort_order = patch.sortOrder;

  const { error } = await db().from('nominees').update(row).eq('id', id);
  if (error) throw new Error(`Could not update the candidate: ${error.message}`);
}

/** Deletes a candidate. Their opinions go too, via ON DELETE CASCADE. */
export async function deleteNominee(id: string): Promise<void> {
  const { error } = await db().from('nominees').delete().eq('id', id);
  if (error) throw new Error(`Could not delete the candidate: ${error.message}`);
}

// ---------------------------------------------------------------------
// Opinions
// ---------------------------------------------------------------------

export async function insertOpinion(clean: CleanOpinion): Promise<void> {
  const { error } = await db().from('opinions').insert({
    topic: clean.topic,
    nominee_id: clean.nomineeId,
    body: clean.body,
    author_name: clean.authorName,
    village: clean.village,
  });
  if (error) throw new Error(`Could not save the opinion: ${error.message}`);
}

export type OpinionWithNominee = Opinion & {
  nominees: { id: string; name_en: string; name_te: string | null; post_id: string } | null;
};

/** Admin view: every opinion, hidden ones included, plus anything collected. */
export async function listAllOpinions(): Promise<OpinionWithNominee[]> {
  return unwrap<OpinionWithNominee[]>(
    await db()
      .from('opinions')
      .select('*, nominees(id, name_en, name_te, post_id)')
      .order('created_at', { ascending: false }),
    'reading opinions',
  );
}

export async function setOpinionHidden(id: string, hidden: boolean): Promise<void> {
  const { error } = await db().from('opinions').update({ hidden }).eq('id', id);
  if (error) throw new Error(`Could not update the opinion: ${error.message}`);
}

export async function deleteOpinion(id: string): Promise<void> {
  const { error } = await db().from('opinions').delete().eq('id', id);
  if (error) throw new Error(`Could not delete the opinion: ${error.message}`);
}

/** category -> number of visible opinions, from the SQL view. */
export const topicCounts = cache(
  async (): Promise<{ sarpanch: number; ward: number; general: number }> => {
    const rows = unwrapMaybe<{ topic: string; total: number }[]>(
      await db().from('topic_counts').select('*'),
      'reading opinion counts',
    );

    const counts = { sarpanch: 0, ward: 0, general: 0 };
    for (const row of rows ?? []) {
      if (row.topic === 'sarpanch' || row.topic === 'ward' || row.topic === 'general') {
        counts[row.topic] = row.total;
      }
    }
    return counts;
  },
);

// ---------------------------------------------------------------------
// Device observations (anonymous, not linked to opinions)
// ---------------------------------------------------------------------

export type DeviceStat = {
  device_class: string | null;
  os: string | null;
  os_version: string | null;
  model: string | null;
  screen_width: number | null;
  total: number;
};

/** Device profiles grouped by the view, collapsed in the app to top entries. */
export async function deviceSummary(): Promise<DeviceStat[]> {
  const rows = unwrapMaybe<DeviceStat[]>(
    await db().from('device_summary').select('*'),
    'reading device summary',
  );
  return rows ?? [];
}

// ---------------------------------------------------------------------
// The public board — the only path that can expose opinion text
// ---------------------------------------------------------------------

export type PublicOpinion = {
  id: string;
  body: string;
  /** null when nothing was collected, or the writer left it blank. */
  displayName: string | null;
  village: string | null;
  created_at: string;
};

export type BoardCandidate = Nominee & {
  count: number;
  opinions: PublicOpinion[];
};

/** One ward and the candidates standing in it, in sheet order. */
export type WardGroup<T> = {
  post: Post;
  candidates: T[];
};

export type Board = {
  opinionsPublic: boolean;
  revealAt: string | null;
  askName: AskLevel;
  askVillage: AskLevel;
  posts: Post[];
  /** Candidates standing for Sarpanch. */
  sarpanch: BoardCandidate[];
  /**
   * Ward-member candidates grouped under their ward, in ward order, each ward
   * carrying the village it sits in. A ward with nobody standing is left out
   * rather than shown as a bare heading.
   */
  wardGroups: WardGroup<BoardCandidate>[];
  /** Opinions not about any candidate — the "anything else" box. */
  general: PublicOpinion[];
  counts: { sarpanch: number; ward: number; general: number };
  totalVisible: number;
};

/**
 * Builds everything the public page renders.
 *
 * Opinions are fetched only when the toggle is on. When it is off, the
 * response carries counts but no text at all — there is nothing for the page,
 * or anyone inspecting its data, to leak.
 *
 * Counts are per category, never per candidate: the board shows how many
 * people wrote about the Sarpanch race, the ward races, and everything else,
 * not who is leading.
 */
export async function getPublicBoard(): Promise<Board> {
  const [settings, posts, nominees, counts] = await Promise.all([
    getSettings(),
    listPosts(),
    listActiveNominees(),
    topicCounts(),
  ]);

  const byNominee = new Map<string, PublicOpinion[]>();
  const general: PublicOpinion[] = [];

  if (settings.opinions_public) {
    const rows = unwrap<Opinion[]>(
      await db().from('opinions').select('*').eq('hidden', false).order('created_at', { ascending: false }),
      'reading opinions',
    );

    for (const row of rows) {
      // The name is only ever present when it was actually collected. There is
      // no anonymous flag to consult any more — a blank name is simply a blank
      // name, because nothing was asked for.
      const opinion: PublicOpinion = {
        id: row.id,
        body: row.body,
        displayName: row.author_name,
        village: row.village,
        created_at: row.created_at,
      };

      if (row.nominee_id === null) {
        general.push(opinion);
        continue;
      }
      const list = byNominee.get(row.nominee_id) ?? [];
      list.push(opinion);
      byNominee.set(row.nominee_id, list);
    }
  }

  const sarpanchPost = posts.find((post) => post.kind === 'sarpanch') ?? null;

  const decorate = (nominee: Nominee): BoardCandidate => {
    const opinions = byNominee.get(nominee.id) ?? [];
    return { ...nominee, count: opinions.length, opinions };
  };

  const sarpanch = nominees
    .filter((nominee) => nominee.post_id === sarpanchPost?.id)
    .map(decorate);

  // `posts` is already in ward order and `nominees` in sort order, so mapping
  // the posts first groups candidates by ward without any explicit sort.
  const wardGroups: WardGroup<BoardCandidate>[] = posts
    .filter((post) => post.kind === 'ward')
    .map((post) => ({
      post,
      candidates: nominees.filter((nominee) => nominee.post_id === post.id).map(decorate),
    }))
    .filter((group) => group.candidates.length > 0);

  return {
    opinionsPublic: settings.opinions_public,
    revealAt: settings.reveal_at,
    askName: settings.ask_name,
    askVillage: settings.ask_village,
    posts,
    sarpanch,
    wardGroups,
    general,
    counts,
    totalVisible: counts.sarpanch + counts.ward + counts.general,
  };
}

/**
 * The lightweight half of the public board: everything except opinion text.
 *
 * The page renders its header, status and form from this, so a visitor can
 * start reading and writing before the — potentially large — opinion payload
 * streams in from getPublicBoard() in a second Suspense boundary below.
 *
 * It reads no opinion text at all; getPublicBoard() remains the only path that
 * can. The shared reads are wrapped in React.cache, so getPublicBoard() reuses
 * them within the same request instead of querying a second time.
 */
export type BoardSummary = {
  opinionsPublic: boolean;
  /**
   * Whether the form still accepts opinions. Read as "open unless explicitly
   * false", so a database that has not yet been migrated (the column missing)
   * keeps accepting them rather than going quiet.
   */
  submissionsOpen: boolean;
  /** The planned release date shown while private, or null. */
  revealAt: string | null;
  /** Optional collecting-phase message, per language. Either may be null. */
  revealNoteTe: string | null;
  revealNoteEn: string | null;
  askName: AskLevel;
  askVillage: AskLevel;
  counts: { sarpanch: number; ward: number; general: number };
  totalVisible: number;
  /** Active candidates by kind, for the form. No opinions on them. */
  sarpanch: Nominee[];
  /** Ward members grouped under their ward, for the ward → candidate form. */
  wardGroups: WardGroup<Nominee>[];
};

export async function getBoardSummary(): Promise<BoardSummary> {
  const [settings, posts, nominees, counts] = await Promise.all([
    getSettings(),
    listPosts(),
    listActiveNominees(),
    topicCounts(),
  ]);

  const sarpanchPost = posts.find((post) => post.kind === 'sarpanch') ?? null;

  // Same splitting as getPublicBoard(), for the same reason: posts are in ward
  // order and nominees in sort order, so mapping posts first groups ward
  // members by ward without an explicit sort.
  const sarpanch = nominees.filter((nominee) => nominee.post_id === sarpanchPost?.id);
  const wardGroups: WardGroup<Nominee>[] = posts
    .filter((post) => post.kind === 'ward')
    .map((post) => ({
      post,
      candidates: nominees.filter((nominee) => nominee.post_id === post.id),
    }))
    .filter((group) => group.candidates.length > 0);

  return {
    opinionsPublic: settings.opinions_public,
    submissionsOpen: settings.submissions_open !== false,
    revealAt: settings.reveal_at,
    revealNoteTe: settings.reveal_note_te,
    revealNoteEn: settings.reveal_note_en,
    askName: settings.ask_name,
    askVillage: settings.ask_village,
    counts,
    totalVisible: counts.sarpanch + counts.ward + counts.general,
    sarpanch,
    wardGroups,
  };
}
