import { VILLAGES, type StringKey, type VillageId } from '@/lib/i18n';
import type { AskLevel, OpinionTopic } from '@/lib/types';

/**
 * Validation for a submitted opinion.
 *
 * Runs on the server. The browser checks the same rules for a fast reply, but
 * its answer is never trusted — FormData arrives from anywhere that can POST
 * to the action.
 *
 * On failure the caller gets back both the error keys (so the UI can show them
 * in Telugu or English) and the raw values the person typed, so nothing they
 * wrote is lost when the form re-renders.
 *
 * Whether the writer's name and village are asked for, and whether they are
 * compulsory, comes from the administrator's settings and is passed in as
 * `ask`.
 */

export const BODY_MIN = 10;
export const BODY_MAX = 1200;
export const NAME_MAX = 80;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VILLAGE_IDS = VILLAGES.map((v) => v.id) as readonly string[];

export type OpinionDraft = {
  /** 'sarpanch' | 'ward' | 'general' — which button was chosen. */
  kind: string;
  nomineeId: string;
  body: string;
  authorName: string;
  village: string;
  /** Honeypot. Real people never see this field; bots fill it in. */
  website: string;
};

export type OpinionField = 'kind' | 'nominee' | 'body' | 'name' | 'village';

export type CleanOpinion = {
  topic: OpinionTopic;
  nomineeId: string | null;
  body: string;
  authorName: string | null;
  village: VillageId | null;
};

export type ValidationResult =
  | { ok: true; value: CleanOpinion }
  | { ok: false; errors: Partial<Record<OpinionField, StringKey>>; values: OpinionDraft };

export type AskSettings = {
  askName: AskLevel;
  askVillage: AskLevel;
};

/**
 * Trims, normalises line endings and removes the invisible characters
 * (zero-width spaces, bidi overrides) that get pasted in from WhatsApp.
 * NFC keeps Telugu combining marks intact.
 */
function cleanText(input: string, maxLength: number): string {
  return input
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    // control chars except newline and tab, plus zero-width / bidi marks
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/[​-‏‪-‮⁠﻿]/g, '')
    // collapse runs of blank lines and spaces
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxLength);
}

/** Counts user-perceived characters, so emoji and Telugu clusters count as one. */
export function visibleLength(text: string): number {
  return Array.from(text).length;
}

/**
 * True when a string is shaped like the uuid we store as a candidate id.
 *
 * Exposed so the submit action can start the candidate lookup in parallel with
 * its other reads — it needs to know the id is well-formed before touching the
 * database, and that is the same test validation applies afterwards.
 */
export function looksLikeUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function validateOpinion(draft: OpinionDraft, ask: AskSettings): ValidationResult {
  const errors: Partial<Record<OpinionField, StringKey>> = {};

  const kind = draft.kind.trim();
  const body = cleanText(draft.body, BODY_MAX);
  const authorName = cleanText(draft.authorName, NAME_MAX);
  const village = draft.village.trim();

  const isGeneral = kind === 'general';
  const isCandidateOpinion = kind === 'sarpanch' || kind === 'ward';

  if (!isGeneral && !isCandidateOpinion) {
    errors.kind = 'errChoosePost';
  }

  // There is no separate ward field: the candidate is chosen by name and the
  // server derives their post from the candidate themselves, so a mismatch
  // between two client-supplied ids is not possible.
  if (isCandidateOpinion && !UUID_RE.test(draft.nomineeId.trim())) {
    errors.nominee = 'errChooseNominee';
  }

  if (body.length === 0) {
    errors.body = 'errBodyEmpty';
  } else if (visibleLength(body) < BODY_MIN) {
    errors.body = 'errBodyShort';
  } else if (visibleLength(body) > BODY_MAX) {
    errors.body = 'errBodyLong';
  }

  // Identity. Only ever collected when the administrator has switched the
  // field on, and only compulsory on 'required'.
  if (ask.askVillage === 'required' && !VILLAGE_IDS.includes(village)) {
    errors.village = 'errVillage';
  } else if (village !== '' && !VILLAGE_IDS.includes(village)) {
    errors.village = 'errVillage';
  }

  if (ask.askName === 'required' && authorName.length === 0) {
    errors.name = 'errName';
  }

  // Honeypot: a real submission leaves this empty. Report it as a generic
  // failure rather than naming the field, so a bot learns nothing.
  if (draft.website.trim() !== '') {
    return { ok: false, errors: { body: 'errGeneric' }, values: draft };
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, values: draft };
  }

  return {
    ok: true,
    value: {
      topic: kind as OpinionTopic,
      nomineeId: isGeneral ? null : draft.nomineeId.trim(),
      body,
      authorName: authorName.length > 0 ? authorName : null,
      village: village === '' ? null : (village as VillageId),
    },
  };
}

/** Reads a string field off FormData without trusting its type. */
export function formString(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === 'string' ? value : '';
}

/** Builds an OpinionDraft out of a submitted form. */
export function draftFromForm(form: FormData): OpinionDraft {
  return {
    kind: formString(form, 'kind'),
    nomineeId: formString(form, 'nomineeId'),
    body: formString(form, 'body'),
    authorName: formString(form, 'authorName'),
    village: formString(form, 'village'),
    website: formString(form, 'website'),
  };
}
