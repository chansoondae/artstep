"use client";

import { useState } from "react";
import { Check, ChevronDown, Eye } from "lucide-react";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { fmtRange, HISTORY_YEAR, pastOf } from "@/lib/exhibitions";
import { see } from "@/lib/step";
import { seenKey, useSeen } from "@/lib/visits";

const SHOW_FIRST = 4;

/** 올해 지난 전시: 봤던 전시에 눈 표시를 남길 수 있게 */
export function PastExhibitions({ galleryId }: { galleryId: string }) {
  const today = useSeoulToday();
  const list = pastOf(galleryId, today);
  const seen = useSeen();
  const [all, setAll] = useState(false);
  if (!list.length) return null;
  const shown = all ? list : list.slice(0, SHOW_FIRST);
  const mine = list.filter((e) => seen[seenKey(galleryId, e.title)]).length;

  return (
    <section className="mt-8">
      <h2 className="flex items-baseline justify-between text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">
        <span>
          {HISTORY_YEAR} 지난 전시 · Past <span className="text-accent tabular-nums">{list.length}</span>
        </span>
        {mine > 0 && <span className="normal-case tracking-normal text-accent">{mine}개 봤어요</span>}
      </h2>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl bg-paper">
        {shown.map((e) => {
          const on = seen[seenKey(galleryId, e.title)];
          return (
            <li key={e.title + e.end} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[11px] text-ink-3 tabular-nums">{fmtRange(e)}</p>
                {e.url ? (
                  <a href={e.url} target="_blank" rel="noreferrer" className="line-clamp-2 font-semibold leading-snug">
                    {e.title}
                  </a>
                ) : (
                  <p className="line-clamp-2 font-semibold leading-snug">{e.title}</p>
                )}
                {(e.artist || e.venue) && <p className="truncate text-xs text-ink-2">{[e.artist, e.venue].filter(Boolean).join(" · ")}</p>}
              </div>
              <button
                onClick={() => see(galleryId, e.title, e.end)}
                aria-pressed={Boolean(on)}
                aria-label={on ? `${e.title} 봤어요 표시 지우기` : `${e.title} 봤어요`}
                className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  on ? "bg-accent text-on-accent" : "border border-line bg-surface text-ink-2"
                }`}
              >
                {on ? <Check size={14} strokeWidth={3} /> : <Eye size={14} />}
                {on ? "봤어요" : "봤나요?"}
              </button>
            </li>
          );
        })}
      </ul>
      {list.length > SHOW_FIRST && (
        <button onClick={() => setAll(!all)} className="mt-2 flex w-full items-center justify-center gap-1 rounded-xl bg-paper py-2.5 text-sm font-semibold text-accent">
          {all ? "접기" : `지난 전시 ${list.length - SHOW_FIRST}개 더 보기`}
          <ChevronDown size={16} className={all ? "rotate-180" : ""} />
        </button>
      )}
      <p className="mt-2 text-[11px] text-ink-3">공식 홈페이지·보도자료·블로그 기준 · 기간은 공식 표기를 따름</p>
    </section>
  );
}
