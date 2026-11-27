"use server";

import { revalidatePath } from "next/cache";
import { endAdminSession, passwordMatches, requireAdmin, startAdminSession } from "@/lib/auth";
import type { ActionState } from "@/lib/form-state";
import { isAskLevel } from "@/lib/i18n";
import {
  createNominee,
  deleteNominee,
  deleteOpinion,
  listPosts,
  setAskSettings,
  setOpinionHidden,
  setOpinionsPublic,
  setRevealSchedule,
  setSubmissionsOpen,
  updateNominee,
} from "@/lib/queries";
import { formString } from "@/lib/validation";

/**
 * Administrator server actions.
 *
 * Every mutation starts with requireAdmin(). Rendering the admin page only for
 * a logged-in visitor is not a security boundary, because these actions can be
 * POSTed directly.
 */

// ---------------------------------------------------------------------
// Sign in / out
// ---------------------------------------------------------------------

/** Best-effort brute-force brake. Per-instance, and reset on redeploy. */
const MAX_ATTEMPTS = 8;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000;
const failedAttempts: number[] = [];

function loginThrottled(): boolean {
  const cutoff = Date.now() - ATTEMPT_WINDOW_MS;
  while (failedAttempts.length > 0 && failedAttempts[0] < cutoff) failedAttempts.shift();
  return failedAttempts.length >= MAX_ATTEMPTS;
}

export async function adminLogin(
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  if (loginThrottled()) return { status: "error", key: "adminWrongPassword" };

  const submitted = formString(form, "password");
  if (submitted === "" || !passwordMatches(submitted)) {
    failedAttempts.push(Date.now());
    return { status: "error", key: "adminWrongPassword" };
  }

  failedAttempts.length = 0;
  await startAdminSession();
  revalidatePath("/admin");
  return { status: "ok" };
}

export async function adminLogout(): Promise<void> {
  await endAdminSession();
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------
// The reveal toggle
// ---------------------------------------------------------------------

export async function toggleReveal(form: FormData): Promise<void> {
  await requireAdmin();

  const desired = formString(form, "opinionsPublic") === "true";
  await setOpinionsPublic(desired);

  revalidatePath("/");
  revalidatePath("/admin");
}

/**
 * Saves the planned release date and the optional collecting-phase message.
 *
 * Setting a date does not publish anything — the reveal stays a manual press of
 * the switch above. This only tells the board what to say while it waits.
 */
export async function saveRevealSchedule(form: FormData): Promise<void> {
  await requireAdmin();

  const rawDate = formString(form, "revealAt").trim();
  const noteTe = formString(form, "revealNoteTe").trim();
  const noteEn = formString(form, "revealNoteEn").trim();

  // A datetime-local field sends a naive wall-clock string with no offset. The
  // only people who use this are in Andhra Pradesh, so it is read as IST — the
  // same zone the board displays it in. Reading it in the server's zone would
  // be UTC on Vercel and would shift the time the administrator typed.
  let revealAt: string | null = null;
  if (rawDate !== "") {
    const value = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(rawDate) ? `${rawDate}:00` : rawDate;
    const parsed = new Date(`${value}+05:30`);
    if (!Number.isNaN(parsed.getTime())) revealAt = parsed.toISOString();
  }

  await setRevealSchedule(
    revealAt,
    noteTe === "" ? null : noteTe.slice(0, 280),
    noteEn === "" ? null : noteEn.slice(0, 280),
  );

  revalidatePath("/");
  revalidatePath("/admin");
}

/**
 * Opens or closes opinion writing.
 *
 * Closing publishes and hides nothing — it only stops new opinions being sent,
 * and it is fully reversible.
 */
export async function toggleSubmissions(form: FormData): Promise<void> {
  await requireAdmin();

  const open = formString(form, "submissionsOpen") === "true";
  await setSubmissionsOpen(open);

  revalidatePath("/");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------
// Whether the form asks for the writer's name and village
// ---------------------------------------------------------------------

export async function saveIdentitySettings(form: FormData): Promise<void> {
  await requireAdmin();

  const askName = formString(form, "askName");
  const askVillage = formString(form, "askVillage");

  // Anything unrecognised falls back to not asking, which is the safer
  // default: it collects nothing rather than something unintended.
  await setAskSettings(
    isAskLevel(askName) ? askName : "off",
    isAskLevel(askVillage) ? askVillage : "off",
  );

  revalidatePath("/");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------
// Candidates
// ---------------------------------------------------------------------

export async function addNominee(
  _previous: ActionState,
  form: FormData,
): Promise<ActionState> {
  await requireAdmin();

  const postId = formString(form, "postId").trim();
  const nameEn = formString(form, "nameEn").trim();
  const nameTe = formString(form, "nameTe").trim();
  const symbolEn = formString(form, "symbolEn").trim();
  const symbolTe = formString(form, "symbolTe").trim();

  if (postId === "") return { status: "error", key: "errChoosePost" };
  if (nameEn === "" && nameTe === "") return { status: "error", key: "errName" };

  const posts = await listPosts();
  if (!posts.some((post) => post.id === postId)) {
    return { status: "error", key: "errChoosePost" };
  }

  await createNominee({
    postId,
    // Never leave the English column empty — the admin lists rely on it.
    nameEn: nameEn !== "" ? nameEn : nameTe,
    nameTe: nameTe !== "" ? nameTe : null,
    symbolEn: symbolEn !== "" ? symbolEn : null,
    symbolTe: symbolTe !== "" ? symbolTe : null,
    notesEn: null,
    notesTe: null,
    isActive: true,
    sortOrder: Number(formString(form, "sortOrder")) || 0,
  });

  revalidatePath("/");
  revalidatePath("/admin");
  return { status: "ok", key: "adminSaved" };
}

export async function saveNominee(form: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(form, "id").trim();
  if (id === "") return;

  const nameEn = formString(form, "nameEn").trim();
  const nameTe = formString(form, "nameTe").trim();

  await updateNominee(id, {
    nameEn: nameEn !== "" ? nameEn : nameTe,
    nameTe: nameTe,
    symbolEn: formString(form, "symbolEn").trim(),
    symbolTe: formString(form, "symbolTe").trim(),
    isActive: formString(form, "isActive") === "on",
    sortOrder: Number(formString(form, "sortOrder")) || 0,
  });

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function removeNominee(form: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(form, "id").trim();
  if (id === "") return;

  await deleteNominee(id);

  revalidatePath("/");
  revalidatePath("/admin");
}

// ---------------------------------------------------------------------
// Moderating opinions
// ---------------------------------------------------------------------

export async function setHidden(form: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(form, "id").trim();
  if (id === "") return;

  await setOpinionHidden(id, formString(form, "hidden") === "true");

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function removeOpinion(form: FormData): Promise<void> {
  await requireAdmin();

  const id = formString(form, "id").trim();
  if (id === "") return;

  await deleteOpinion(id);

  revalidatePath("/");
  revalidatePath("/admin");
}
