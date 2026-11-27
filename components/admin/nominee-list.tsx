import { removeNominee, saveNominee } from "@/app/admin/actions";
import ConfirmButton from "@/components/admin/confirm-button";
import type { StringKey } from "@/lib/i18n";

export type NomineeRow = {
  id: string;
  postId: string;
  postLabel: string;
  nameEn: string;
  nameTe: string;
  symbolEn: string;
  symbolTe: string;
  isActive: boolean;
  sortOrder: number;
  opinionCount: number;
  /** Where the opinion text for this candidate sits on the page. */
  anchor: string;
  /** 'sarpanch' or 'ward' — which of the two lists this candidate falls in. */
  group: 'sarpanch' | 'ward';
};

export type NomineeSection = { key: 'sarpanch' | 'ward'; label: string };

/**
 * The candidate list, collapsed.
 *
 * Each candidate is a single compact row — name, whether they are showing, how
 * many opinions they have — with an arrow that opens the editor. Thirty of
 * these as fully expanded forms, as this page used to be, meant scrolling
 * through screens of empty inputs to find one person.
 *
 * Built on <details>/<summary>, which gives the expand/collapse behaviour and
 * keyboard support from the browser with no JavaScript at all.
 */
export default function NomineeList({
  s,
  rows,
  sections,
}: {
  s: Record<StringKey, string>;
  rows: NomineeRow[];
  sections: NomineeSection[];
}) {
  if (rows.length === 0) {
    return (
      <section className="card p-4">
        <h2 className="text-base font-bold">{s.adminNomineesHeading}</h2>
        <p className="hint mt-1">{s.adminNoCandidates}</p>
      </section>
    );
  }

  // Two lists — Sarpanch and Ward members — rather than one per ward. Ward
  // members are people you look up by name; their ward is recorded on the row
  // but is not how the list is organised.
  const byGroup = new Map<string, NomineeRow[]>();
  for (const row of rows) {
    const list = byGroup.get(row.group);
    if (list) list.push(row);
    else byGroup.set(row.group, [row]);
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-base font-bold">
        {s.adminNomineesHeading} <span className="hint font-normal">({rows.length})</span>
      </h2>

      {sections.map((section) => {
        const sectionRows = byGroup.get(section.key);
        if (!sectionRows || sectionRows.length === 0) return null;

        return (
          <div key={section.key} className="flex flex-col gap-2">
            <h3 className="text-ink-2 text-sm font-bold tracking-wide uppercase">
              {section.label} <span className="hint font-normal">({sectionRows.length})</span>
            </h3>

            {sectionRows.map((row) => (
              <details key={row.id} className="disclosure card overflow-hidden">
                <summary className="flex items-center justify-between gap-3 p-3.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[0.98rem] font-semibold break-words">
                      {row.nameEn || row.nameTe}
                    </span>
                    {row.nameTe && row.nameEn && row.nameTe !== row.nameEn ? (
                      <span className="hint break-words">{row.nameTe}</span>
                    ) : null}
                    {!row.isActive ? <span className="pill pill-off">{s.adminHidden}</span> : null}
                  </span>

                  <span className="flex flex-none items-center gap-3">
                    <span
                      className="hint tabular-nums"
                      title={`${row.opinionCount} ${s.opinionsCountMany}`}
                    >
                      {row.opinionCount}
                    </span>
                    <svg
                      className="chevron"
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M6 9l6 6 6-6"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="sr-only">{s.adminExpand}</span>
                  </span>
                </summary>

                <div
                  className="flex flex-col gap-3 border-t p-3.5"
                  style={{ borderColor: "var(--line)" }}
                >
                  <form action={saveNominee} className="flex flex-col gap-3">
                    <input type="hidden" name="id" value={row.id} />

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor={`nameEn-${row.id}`}>{s.adminNameEn}</label>
                        <input
                          id={`nameEn-${row.id}`}
                          name="nameEn"
                          type="text"
                          maxLength={120}
                          defaultValue={row.nameEn}
                        />
                      </div>
                      <div>
                        <label htmlFor={`nameTe-${row.id}`}>{s.adminNameTe}</label>
                        <input
                          id={`nameTe-${row.id}`}
                          name="nameTe"
                          type="text"
                          maxLength={120}
                          lang="te"
                          defaultValue={row.nameTe}
                        />
                      </div>
                      <div>
                        <label htmlFor={`symbolEn-${row.id}`}>{s.adminSymbolEn}</label>
                        <input
                          id={`symbolEn-${row.id}`}
                          name="symbolEn"
                          type="text"
                          maxLength={60}
                          defaultValue={row.symbolEn}
                        />
                      </div>
                      <div>
                        <label htmlFor={`symbolTe-${row.id}`}>{s.adminSymbolTe}</label>
                        <input
                          id={`symbolTe-${row.id}`}
                          name="symbolTe"
                          type="text"
                          maxLength={60}
                          lang="te"
                          defaultValue={row.symbolTe}
                        />
                      </div>
                      <div>
                        <label htmlFor={`sortOrder-${row.id}`}>{s.adminOrderLabel}</label>
                        <input
                          id={`sortOrder-${row.id}`}
                          name="sortOrder"
                          type="number"
                          defaultValue={row.sortOrder}
                          step={1}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2 text-sm font-normal">
                      <input type="checkbox" name="isActive" defaultChecked={row.isActive} />
                      <span>{s.adminShowOnBoard}</span>
                    </label>

                    <button type="submit" className="btn btn-primary self-start">
                      {s.adminSave}
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-2">
                    <form action={removeNominee}>
                      <input type="hidden" name="id" value={row.id} />
                      <ConfirmButton message={s.adminConfirmDeleteNominee} className="btn btn-danger">
                        {s.adminDeleteNominee}
                      </ConfirmButton>
                    </form>
                    <a href={row.anchor} className="btn btn-quiet">
                      {s.adminOpinionsHeading} ({row.opinionCount})
                    </a>
                  </div>
                </div>
              </details>
            ))}
          </div>
        );
      })}
    </section>
  );
}
