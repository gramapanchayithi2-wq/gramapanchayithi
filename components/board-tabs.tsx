"use client";

import { useEffect, useState, type ReactNode } from "react";

export type BoardCategory = "sarpanch" | "ward" | "general";

export type BoardTabLabels = {
  sarpanch: string;
  ward: string;
  general: string;
  tapToRead: string;
  publicSoonTitle: string;
  publicSoonBody: string;
  /** "Opinions will be published on", in front of the date. */
  releaseDateLabel: string;
  /** Shown in the small pop-up when a tile is tapped while still private. */
  notPublicPopup: string;
};

/**
 * The category totals double as tabs.
 *
 * Only the labels, the counts and the public/private flag cross into the
 * browser. The panels themselves are rendered on the server (see board-view.tsx)
 * and arrive here as already-built markup, so no opinion text becomes
 * client-side data and nothing but this little component hydrates.
 *
 * While the board is private there is nothing to show for any tab, so the same
 * short note appears instead — with the date the administrator set, when there
 * is one. Tapping a tile is what makes that note turn red and raises the small
 * pop-up; nothing happens until the reader tries.
 */
export default function BoardTabs({
  counts,
  opinionsPublic,
  initial,
  labels,
  panels,
  releaseDate,
}: {
  counts: { sarpanch: number; ward: number; general: number };
  opinionsPublic: boolean;
  initial: BoardCategory;
  labels: BoardTabLabels;
  panels: Record<BoardCategory, ReactNode>;
  /** The administrator's planned release date, already formatted, or null. */
  releaseDate: string | null;
}) {
  const [active, setActive] = useState<BoardCategory>(initial);
  // Once the reader has tapped a tile, the note stays red for the visit.
  const [tried, setTried] = useState(false);
  const [popup, setPopup] = useState(false);

  // The pop-up is a plain toast: shown on tap, gone a few seconds later. It can
  // also be dismissed by tapping it.
  useEffect(() => {
    if (!popup) return;
    const id = setTimeout(() => setPopup(false), 4000);
    return () => clearTimeout(id);
  }, [popup]);

  const tabs: { key: BoardCategory; label: string; value: number }[] = [
    { key: "sarpanch", label: labels.sarpanch, value: counts.sarpanch },
    { key: "ward", label: labels.ward, value: counts.ward },
    { key: "general", label: labels.general, value: counts.general },
  ];

  const choose = (key: BoardCategory) => {
    setActive(key);
    if (!opinionsPublic) {
      setTried(true);
      setPopup(true);
    }
  };

  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        {tabs.map((tab) => {
          const isActive = active === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => choose(tab.key)}
              className="card tile flex flex-col items-center justify-center px-2 py-3 text-center"
            >
              <span className="tile-value text-2xl font-extrabold tabular-nums">{tab.value}</span>
              <span className="tile-label mt-0.5 leading-tight">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {opinionsPublic ? <p className="hint">{labels.tapToRead}</p> : null}

      {!opinionsPublic ? (
        <section className="card p-4">
          {/* Only turns red once the reader has tapped a tile — until then it is
              ordinary help text, not a warning. */}
          <p
            className="text-sm font-semibold"
            style={{ color: tried ? "var(--danger)" : "var(--ink-2)" }}
          >
            {labels.publicSoonTitle}
          </p>
          <p className="hint mt-1">{labels.publicSoonBody}</p>

          {releaseDate ? (
            <p className="hint mt-2">
              {labels.releaseDateLabel}:{" "}
              <span className="text-ink-2 font-semibold">{releaseDate}</span>
            </p>
          ) : null}
        </section>
      ) : (
        panels[active]
      )}

      {/* The small pop-up, fixed near the top of the screen so it is seen
          wherever the reader is. It is deliberately our own element rather than
          the browser's alert box. */}
      {popup ? (
        <div
          role="status"
          onClick={() => setPopup(false)}
          className="fixed inset-x-0 z-50 mx-auto w-fit max-w-[90vw] rounded-lg px-4 py-2 text-sm font-semibold shadow-lg"
          style={{
            top: "1rem",
            background: "var(--danger-soft)",
            color: "var(--danger)",
          }}
        >
          {labels.notPublicPopup}
        </div>
      ) : null}
    </>
  );
}
