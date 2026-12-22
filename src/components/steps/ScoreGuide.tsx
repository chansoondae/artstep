import { AREA_LEVELS, LEVELS, POINTS, type Progress } from "@/lib/progress";

/** 점수 내역과 점수 받는 법 */
export function ScoreGuide({ pr }: { pr: Progress }) {
  return (
    <section className="mt-8 rounded-2xl bg-surface p-4">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">점수 내역</h2>
      <dl className="mt-2 divide-y divide-line text-sm">
        {pr.breakdown.map((b) => (
          <div key={b.key} className="flex items-center justify-between py-2">
            <dt className="text-ink-2">
              {b.label} <span className="text-ink-3 tabular-nums">× {b.count}</span>
            </dt>
            <dd className="font-semibold tabular-nums">{b.pt.toLocaleString()}점</dd>
          </div>
        ))}
      </dl>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-semibold text-accent">점수 받는 법 · 레벨표</summary>
        <ul className="mt-2 space-y-1 text-ink-2">
          {Object.values(POINTS).map((p) => (
            <li key={p.label}>
              <b className="tabular-nums">+{p.pt}</b> {p.how}
            </li>
          ))}
          {AREA_LEVELS.filter((l) => l.bonus).map((l) => (
            <li key={l.lv}>
              <b className="tabular-nums">+{l.bonus}</b> 동네 {l.name} 달성
            </li>
          ))}
        </ul>
        <ol className="mt-3 space-y-1">
          {LEVELS.map((l) => (
            <li key={l.rank} className={`flex justify-between ${l.rank === pr.level.rank ? "font-bold text-accent" : "text-ink-2"}`}>
              <span>
                Lv.{l.rank} {l.name}
              </span>
              <span className="tabular-nums">{l.min.toLocaleString()}점~</span>
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}
