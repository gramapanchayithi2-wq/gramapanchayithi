import { removeOpinion, setHidden } from "@/app/admin/actions";
import ConfirmButton from "@/components/admin/confirm-button";
import type { StringKey } from "@/lib/i18n";
import type { OpinionTopic } from "@/lib/types";

export type OpinionRow = {
  id: string;
  topic: OpinionTopic;
  /** Empty for a general opinion. */
  contextLabel: string;
  /** Name of the candidate this is about, empty for a general opinion. */
  subjectName: string;
  body: string;
  /** What was collected, if anything — often nothing. */
  authorName: string | null;
  villageLabel: string | null;
  createdLabel: string;
  hidden: boolean;
};

/**
 * Moderation list, newest first, split by what each opinion is about.
 *
 * Whatever the writer supplied is shown here and only here: if the name and
 * village fields were switched off in the settings above, these rows carry
 * nothing identifying, which is the normal case.
 */
export default function OpinionList({
  s,
  rows,
}: {
  s: Record<StringKey, string>;
  rows: OpinionRow[];
}) {
  if (rows.length === 0) {
    return (
      <section className="card p-4">
        <h2 className="text-base font-bold">{s.adminOpinionsHeading}</h2>
        <p className="hint mt-1">{s.noOpinionsYet}</p>
      </section>
    );
  }

  const groups: { key: OpinionTopic; title: string; rows: OpinionRow[] }[] = [
    {
      key: 'sarpanch',
      title: s.adminGroupSarpanch,
      rows: rows.filter((row) => row.topic === 'sarpanch'),
    },
    {
      key: 'ward',
      title: s.adminGroupWard,
      rows: rows.filter((row) => row.topic === 'ward'),
    },
    {
      key: 'general',
      title: s.adminGeneralHeading,
      rows: rows.filter((row) => row.topic === 'general'),
    },
  ];

  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-base font-bold">
        {s.adminOpinionsHeading} <span className="hint font-normal">({rows.length})</span>
      </h2>

      {groups.map((group) => {
        if (group.rows.length === 0) return null;

        return (
          <div key={group.key} id={`opinions-${group.key}`} className="flex flex-col gap-2 scroll-mt-4">
            <h3 className="text-ink-2 text-sm font-bold tracking-wide uppercase">
              {group.title} <span className="hint font-normal">({group.rows.length})</span>
            </h3>

            {group.rows.map((row) => (
              <article
                key={row.id}
                className="card p-4"
                style={row.hidden ? { opacity: 0.72, borderStyle: "dashed" } : undefined}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {row.subjectName ? (
                    <span className="text-sm font-bold break-words">{row.subjectName}</span>
                  ) : (
                    <span className="text-sm font-bold">{s.adminGeneralHeading}</span>
                  )}
                  {row.contextLabel ? <span className="hint">· {row.contextLabel}</span> : null}
                  {row.hidden ? (
                    <span className="pill pill-off">{s.adminHidden}</span>
                  ) : (
                    <span className="pill pill-ok">{s.adminVisible}</span>
                  )}
                </div>

                <p className="mt-2 text-[1.02rem] break-words whitespace-pre-wrap">{row.body}</p>

                <p className="hint mt-2 flex flex-wrap items-center gap-x-2">
                  <span className="text-ink-2 font-semibold">
                    {row.authorName ?? s.nameNotGiven}
                  </span>
                  {row.villageLabel ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{row.villageLabel}</span>
                    </>
                  ) : null}
                  <span aria-hidden="true">·</span>
                  <span>{row.createdLabel}</span>
                </p>

                <div
                  className="mt-3 flex flex-wrap gap-2 border-t pt-3"
                  style={{ borderColor: "var(--line)" }}
                >
                  <form action={setHidden}>
                    <input type="hidden" name="id" value={row.id} />
                    <input type="hidden" name="hidden" value={row.hidden ? "false" : "true"} />
                    <button type="submit" className="btn btn-secondary">
                      {row.hidden ? s.adminUnhide : s.adminHide}
                    </button>
                  </form>

                  <form action={removeOpinion}>
                    <input type="hidden" name="id" value={row.id} />
                    <ConfirmButton message={s.adminConfirmDelete}>{s.adminDelete}</ConfirmButton>
                  </form>
                </div>
              </article>
            ))}
          </div>
        );
      })}
    </section>
  );
}
