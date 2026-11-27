import { saveIdentitySettings } from "@/app/admin/actions";
import { askLevelLabel, type StringKey } from "@/lib/i18n";
import type { AskLevel } from "@/lib/types";

/**
 * Controls whether the public form asks the writer for their name and village.
 *
 * Both default to "Do not ask", so nothing identifying is collected unless you
 * deliberately switch it on — which is the right default for a village board,
 * and means "anonymous" is the normal case rather than a checkbox people forget
 * to tick.
 *
 * A plain form and a Server Action: no client JavaScript needed.
 */
export default function IdentitySettingsForm({
  s,
  askName,
  askVillage,
}: {
  s: Record<StringKey, string>;
  askName: AskLevel;
  askVillage: AskLevel;
}) {
  const levels: AskLevel[] = ["off", "optional", "required"];

  return (
    <form action={saveIdentitySettings} className="card flex flex-col gap-3 p-4">
      <h2 className="text-base font-bold">{s.adminIdentityHeading}</h2>
      <p className="hint">{s.adminIdentityNote}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="askName">{s.adminAskName}</label>
          <select id="askName" name="askName" defaultValue={askName}>
            {levels.map((level) => (
              <option key={level} value={level}>
                {askLevelLabel(level, s)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="askVillage">{s.adminAskVillage}</label>
          <select id="askVillage" name="askVillage" defaultValue={askVillage}>
            {levels.map((level) => (
              <option key={level} value={level}>
                {askLevelLabel(level, s)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="hint">
        {s.adminIdentityCurrent}{" "}
        <span className="text-ink-2 font-semibold">
          {s.adminAskName}: {askLevelLabel(askName, s)} · {s.adminAskVillage}:{" "}
          {askLevelLabel(askVillage, s)}
        </span>
      </p>

      <button type="submit" className="btn btn-secondary self-start">
        {s.adminSave}
      </button>
    </form>
  );
}
