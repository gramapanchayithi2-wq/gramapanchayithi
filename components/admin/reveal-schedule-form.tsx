import { saveRevealSchedule } from "@/app/admin/actions";
import { isoToIstLocalInput } from "@/lib/format";
import type { StringKey } from "@/lib/i18n";

/**
 * Sets the planned release date and the optional message shown on the board
 * while opinions are still private.
 *
 * A plain form and a Server Action: no client JavaScript. Setting a date does
 * not publish anything — the reveal stays a manual press of the switch above.
 *
 * The form is keyed on its own values so React re-mounts it whenever the saved
 * schedule changes. Without that, React 19's reset-on-complete would leave the
 * fields showing whatever was typed even after a save that normalised it.
 */
export default function RevealScheduleForm({
  s,
  revealAt,
  noteTe,
  noteEn,
}: {
  s: Record<StringKey, string>;
  revealAt: string | null;
  noteTe: string;
  noteEn: string;
}) {
  return (
    <form
      key={`${revealAt ?? ""}|${noteTe}|${noteEn}`}
      action={saveRevealSchedule}
      className="card flex flex-col gap-3 p-4"
    >
      <h2 className="text-base font-bold">{s.adminRevealScheduleHeading}</h2>
      <p className="hint">{s.adminRevealScheduleNote}</p>

      <div>
        <label htmlFor="revealAt">{s.adminRevealDateLabel}</label>
        <input
          id="revealAt"
          name="revealAt"
          type="datetime-local"
          defaultValue={revealAt ? isoToIstLocalInput(revealAt) : ""}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="revealNoteTe">{s.adminRevealNoteTe}</label>
          <textarea
            id="revealNoteTe"
            name="revealNoteTe"
            rows={3}
            maxLength={280}
            lang="te"
            placeholder={s.adminRevealNotePlaceholder}
            defaultValue={noteTe}
          />
        </div>
        <div>
          <label htmlFor="revealNoteEn">{s.adminRevealNoteEn}</label>
          <textarea
            id="revealNoteEn"
            name="revealNoteEn"
            rows={3}
            maxLength={280}
            placeholder={s.adminRevealNotePlaceholder}
            defaultValue={noteEn}
          />
        </div>
      </div>

      <button type="submit" className="btn btn-secondary self-start">
        {s.adminSave}
      </button>
    </form>
  );
}
