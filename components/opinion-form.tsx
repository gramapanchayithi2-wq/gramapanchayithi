"use client";

import { useActionState, useState } from "react";
import { submitOpinion } from "@/app/actions";
import { initialSubmitState, type SubmitState } from "@/lib/form-state";
import { VILLAGES, type Lang, type StringKey } from "@/lib/i18n";
import {
  BODY_MAX,
  BODY_MIN,
  visibleLength,
  type OpinionDraft,
  type OpinionField,
} from "@/lib/validation";
import type { AskLevel } from "@/lib/types";

/** A candidate as the dropdown shows them: just a name. */
export type FormCandidate = { id: string; label: string };

const HONEYPOT_STYLE = {
  position: "absolute",
  left: "-9999px",
  width: "1px",
  height: "1px",
  overflow: "hidden",
} as const;

const EMPTY: OpinionDraft = {
  kind: "",
  nomineeId: "",
  body: "",
  authorName: "",
  village: "",
  website: "",
};

type Kind = "sarpanch" | "ward" | "general";

type Props = {
  lang: Lang;
  s: Record<StringKey, string>;
  sarpanch: FormCandidate[];
  wardMembers: FormCandidate[];
  askName: AskLevel;
  askVillage: AskLevel;
  /** False when the administrator has closed writing: the form is replaced. */
  submissionsOpen: boolean;
};

/**
 * The opinion form.
 *
 * The first choice is a row of three buttons — Sarpanch, Ward members, or an
 * opinion about the election — which decides what the rest of the form asks
 * for. A candidate opinion then offers one list of names; "about elections"
 * goes straight to the text box, because it is not about any candidate.
 *
 * Ward members are listed by name, not grouped under a ward, so writing about
 * someone is a single choice rather than two. The ward is still recorded — the
 * server reads it from the candidate rather than asking.
 *
 * The writer's name and village are asked for only when the administrator has
 * switched them on. Nothing about the writer is collected by default.
 */
export default function OpinionForm({
  lang,
  s,
  sarpanch,
  wardMembers,
  askName,
  askVillage,
  submissionsOpen,
}: Props) {
  const [state, formAction, pending] = useActionState(submitOpinion, initialSubmitState);

  /**
   * The specific successful result already dismissed by "write another".
   *
   * Comparing the state object rather than holding a boolean matters: a
   * boolean would stay true and swallow the thank-you for the next submission
   * too. useActionState returns a new object each time an action completes, so
   * identity is exactly the "is this a fresh result?" test we need.
   */
  const [acknowledged, setAcknowledged] = useState<SubmitState | null>(null);

  /**
   * Remount the fields whenever a new action result arrives.
   *
   * When a form's action completes, React resets that form's DOM fields. That
   * silently clears the select: it is controlled, and because its React state
   * never changed, React has no reason to write the value back into the
   * freshly reset DOM. The villager would find their chosen candidate wiped by
   * a submission that was rejected — so their corrected retry fails again on a
   * field they had already filled in.
   *
   * Bumping this counter changes the fields' key, so they mount afresh with
   * whatever the server echoed back.
   */
  const [seenState, setSeenState] = useState<SubmitState>(state);
  const [resultSeq, setResultSeq] = useState(0);
  if (seenState !== state) {
    setSeenState(state);
    setResultSeq(resultSeq + 1);
  }

  // Writing can be closed by the administrator at any time. The form is
  // replaced by a plain notice — and the server refuses submissions anyway, so
  // this is only the visible half of the change.
  if (!submissionsOpen) {
    return (
      <section className="card p-5">
        <p className="text-ink-2 text-sm font-semibold">{s.writingClosedTitle}</p>
        <p className="hint mt-1">{s.writingClosedBody}</p>
      </section>
    );
  }

  if (state.status === "ok" && state !== acknowledged) {
    return (
      <section className="card p-5 text-center">
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full"
          style={{ background: "var(--ok-soft)", color: "var(--ok)" }}
          aria-hidden="true"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path
              d="M20 6L9 17l-5-5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <h2 className="text-lg font-bold">{s.thanksTitle}</h2>
        <p className="text-ink-2 mt-1 text-sm">
          {state.opinionsPublic ? s.thanksBody : s.thanksBodyHidden}
        </p>

        <button type="button" className="btn btn-secondary mt-4" onClick={() => setAcknowledged(state)}>
          {s.writeAnother}
        </button>
      </section>
    );
  }

  return (
    <section className="card p-5">
      <p className="hint">{s.writeIntro}</p>

      <OpinionFields
        key={resultSeq}
        lang={lang}
        s={s}
        sarpanch={sarpanch}
        wardMembers={wardMembers}
        askName={askName}
        askVillage={askVillage}
        seed={state.status === "error" ? state.values : EMPTY}
        errors={state.status === "error" ? state.errors : {}}
        formError={state.status === "error" ? state.formError : null}
        formAction={formAction}
        pending={pending}
      />
    </section>
  );
}

function OpinionFields({
  lang,
  s,
  sarpanch,
  wardMembers,
  askName,
  askVillage,
  seed,
  errors,
  formError,
  formAction,
  pending,
}: {
  lang: Lang;
  s: Record<StringKey, string>;
  sarpanch: FormCandidate[];
  wardMembers: FormCandidate[];
  askName: AskLevel;
  askVillage: AskLevel;
  seed: OpinionDraft;
  errors: Partial<Record<OpinionField, StringKey>>;
  formError: StringKey | null;
  formAction: (form: FormData) => void;
  pending: boolean;
}) {
  // Which of the three buttons is active. The seed may carry a kind from a
  // rejected submission; otherwise land on the first thing that has candidates,
  // and fall back to the election box so the form is never a dead end.
  const initialKind: Kind =
    seed.kind === "sarpanch" || seed.kind === "ward" || seed.kind === "general"
      ? seed.kind
      : sarpanch.length > 0
        ? "sarpanch"
        : wardMembers.length > 0
          ? "ward"
          : "general";

  const [kind, setKind] = useState<Kind>(initialKind);
  const [nomineeId, setNomineeId] = useState(seed.nomineeId);
  const [bodyLength, setBodyLength] = useState(visibleLength(seed.body));

  const candidates = kind === "sarpanch" ? sarpanch : kind === "ward" ? wardMembers : [];

  // Once a candidate is chosen, say plainly who the opinion is about — the kind
  // and the name — so a villager can see at a glance they picked the right
  // person before they start writing.
  const selected = candidates.find((candidate) => candidate.id === nomineeId) ?? null;
  const subjectPhrase = selected
    ? [
        s.shareAboutPrefix,
        `${kind === "sarpanch" ? s.kindSarpanch : s.kindWardMember} ${selected.label}`,
        s.shareAboutSuffix,
      ]
        .filter(Boolean)
        .join(" ")
    : "";

  /** Switching between the three buttons resets the candidate choice. */
  const chooseKind = (next: Kind) => {
    if (next === kind) return;
    setKind(next);
    setNomineeId("");
  };

  const buttons: { value: Kind; label: string; available: boolean }[] = [
    { value: "sarpanch", label: s.chooseSarpanch, available: sarpanch.length > 0 },
    { value: "ward", label: s.chooseWard, available: wardMembers.length > 0 },
    { value: "general", label: s.chooseGeneral, available: true },
  ];

  return (
    <form action={formAction} className="mt-4 flex flex-col gap-4" noValidate>
      {/* Which of the three things to write about. */}
      <fieldset>
        <legend className="text-ink-2 mb-2 text-sm font-semibold">{s.chooseTopic}</legend>
        <input type="hidden" name="kind" value={kind} />

        <div className="flex flex-wrap gap-2">
          {buttons.map((button) => {
            const active = kind === button.value;
            return (
              <button
                key={button.value}
                type="button"
                onClick={() => chooseKind(button.value)}
                disabled={!button.available}
                aria-pressed={active}
                className={active ? "btn btn-chip btn-primary" : "btn btn-chip btn-secondary"}
                title={button.available ? undefined : s.noCandidatesForPost}
              >
                {button.label}
              </button>
            );
          })}
        </div>
        {errors.kind ? <p className="field-error">{s[errors.kind]}</p> : null}
      </fieldset>

      {/* One list of names. Ward members are not grouped under a ward. */}
      {kind !== "general" ? (
        <div>
          <label htmlFor="nomineeId">{s.nomineeLabel}</label>
          <select
            id="nomineeId"
            name="nomineeId"
            value={nomineeId}
            onChange={(event) => setNomineeId(event.target.value)}
            disabled={candidates.length === 0}
            aria-describedby="nominee-help"
            aria-invalid={errors.nominee ? true : undefined}
          >
            <option value="">
              {candidates.length === 0 ? s.noCandidatesForPost : s.nomineePlaceholder}
            </option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.label}
              </option>
            ))}
          </select>
          <p
            id="nominee-help"
            className={
              subjectPhrase ? "mt-2 rounded-lg px-3 py-2 text-sm font-semibold" : "hint mt-1"
            }
            style={
              subjectPhrase
                ? { background: "var(--primary-soft)", color: "var(--primary)" }
                : undefined
            }
          >
            {subjectPhrase || s.nomineeHelp}
          </p>
          {errors.nominee ? <p className="field-error">{s[errors.nominee]}</p> : null}
        </div>
      ) : null}

      <div>
        <div className="flex items-baseline justify-between">
          <label htmlFor="body">{s.opinionLabel}</label>
          <span className="hint mb-1" aria-live="polite">
            {Math.max(0, BODY_MAX - bodyLength)} {s.charsLeft}
          </span>
        </div>
        {kind === "general" ? <p className="hint mb-1">{s.generalIntro}</p> : null}
        <textarea
          id="body"
          name="body"
          rows={5}
          maxLength={BODY_MAX}
          placeholder={kind === "general" ? s.generalPlaceholder : s.opinionPlaceholder}
          defaultValue={seed.body}
          onChange={(event) => setBodyLength(visibleLength(event.target.value))}
          aria-invalid={errors.body ? true : undefined}
        />
        {errors.body ? <p className="field-error">{s[errors.body]}</p> : null}
        {!errors.body ? (
          <p className="hint mt-1">
            {BODY_MIN}–{BODY_MAX}
          </p>
        ) : null}
      </div>

      {/*
        The writer's details. These appear only when the administrator has
        switched them on, so by default nothing identifying is collected.
      */}
      {askName !== "off" ? (
        <div>
          <label htmlFor="authorName">
            {s.nameLabel}
            {askName === "optional" ? <span className="hint"> {s.nameOptional}</span> : null}
          </label>
          <input
            id="authorName"
            name="authorName"
            type="text"
            maxLength={80}
            autoComplete="name"
            placeholder={s.namePlaceholder}
            defaultValue={seed.authorName}
            aria-invalid={errors.name ? true : undefined}
          />
          {errors.name ? <p className="field-error">{s[errors.name]}</p> : null}
        </div>
      ) : null}

      {askVillage !== "off" ? (
        <div>
          <label htmlFor="village">
            {s.villageLabel}
            {askVillage === "optional" ? <span className="hint"> {s.villageOptional}</span> : null}
          </label>
          <select
            id="village"
            name="village"
            defaultValue={seed.village}
            aria-invalid={errors.village ? true : undefined}
          >
            <option value="">{s.villagePlaceholder}</option>
            {VILLAGES.map((village) => (
              <option key={village.id} value={village.id}>
                {village[lang]}
              </option>
            ))}
          </select>
          {errors.village ? <p className="field-error">{s[errors.village]}</p> : null}
        </div>
      ) : null}

      {askName === "optional" || askVillage === "optional" ? (
        <p className="hint">{s.identityHint}</p>
      ) : null}

      {/* Honeypot: hidden from people, tempting to bots. */}
      <div style={HONEYPOT_STYLE} aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {formError ? (
        <p
          className="rounded-lg px-3 py-2 text-sm font-semibold"
          style={{ background: "var(--danger-soft)", color: "var(--danger)" }}
          role="alert"
        >
          {s[formError]}
        </p>
      ) : null}

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? s.submitting : s.submit}
      </button>
    </form>
  );
}
