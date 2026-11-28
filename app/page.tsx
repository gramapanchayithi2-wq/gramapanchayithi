import { Suspense } from "react";
import BoardView, {
  type ShownCandidate,
  type ShownOpinion,
  type ShownWard,
} from "@/components/board-view";
import DeviceBeacon from "@/components/device-beacon";
import LangSync from "@/components/lang-sync";
import LangToggle from "@/components/lang-toggle";
import OpinionForm, { type FormCandidate, type FormWard } from "@/components/opinion-form";
import SetupNotice from "@/components/setup-notice";
import { shortDate, releaseDateTime } from "@/lib/format";
import { pick, postLabel, t, wardVillageLabel, type Lang, type StringKey } from "@/lib/i18n";
import { currentLang } from "@/lib/lang";
import { getBoardSummary, getPublicBoard } from "@/lib/queries";
import { classifySetupIssue } from "@/lib/setup";

/**
 * The public board.
 *
 * It renders in two stages so a visitor can start reading and writing before
 * the opinion payload has arrived:
 *
 *   <Board>      the shell — header, status and the form. It awaits only
 *                getBoardSummary(), which reads no opinion text.
 *   <BoardList>  the opinions, in its own <Suspense> boundary below. It awaits
 *                getPublicBoard(), the one function allowed to put opinion
 *                text on the public page, and only while the reveal toggle is
 *                on. The shared settings/posts/nominees/counts reads are
 *                wrapped in React.cache, so this second stage reuses them
 *                rather than querying again.
 *
 * All request-time reads — the language cookie and the publish toggle — sit
 * inside the outer <Suspense> boundary. Under Next 16's Cache Components model
 * that is what makes those reads happen per request rather than being baked
 * into a prerendered page, and reading cookies() outside a boundary is a build
 * error. None of this data is ever 'use cache'd, so a flip of the toggle is
 * visible on the very next request.
 */
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pt-6 pb-16">
      {/* Anonymous device profile, for design decisions only. */}
      <DeviceBeacon />
      <Suspense fallback={<BoardSkeleton />}>
        <Board />
      </Suspense>
    </main>
  );
}

async function Board() {
  const lang = await currentLang();

  let summary;
  try {
    summary = await getBoardSummary();
  } catch (error) {
    // A half-finished setup is the likeliest reason this page fails, so say
    // exactly which step is missing rather than showing a generic error.
    const issue = classifySetupIssue(error);
    if (issue) return <SetupNotice issue={issue} />;
    throw error;
  }

  const s = t(lang);

  // While the board is private, it can carry a message of its own: the
  // administrator's note for this language (falling back to the other), and
  // the planned release date if one is set.
  const revealNote =
    lang === "te"
      ? (summary.revealNoteTe ?? summary.revealNoteEn)
      : (summary.revealNoteEn ?? summary.revealNoteTe);

  const toFormCandidate = (candidate: {
    id: string;
    name_en: string;
    name_te: string | null;
    symbol_te: string | null;
    symbol_en: string | null;
  }): FormCandidate => ({
    id: candidate.id,
    label: pick(candidate, lang),
    symbol: (lang === "te" ? candidate.symbol_te : candidate.symbol_en) ?? null,
  });

  // The form's options, derived from the same data the board shows. Ward
  // members are grouped under their ward, so the form can ask for the ward,
  // show the village it belongs to, then list the people standing there.
  const formSarpanch: FormCandidate[] = summary.sarpanch.map(toFormCandidate);
  const formWards: FormWard[] = summary.wardGroups.map((group) => ({
    id: group.post.id,
    label: postLabel(group.post, lang),
    village: wardVillageLabel(group.post.ward_no, lang),
    candidates: group.candidates.map(toFormCandidate),
  }));

  // The form is always shown: even with no candidates entered yet, the
  // "anything else" box gives people somewhere to write.
  return (
    <>
      <LangSync lang={lang} />

      <header className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-ink-2 text-sm font-semibold">{s.panchayat}</p>
            <h1 className="text-2xl leading-tight font-extrabold text-balance">{s.boardName}</h1>
            <p className="hint mt-1">{s.villageList}</p>
          </div>
          <div className="flex-none">
            <LangToggle lang={lang} />
          </div>
        </div>
      </header>

      {/* Module 1 — what this board is. */}
      <section aria-labelledby="about-heading" className="mb-6 flex flex-col gap-4">
        <h2 id="about-heading" className="module-heading">
          {s.aboutHeading}
        </h2>

        <div className="card p-4">
          <span className={`pill ${summary.opinionsPublic ? "pill-ok" : "pill-info"}`}>
            {summary.opinionsPublic ? s.publishedTitle : s.collectingTitle}
          </span>

          {summary.opinionsPublic ? (
            <p className="text-ink-2 mt-2 text-sm">{s.publishedBody}</p>
          ) : null}
          {!summary.opinionsPublic ? (
            <>
              {revealNote ? (
                <p className="text-ink-2 mt-2 text-sm font-semibold">{revealNote}</p>
              ) : null}

              {summary.revealAt ? (
                <p className="hint mt-1">
                  {s.releaseDateLabel}:{" "}
                  <time dateTime={summary.revealAt} className="text-ink-2 font-semibold">
                    {releaseDateTime(summary.revealAt, lang)}
                  </time>
                </p>
              ) : null}
            </>
          ) : null}

          <p className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums">{summary.totalVisible}</span>
            <span className="hint">{s.submissionsSoFar}</span>
          </p>
        </div>
      </section>

      {/* Module 2 — write an opinion. */}
      <section aria-labelledby="write-heading" className="mb-6 flex flex-col gap-4">
        <h2 id="write-heading" className="module-heading">
          {s.writeTitle}
        </h2>

        <OpinionForm
          lang={lang}
          s={s}
          sarpanch={formSarpanch}
          wards={formWards}
          askName={summary.askName}
          askVillage={summary.askVillage}
          submissionsOpen={summary.submissionsOpen}
        />
      </section>

      {/* The opinions themselves, streamed in once they are ready. */}
      <Suspense fallback={<BoardListSkeleton />}>
        <BoardList
          lang={lang}
          s={s}
          counts={summary.counts}
          opinionsPublic={summary.opinionsPublic}
        />
      </Suspense>
    </>
  );
}

/**
 * The opinion list, in its own Suspense boundary.
 *
 * getPublicBoard() is the only reader of opinion text on the public side, and
 * it returns text only when the toggle is on — so this component carries the
 * same guarantee as before, just streamed a moment later than the shell.
 */
async function BoardList({
  lang,
  s,
  counts,
  opinionsPublic,
}: {
  lang: Lang;
  s: Record<StringKey, string>;
  counts: { sarpanch: number; ward: number; general: number };
  opinionsPublic: boolean;
}) {
  let board;
  try {
    board = await getPublicBoard();
  } catch (error) {
    const issue = classifySetupIssue(error);
    if (issue) return <SetupNotice issue={issue} />;
    throw error;
  }

  const toOpinion = (opinion: {
    id: string;
    body: string;
    displayName: string | null;
    village: string | null;
    created_at: string;
  }): ShownOpinion => ({
    id: opinion.id,
    body: opinion.body,
    displayName: opinion.displayName,
    village: opinion.village,
    createdLabel: shortDate(opinion.created_at, lang),
  });

  const toCandidate = (candidate: (typeof board.sarpanch)[number]): ShownCandidate => ({
    id: candidate.id,
    name: pick(candidate, lang),
    symbol: (lang === "te" ? candidate.symbol_te : candidate.symbol_en) ?? null,
    opinions: candidate.opinions.map(toOpinion),
  });

  const sarpanch: ShownCandidate[] = board.sarpanch.map(toCandidate);
  const wardGroups: ShownWard[] = board.wardGroups.map((group) => ({
    id: group.post.id,
    label: postLabel(group.post, lang),
    village: wardVillageLabel(group.post.ward_no, lang),
    candidates: group.candidates.map(toCandidate),
  }));
  const general = board.general.map(toOpinion);

  return (
    <>
      <BoardView
        lang={lang}
        s={s}
        sarpanch={sarpanch}
        wardGroups={wardGroups}
        general={general}
        counts={counts}
        opinionsPublic={opinionsPublic}
        revealAt={board.revealAt}
      />

      {/* Kept with the board rather than the shell, so it settles below the
          opinions instead of appearing early and being pushed down as they
          stream in — the order the page had before it was split. */}
      <footer className="mt-10">
        <div className="card p-4">
          <h2 className="text-sm font-bold">{s.disclaimerTitle}</h2>
          <p className="hint mt-1">{s.disclaimer}</p>
          <dl className="hint mt-3 flex flex-col gap-1">
            <div className="flex gap-1.5">
              <dt className="font-semibold">{s.pollingLine}</dt>
              <dd>{s.pollingDate}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="font-semibold">{s.countingLine}</dt>
              <dd>{s.countingDate}</dd>
            </div>
          </dl>
        </div>
      </footer>
    </>
  );
}

/** Shown while the shell's request-time data streams in. */
function BoardSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="flex flex-col gap-2">
        <div className="bg-surface-2 h-4 w-40 animate-pulse rounded" />
        <div className="bg-surface-2 h-7 w-56 animate-pulse rounded" />
        <div className="bg-surface-2 h-3.5 w-64 animate-pulse rounded" />
      </div>
      <div className="card h-32 animate-pulse" />
      <div className="card h-72 animate-pulse" />
      <div className="card h-40 animate-pulse" />
    </div>
  );
}

/** Shown while the opinion list streams in behind the form. */
function BoardListSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-hidden="true">
      <div className="bg-surface-2 h-4 w-40 animate-pulse rounded" />
      <div className="card h-14 animate-pulse" />
      <div className="card h-14 animate-pulse" />
      <div className="card h-14 animate-pulse" />
    </div>
  );
}
