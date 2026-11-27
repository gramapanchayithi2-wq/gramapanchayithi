import { toggleReveal } from "@/app/admin/actions";
import ConfirmButton from "@/components/admin/confirm-button";
import type { StringKey } from "@/lib/i18n";

/**
 * The publishing switch — the one control the whole board hangs on.
 *
 * Reversible: turning it back off hides every opinion again immediately.
 * The confirmation is only there because once opinions have been read by
 * neighbours, hiding them again is not really an undo.
 */
export default function RevealControl({
  s,
  isPublic,
  visibleCount,
  hiddenCount,
}: {
  s: Record<StringKey, string>;
  isPublic: boolean;
  visibleCount: number;
  hiddenCount: number;
}) {
  return (
    <section className="card p-4">
      <h2 className="text-base font-bold">{s.adminRevealHeading}</h2>

      <div className="mt-2 flex flex-wrap items-center gap-3">
        <span className={`pill ${isPublic ? "pill-ok" : "pill-off"}`}>
          {isPublic ? s.adminRevealOn : s.adminRevealOff}
        </span>
        <span className="hint">
          {visibleCount} {s.adminVisible}
          {hiddenCount > 0 ? ` · ${hiddenCount} ${s.adminHidden}` : ""}
        </span>
      </div>

      <p className="hint mt-2">{s.adminRevealWarning}</p>

      <form action={toggleReveal} className="mt-3">
        <input type="hidden" name="opinionsPublic" value={isPublic ? "false" : "true"} />
        {isPublic ? (
          <button type="submit" className="btn btn-secondary">
            {s.adminRevealToggleToPrivate}
          </button>
        ) : (
          <ConfirmButton
            className="btn btn-primary"
            message={`${s.adminRevealToggleToPublic}\n\n${s.adminRevealWarning}`}
          >
            {s.adminRevealToggleToPublic}
          </ConfirmButton>
        )}
      </form>
    </section>
  );
}
