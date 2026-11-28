/**
 * Deliberately a Server Component: the board is presentational — a native
 * <details> per candidate for expand/collapse, no state and no event handlers.
 * The only interactive part is the little tab island in board-tabs.tsx, which
 * shows one category at a time; the panels it shows are built here so the
 * opinion text stays server markup rather than client-side data.
 */
import BoardTabs, { type BoardCategory } from "@/components/board-tabs";
import { releaseDateTime } from "@/lib/format";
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

/** One ward on the public board: its label, the village it sits in, its people. */
export type ShownWard = {
  id: string;
  label: string;
  village: string | null;
  candidates: ShownCandidate[];
};

type Props = {
  lang: Lang;
  s: Record<StringKey, string>;
  sarpanch: ShownCandidate[];
  wardGroups: ShownWard[];
  general: ShownOpinion[];
  counts: { sarpanch: number; ward: number; general: number };
  opinionsPublic: boolean;
  /** The administrator's planned release instant, or null — shown while private. */
  revealAt: string | null;
};

/**
 * The public board.
 *
 * The totals are per category — how many opinions about the Sarpanch race, the
 * ward members, and the election generally — and never beside an individual
 * name. A tally next to each candidate turns a board of views into a scoreboard,
 * which this is not; the disclaimer says so, and this is the code that keeps
 * that promise.
 *
 * Candidates are collapsed to a row each, so thirty of them is a short list
 * rather than a wall of opinions. Ward members are one flat list of names, not
 * grouped by ward, because writing about someone should not require knowing
 * which ward they are in.
 */
export default function BoardView({
  lang,
  s,
  sarpanch,
  wardGroups,
  general,
  counts,
  opinionsPublic,
  revealAt,
}: Props) {
  const list = (children: React.ReactNode) => <div className="flex flex-col gap-2">{children}</div>;

  const sarpanchPanel: React.ReactNode =
    sarpanch.length > 0 ? (
      list(
        sarpanch.map((candidate) => (
          <CandidateDisclosure
            key={candidate.id}
            lang={lang}
            s={s}
            candidate={candidate}
            showOpinions={opinionsPublic}
          />
        )),
      )
    ) : (
      <p className="hint">{s.noCandidatesForPost}</p>
    );

  const wardPanel: React.ReactNode =
    wardGroups.length > 0 ? (
      <div className="flex flex-col gap-4">
        {wardGroups.map((ward) => (
          <section key={ward.id} className="flex flex-col gap-2">
            <h3 className="text-ink-2 text-sm font-bold tracking-wide uppercase">
              {ward.label}
              {ward.village ? (
                <span className="font-normal normal-case"> · {ward.village}</span>
              ) : null}
            </h3>
            {list(
              ward.candidates.map((candidate) => (
                <CandidateDisclosure
                  key={candidate.id}
                  lang={lang}
                  s={s}
                  candidate={candidate}
                  showOpinions={opinionsPublic}
                />
              )),
            )}
          </section>
        ))}
      </div>
    ) : (
      <p className="hint">{s.noCandidatesForPost}</p>
    );

  const generalPanel: React.ReactNode =
    general.length > 0 ? (
      list(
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
        </ol>,
      )
    ) : (
      <p className="hint">{s.noGeneralYet}</p>
    );

  // Open on the first category that actually has candidates.
  const initial: BoardCategory =
    sarpanch.length > 0 ? "sarpanch" : wardGroups.length > 0 ? "ward" : "general";

  // The date is formatted here so the client island only has to place a string.
  const releaseDate = revealAt ? releaseDateTime(revealAt, lang) : null;

  return (
    <section aria-labelledby="board-heading" className="flex flex-col gap-4">
      <h2 id="board-heading" className="module-heading">
        {s.boardTitle}
      </h2>

      <p className="hint">{s.boardIntro}</p>

      <BoardTabs
        counts={counts}
        opinionsPublic={opinionsPublic}
        initial={initial}
        labels={{
          sarpanch: s.chooseSarpanch,
          ward: s.chooseWard,
          general: s.chooseGeneral,
          tapToRead: s.tapToRead,
          publicSoonTitle: s.publicSoonTitle,
          publicSoonBody: s.publicSoonBody,
          releaseDateLabel: s.releaseDateLabel,
          notPublicPopup: s.notPublicPopup,
        }}
        panels={{ sarpanch: sarpanchPanel, ward: wardPanel, general: generalPanel }}
        releaseDate={releaseDate}
      />
    </section>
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
          <span className="text-[1.02rem] font-semibold break-words">
            {candidate.name}
            {candidate.symbol ? (
              <span className="hint font-normal"> ({candidate.symbol})</span>
            ) : null}
          </span>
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
