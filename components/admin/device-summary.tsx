import type { DeviceStat } from "@/lib/queries";

/**
 * What devices visitors are using.
 *
 * This is the point of collecting the data: it answers which devices the board
 * should be designed for. These are anonymous totals — profiles grouped from
 * observations that carry no identifier and are not linked to any opinion.
 *
 * A note on the Model column: Android Chrome usually reports it, iOS Safari
 * never does (Apple reports only "iPhone"), so a large blank share is normal
 * rather than a bug. Screen width is the more useful row, because that is what
 * decides the layout.
 */
export default function DeviceSummary({ stats }: { stats: DeviceStat[] }) {
  if (stats.length === 0) {
    return (
      <section className="card p-4">
        <h2 className="text-base font-bold">Devices</h2>
        <p className="hint mt-1">
          Nothing recorded yet. An observation is stored the first time each visitor opens the
          board.
        </p>
      </section>
    );
  }

  const total = stats.reduce((sum, row) => sum + row.total, 0);

  /** Sums `total` by a chosen key, dropping blanks, biggest first. */
  const groupBy = (pick: (row: DeviceStat) => string | null) => {
    const map = new Map<string, number>();
    for (const row of stats) {
      const key = pick(row);
      if (!key) continue;
      map.set(key, (map.get(key) ?? 0) + row.total);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  };

  const classes = groupBy((row) => row.device_class);
  const systems = groupBy((row) =>
    row.os && row.os !== 'bot' ? `${row.os}${row.os_version ? ` ${row.os_version.split('.')[0]}` : ''}` : null,
  );
  const models = groupBy((row) => row.model);
  const widths = groupBy((row) => (row.screen_width ? `${row.screen_width}px` : null));

  return (
    <section className="card flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-base font-bold">Devices</h2>
        <p className="hint mt-1">
          {total} observations, anonymous and not linked to any opinion. Use this to decide what to
          design for.
        </p>
      </div>

      <Rows title="Device type" rows={classes} total={total} />
      <Rows title="Operating system" rows={systems} total={total} />
      <Rows title="Screen width" rows={widths} total={total} note="This is what decides the layout." />

      <Rows
        title="Model"
        rows={models}
        total={total}
        note="Blank on iPhone by design — Safari does not report a model."
        limit={8}
        emptyText="No browser has reported a model yet."
      />
    </section>
  );
}

function Rows({
  title,
  rows,
  total,
  limit = 6,
  note,
  emptyText = "Nothing recorded yet.",
}: {
  title: string;
  rows: [string, number][];
  total: number;
  limit?: number;
  note?: string;
  emptyText?: string;
}) {
  const shown = rows.slice(0, limit);

  return (
    <div>
      <h3 className="text-ink-2 text-xs font-bold tracking-wide uppercase">{title}</h3>
      {shown.length === 0 ? (
        <p className="hint">{emptyText}</p>
      ) : (
        <ul className="mt-1 flex flex-col gap-1">
          {shown.map(([label, count]) => {
            const percent = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <li key={label} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span
                  className="h-1.5 flex-none rounded-full"
                  style={{
                    width: `${Math.max(4, percent)}%`,
                    maxWidth: "38%",
                    background: "var(--primary)",
                    opacity: 0.55,
                  }}
                  aria-hidden="true"
                />
                <span className="hint flex-none tabular-nums">
                  {count} ({percent}%)
                </span>
              </li>
            );
          })}
          {rows.length > limit ? (
            <li className="hint">and {rows.length - limit} more smaller groups</li>
          ) : null}
        </ul>
      )}
      {note ? <p className="hint mt-1">{note}</p> : null}
    </div>
  );
}
