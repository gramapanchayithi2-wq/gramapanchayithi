/**
 * Deliberately a Server Component: the board is presentational — a native
 * <details> per candidate for expand/collapse, no state and no event handlers.
 * Rendering it on the server means no JavaScript is shipped for it and there
 * is nothing to hydrate, which keeps a long list of opinions cheap to open.
 */
import { villageLabel, type Lang, type StringKey } from "@/lib/i18n";

export type ShownOpinion = {
  id: string;
  body: string;
  /** null when nothing was asked for, or the writer left it blank. */
  displayName: string | null;
  village: string | null;
  createdLabel: string;
};

export type ShownCandidate = {
  id: string;
  name: string;
  symbol: string | null;
  opinions: ShownOpinion[];
};

type Props = {
  lang: Lang;
  s: Record<StringKey, string>;
  sarpanch: ShownCandidate[];
  wardMembers: ShownCandidate[];
  general: ShownOpinion[];
  counts: { sarpanch: number; ward: number; general: number };
  opinionsPublic: boolean;
};

/**
 * The public board.
 *
 * Candidates are collapsed to a row each, so thirty of them is a short list
 * rather than a wall of opinions. Open one to read what people wrote about
 * that person, numbered in order.
 *
 * Totals are shown per category — how many opinions about the Sarpanch race,
 * the ward members, and the election generally — and never beside an
 * individual name. A tally next to each candidate turns a board of views into
 * a scoreboard, which this is not; the disclaimer says so, and this is the
 * code that keeps that promise.
 *
 * Ward members are one flat list of names, not grouped by ward, because
 * writing about someone should not require knowing which ward they are in.
 */
export default function BoardView({
  lang,
  s,
  sarpanch,
  wardMembers,
  general,
  counts,
  opinionsPublic,
}: Props) {
  const hasAnyone = sarpanch.length > 0 || wardMembers.length > 0;

  return (
    <section aria-labelledby="board-heading" className="flex flex-col gap-4">
      <h2 id="board-heading" className="module-heading">
        {s.boardTitle}
      </h2>

      {/* Totals by category. Never per candidate. */}
      <div>
        <p className="hint mb-2 font-semibold">{s.countsTitle}</p>
        <div className="grid grid-cols-3 gap-2">
          <Tile label={s.chooseSarpanch} value={counts.sarpanch} />
          <Tile label={s.chooseWard} value={counts.ward} />
          <Tile label={s.chooseGeneral} value={counts.general} />
        </div>
      </div>

      {/* Sarpanch candidates, by name. */}
      {sarpanch.length > 0 ? (
        <Group title={s.chooseSarpanch}>
          {sarpanch.map((candidate) => (
            <CandidateDisclosure
              key={candidate.id}
              lang={lang}
              s={s}
              candidate={candidate}
              showOpinions={opinionsPublic}
            />
          ))}
        </Group>
      ) : null}

      {/* Ward members, by name — not grouped under a ward number. */}
      {wardMembers.length > 0 ? (
        <Group title={s.chooseWard}>
          {wardMembers.map((candidate) => (
            <CandidateDisclosure
              key={candidate.id}
              lang={lang}
              s={s}
              candidate={candidate}
              showOpinions={opinionsPublic}
            />
          ))}
        </Group>
      ) : null}

      {/* Opinions about the election, not about any candidate. */}
      {opinionsPublic && general.length > 0 ? (
        <Group title={s.chooseGeneral}>
          <ol className="flex flex-col gap-2">
            {general.map((opinion, index) => (
              <OpinionItem
                key={opinion.id}
                lang={lang}
                s={s}
                opinion={opinion}
                number={index + 1}
              />
            ))}
          </ol>
        </Group>
      ) : null}

      {!hasAnyone && general.length === 0 ? <p className="hint">{s.noCandidatesForPost}</p> : null}
    </section>
  );
}

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="card tile flex flex-col items-center px-2 py-3 text-center">
      <span className="tile-value text-2xl font-extrabold tabular-nums">{value}</span>
      <span className="hint mt-0.5 leading-tight">{label}</span>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-ink-2 text-sm font-bold tracking-wide uppercase">{title}</h3>
      {children}
    </div>
  );
}

/**
 * One candidate, collapsed.
 *
 * <details>/<summary> gives the open-and-close behaviour and keyboard support
 * from the browser, with no JavaScript and nothing to hydrate.
 */
function CandidateDisclosure({
  lang,
  s,
  candidate,
  showOpinions,
}: {
  lang: Lang;
  s: Record<StringKey, string>;
  candidate: ShownCandidate;
  showOpinions: boolean;
}) {
  return (
    <details className="disclosure card overflow-hidden">
      <summary className="flex items-center justify-between gap-3 p-3.5">
        <span className="flex min-w-0 flex-col">
          <span className="text-[1.02rem] font-semibold break-words">{candidate.name}</span>
          {candidate.symbol ? (
            <span className="hint">
              {s.symbolLabel}: {candidate.symbol}
            </span>
          ) : null}
        </span>

        <span className="flex flex-none items-center gap-2">
          <svg className="chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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

      <div className="border-t px-3.5 pt-3 pb-3.5" style={{ borderColor: "var(--line)" }}>
        {!showOpinions ? (
          <p className="hint">{s.revealOff}</p>
        ) : candidate.opinions.length === 0 ? (
          <p className="hint">
            {s.noOpinionsYet} {s.beFirst}
          </p>
        ) : (
          <ol className="flex flex-col gap-2">
            {candidate.opinions.map((opinion, index) => (
              <OpinionItem
                key={opinion.id}
                lang={lang}
                s={s}
                opinion={opinion}
                number={index + 1}
              />
            ))}
          </ol>
        )}
      </div>
    </details>
  );
}

/** One opinion, with its serial number within that candidate's list. */
function OpinionItem({
  lang,
  s,
  opinion,
  number,
}: {
  lang: Lang;
  s: Record<StringKey, string>;
  opinion: ShownOpinion;
  number: number;
}) {
  // With the identity fields switched off there is simply nothing to show, so
  // the byline is omitted rather than filled with "Name not given".
  const hasByline = opinion.displayName !== null || opinion.village !== null;

  return (
    <li
      className="flex gap-2.5 rounded-lg border p-3"
      style={{ borderColor: "var(--line)", background: "var(--surface-2)" }}
    >
      <span
        className="hint flex-none pt-0.5 font-bold tabular-nums"
        aria-hidden="true"
        style={{ minWidth: "1.25rem" }}
      >
        {number}.
      </span>

      <span className="min-w-0 flex-1">
        <span className="block text-[1.02rem] break-words whitespace-pre-wrap">{opinion.body}</span>

        {hasByline ? (
          <span className="hint mt-2 flex flex-wrap items-center gap-x-2">
            <span className="text-ink-2 font-semibold">
              {opinion.displayName ?? s.nameNotGiven}
            </span>
            {opinion.village ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{villageLabel(opinion.village, lang)}</span>
              </>
            ) : null}
            <span aria-hidden="true">·</span>
            <span>{opinion.createdLabel}</span>
          </span>
        ) : (
          <span className="hint mt-2 block">{opinion.createdLabel}</span>
        )}
      </span>
    </li>
  );
}
