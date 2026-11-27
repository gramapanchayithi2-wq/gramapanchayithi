"use server";

import { revalidatePath } from "next/cache";
import type { SubmitState } from "@/lib/form-state";
import { isLang, type StringKey } from "@/lib/i18n";
import { setLang } from "@/lib/lang";
import { findActiveNominee, getSettings, insertOpinion } from "@/lib/queries";
import { isRateLimited, recordSubmission } from "@/lib/rate-limit";
import { draftFromForm, looksLikeUuid, validateOpinion, type OpinionField } from "@/lib/validation";

/**
 * Public server actions.
 *
 * A Server Action is a public POST endpoint: anyone who can send the same
 * request can run it. So everything here re-validates from scratch and never
 * assumes the browser behaved.
 *
 * Note: a 'use server' module may only export async functions. The state types
 * and initial values live in @/lib/form-state.
 */

export async function submitOpinion(
  _previous: SubmitState,
  form: FormData,
): Promise<SubmitState> {
  const draft = draftFromForm(form);

  const reject = (
    errors: Partial<Record<OpinionField, StringKey>> = {},
    formError: StringKey | null = null,
  ): SubmitState => ({ status: "error", errors, formError, values: draft });

  try {
    // Every read the submission may need is started together, so the villager
    // waits on one round trip instead of three: the administrator's settings,
    // the rate-limit check (request headers and submit_log only), and — for a
    // candidate opinion whose id is well-formed — the candidate lookup. None of
    // them depends on another, and all are reads with no side effects.
    //
    // The rate limiter is only *checked* here, never recorded: a submission
    // rejected by validation below still consumes no budget, exactly as before.
    // The order of rejections is also unchanged — validation, then candidate,
    // then rate limit — because they are still evaluated in that order once the
    // reads have landed.
    const draftKind = draft.kind.trim();
    const rawNomineeId = draft.nomineeId.trim();
    const nomineeLookup =
      (draftKind === "sarpanch" || draftKind === "ward") && looksLikeUuid(rawNomineeId)
        ? findActiveNominee(rawNomineeId)
        : Promise.resolve(null);

    const [settings, limited, prefetchedNominee] = await Promise.all([
      getSettings(),
      isRateLimited(),
      nomineeLookup,
    ]);

    // Writing can be closed by the administrator at any time. Checked here, on
    // the server, because the form being hidden in the browser is not a
    // boundary — this action is a public POST endpoint.
    if (settings.submissions_open === false) return reject({}, "errClosed");

    const parsed = validateOpinion(draft, {
      askName: settings.ask_name,
      askVillage: settings.ask_village,
    });
    if (!parsed.ok) return reject(parsed.errors);

    if (parsed.value.topic !== "general") {
      // The lookup was started above, gated on the same id test validation
      // applies, so reaching here means it ran. Confirm the candidate exists,
      // is open for opinions, and really does stand for the category the form
      // claims: both the candidate id and the `kind` button came from the
      // client, and `kind` decides whether this counts towards the Sarpanch or
      // the ward-member tally.
      //
      // There is no ward id to check: the ward is read from the candidate, so
      // there is no second id that could disagree with the first.
      const nominee = prefetchedNominee;
      if (!nominee || nominee.kind !== parsed.value.topic) {
        return reject({ nominee: "errChooseNominee" });
      }
    }

    if (limited) return reject({}, "errRateLimited");

    await insertOpinion(parsed.value);
    await recordSubmission();

    // Refresh the board so the new counts show straight away.
    revalidatePath("/");

    // The thank-you wording is chosen from the settings already read at the top
    // of the request rather than from a second read: the toggle governs a
    // yes/no message, and re-reading it bought nothing that value did not
    // already carry.
    return { status: "ok", opinionsPublic: settings.opinions_public };
  } catch (error) {
    console.error("submitOpinion failed", error);
    return reject({}, "errGeneric");
  }
}

/**
 * Switches the interface language. Setting the cookie makes Next.js re-render
 * the current route, so the page comes back in the new language with no
 * client-side state to keep in sync.
 */
export async function setLanguage(form: FormData): Promise<void> {
  const requested = form.get("lang");
  if (!isLang(requested)) return;
  await setLang(requested);
}
