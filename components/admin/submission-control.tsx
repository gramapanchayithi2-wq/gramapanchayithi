import { toggleSubmissions } from "@/app/admin/actions";
import type { StringKey } from "@/lib/i18n";

/**
 * The switch that decides whether villagers can still send opinions.
 *
 * Separate from publishing: closing writing hides the form and turns away new
 * opinions, but changes nothing about what is already collected or whether it
 * is public. Reversible with one more press, so there is no confirmation.
 */
export default function SubmissionControl({
  s,
  open,
}: {
  s: Record<StringKey, string>;
  open: boolean;
}) {
  return (
    <section className="card p-4">
      <h2 className="text-base font-bold">{s.adminWritingHeading}</h2>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className={`pill ${open ? "pill-ok" : "pill-off"}`}>
          {open ? s.adminWritingOpen : s.adminWritingClosed}
        </span>
      </div>

      <p className="hint mt-2">{s.adminWritingNote}</p>

      <form action={toggleSubmissions} className="mt-3">
        <input type="hidden" name="submissionsOpen" value={open ? "false" : "true"} />
        <button type="submit" className={open ? "btn btn-secondary" : "btn btn-primary"}>
          {open ? s.adminWritingClose : s.adminWritingReopen}
        </button>
      </form>
    </section>
  );
}
