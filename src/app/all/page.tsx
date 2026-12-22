"use client";

import { useMemo } from "react";
import { Search, X } from "lucide-react";
import type { AreaId } from "@/data/areas";
import { closingIn, exhibitionsOf, onViewNow, pastOf } from "@/lib/exhibitions";
import { GALLERIES } from "@/lib/galleries";
import { openState } from "@/lib/hours";
import { useKept } from "@/lib/useKept";
import { useNow } from "@/lib/useNow";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { useVisits } from "@/lib/visits";
import { GalleryRow } from "@/components/GalleryRow";
import { AreaChips } from "@/components/AreaChips";
import { PageHeader } from "@/components/PageHeader";

const FILTERS = [
  { id: "onview", label: "전시중" },
  { id: "closing", label: "마감 임박" },
  { id: "open", label: "지금 운영 중" },
  { id: "new", label: "안 가 본 곳" },
  { id: "been", label: "다녀온 곳" },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

const compact = (s: string) => s.toLowerCase().replace(/\s+/g, "");

export default function All() {
  const [q, setQ] = useKept("all-q", "");
  const [area, setArea] = useKept<AreaId | "all">("all-area", "all");
  const [on, setOn] = useKept<FilterId[]>("all-filters", []);
  const today = useSeoulToday();
  const now = useNow();
  const visits = useVisits();

  // 이름·주소뿐 아니라 올해 지난 전시까지 포함한 전시 제목·작가로도 찾기
  const index = useMemo(
    () =>
      GALLERIES.map((g) => ({
        g,
        text: compact([g.name, g.address, g.neighborhood, ...[...exhibitionsOf(g.id, today), ...pastOf(g.id, today)].flatMap((e) => [e.title, e.artist ?? ""])].join(" ")),
      })),
    [today],
  );

  const words = q.trim().split(/\s+/).map(compact).filter(Boolean);
  const list = index
    .filter(
      ({ g, text }) =>
        (area === "all" || g.area === area) &&
        words.every((w) => text.includes(w)) &&
        on.every((f) => {
          if (f === "onview") return onViewNow(g.id, today).length > 0;
          if (f === "closing") return closingIn(g.id, today) !== null;
          if (f === "open") return Boolean(now && openState(g, now)?.open);
          return Boolean(visits[g.id]) === (f === "been");
        }),
    )
    .map((x) => x.g);
  // 마감 임박만 볼 때는 먼저 끝나는 순서로
  if (on.includes("closing")) list.sort((a, b) => closingIn(a.id, today)! - closingIn(b.id, today)!);

  const toggle = (f: FilterId) => {
    if (on.includes(f)) return setOn(on.filter((x) => x !== f));
    const clash = f === "new" ? "been" : f === "been" ? "new" : null; // 둘을 같이 켜면 늘 0곳
    setOn([...on.filter((x) => x !== clash), f]);
  };
  const reset = () => {
    setQ("");
    setArea("all");
    setOn([]);
  };

  return (
    <main className="px-4">
      <PageHeader title="갤러리 찾기" />
      <label className="mt-2 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-accent">
        <Search size={18} className="shrink-0 text-accent" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="올해 본 전시, 작가, 갤러리"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-3 text-[16px] outline-none placeholder:text-ink-3"
        />
        {q && (
          <button onClick={() => setQ("")} aria-label="검색어 지우기" className="-mr-2 p-2 text-ink-3">
            <X size={18} />
          </button>
        )}
      </label>
      <AreaChips value={area} onChange={setArea} />
      <div className="no-scrollbar -mx-4 mt-1.5 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => {
          const active = on.includes(f.id);
          return (
            <button
              key={f.id}
              onClick={() => toggle(f.id)}
              aria-pressed={active}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] ${active ? "bg-ink font-bold text-paper" : "bg-accent-soft text-accent"}`}
            >
              {f.label}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-sm text-ink-3" aria-live="polite">
        {list.length}곳
      </p>
      {list.length ? (
        <ul className="mt-2 space-y-2">
          {list.map((g) => (
            <GalleryRow key={g.id} g={g} />
          ))}
        </ul>
      ) : (
        <div className="mt-2 rounded-2xl bg-surface p-6 text-center">
          <p className="font-bold">조건에 맞는 갤러리가 없어요</p>
          <button onClick={reset} className="mt-3 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-on-accent">
            조건 모두 지우기
          </button>
        </div>
      )}
    </main>
  );
}
