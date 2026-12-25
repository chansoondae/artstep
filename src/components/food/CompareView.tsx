"use client";
/* eslint-disable @next/next/no-img-element -- 보정 결과를 그대로 봐야 하므로 다시 압축하지 않음 */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ImageOff, MessageSquare } from "lucide-react";

export type ComparePhoto = { id: string; w: number; h: number; shop: string; no: number; params: Record<string, number> };
type Pick = "edit" | "original" | "redo";
type Review = Record<string, { pick: Pick; note?: string }>;

// Camera Raw 패널과 같은 이름·순서
const PANELS = [
  { name: "밝게", keys: [["exposure", "노출"], ["contrast", "대비"], ["highlights", "밝은 영역"], ["shadows", "어두운 영역"], ["whites", "흰색 계열"], ["blacks", "검정 계열"]] },
  { name: "색상", keys: [["temp", "온도"], ["tint", "색조"], ["vibrance", "활기"], ["saturation", "채도"]] },
  { name: "효과", keys: [["texture", "텍스처"], ["clarity", "명료도"], ["dehaze", "디헤이즈"], ["vignette", "비네팅"]] },
] as const;

const FILTERS = [
  { id: "all", name: "전체" },
  { id: "cover", name: "첫 사진만" },
  { id: "none", name: "안 고른 것" },
  { id: "edit", name: "보정본" },
  { id: "original", name: "원본" },
  { id: "redo", name: "다시 보정" },
] as const;

export function CompareView({ photos, total }: { photos: ComparePhoto[]; total: number }) {
  const [review, setReview] = useState<Review | null>(null);
  const [status, setStatus] = useState("불러오는 중…");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  // '안 고른 것'을 보는 동안 고른 사진이 바로 사라져 화면이 튀지 않게, 필터를 누른 순간의 목록을 유지
  const [ids, setIds] = useState<Set<string> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    fetch("/api/food-review")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Review) => {
        setReview(d);
        setStatus("");
      })
      .catch(() => setStatus("저장된 결정을 불러오지 못했어요. 새로고침해 주세요."));
  }, []);

  const update = (next: Review) => {
    setReview(next);
    setStatus("저장 중…");
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await fetch("/api/food-review", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
        setStatus(r.ok ? "저장됨" : "저장하지 못했어요. 개발 서버를 확인해 주세요.");
      } catch {
        setStatus("저장하지 못했어요. 개발 서버를 확인해 주세요.");
      }
    }, 300);
  };

  const r = review ?? {};
  const match = (p: ComparePhoto, f: typeof filter) => (f === "all" ? true : f === "cover" ? p.no === 1 : f === "none" ? !r[p.id] : r[p.id]?.pick === f);
  const shown = ids ? photos.filter((p) => ids.has(p.id)) : photos;
  const left = photos.filter((p) => !r[p.id]).length;

  return (
    <main className="mx-auto max-w-[1500px] px-4 pb-24">
      <header className="pt-5">
        <Link href="/food" className="text-sm font-semibold text-accent">‹ 맛집·카페 피드</Link>
        <h1 className="mt-2 text-2xl font-bold">사진 보정 비교</h1>
        <p className="mt-1 break-keep text-ink-2">
          사진 {total}장 중 보정이 필요해 보이는 {photos.length}장이에요. 사진 위 손잡이를 좌우로 움직여 비교하고 하나씩 골라 주세요. 피드에는 보정본이 적용되어 있고, 여기서 바꾼 것은 build_food.py 를 다시 돌리면 반영돼요.
        </p>
      </header>

      <div className="sticky top-0 z-20 -mx-4 mt-3 flex flex-wrap items-center gap-1.5 border-b border-line bg-paper px-4 py-2.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => {
              setFilter(f.id);
              setIds(f.id === "all" ? null : new Set(photos.filter((p) => match(p, f.id)).map((p) => p.id)));
              scrollTo(0, 0);
            }}
            aria-pressed={filter === f.id}
            className={`min-h-10 rounded-full px-3.5 text-sm font-semibold ${filter === f.id ? "bg-ink text-paper" : "bg-surface text-ink-2"}`}
          >
            {f.name} <span className="tabular-nums opacity-70">{photos.filter((p) => match(p, f.id)).length}</span>
          </button>
        ))}
        <span role="status" className="ml-auto text-sm text-ink-3">{status}</span>
        <button
          disabled={!review || left === 0}
          onClick={() => {
            if (confirm(`아직 고르지 않은 ${left}장을 모두 보정본으로 할까요?`))
              update({ ...Object.fromEntries(photos.map((p) => [p.id, { pick: "edit" as const }])), ...r });
          }}
          className="min-h-10 rounded-full bg-accent px-4 text-sm font-bold text-on-accent disabled:opacity-40"
        >
          {left > 0 ? `안 고른 ${left}장 모두 보정본으로` : "모두 골랐어요"}
        </button>
      </div>

      {shown.length === 0 && <p className="py-20 text-center text-ink-2">해당하는 사진이 없어요.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {shown.map((p) => (
          <Card key={p.id} photo={p} value={r[p.id]} disabled={!review} onChange={(v) => {
            const next = { ...r };
            if (v) next[p.id] = v;
            else delete next[p.id];
            update(next);
          }} />
        ))}
      </div>
    </main>
  );
}

function Card({ photo: p, value, disabled, onChange }: { photo: ComparePhoto; value?: Review[string]; disabled: boolean; onChange: (v?: Review[string]) => void }) {
  const [at, setAt] = useState(50);
  const pick = (k: Pick) => onChange(value?.pick === k ? undefined : { pick: k, note: value?.note });
  const cls = (k: Pick) =>
    `flex min-h-11 flex-1 items-center justify-center gap-1 rounded-xl text-sm font-bold disabled:opacity-40 ${value?.pick === k ? "bg-accent text-on-accent" : "bg-accent-soft text-accent"}`;

  return (
    <article className={`overflow-hidden rounded-2xl border-2 bg-surface [contain-intrinsic-size:auto_640px] [content-visibility:auto] ${value ? "border-accent" : "border-transparent"}`}>
      <div className="relative aspect-[4/5] overflow-hidden bg-line">
        <img src={`/food-edit/${p.id}.webp`} alt={`${p.shop} 보정본`} loading="lazy" draggable={false} className="absolute inset-0 size-full object-cover" />
        <img src={`/food/${p.id}.webp`} alt={`${p.shop} 원본`} loading="lazy" draggable={false} style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }} className="absolute inset-0 size-full object-cover" />
        <span className={`absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white ${at < 18 ? "opacity-0" : ""}`}>원본</span>
        <span className={`absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white ${at > 82 ? "opacity-0" : ""}`}>보정</span>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_4px_rgb(0_0_0/0.6)]" style={{ left: `calc(${at}% - 1px)` }}>
          <span className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-sm font-bold text-black shadow">⇆</span>
        </div>
        <input
          type="range" min={0} max={100} value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label={`${p.shop} ${p.no}번 사진 원본과 보정 비교`}
          className="absolute inset-0 size-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>

      <div className="p-3">
        <h2 className="truncate font-bold">{p.shop} <span className="text-sm font-medium text-ink-3">{p.no}번째 사진</span></h2>
        <div className="mt-2.5 flex gap-1.5">
          <button disabled={disabled} onClick={() => pick("edit")} aria-pressed={value?.pick === "edit"} className={cls("edit")}><Check size={16} /> 보정본</button>
          <button disabled={disabled} onClick={() => pick("original")} aria-pressed={value?.pick === "original"} className={cls("original")}><ImageOff size={15} /> 원본</button>
          <button disabled={disabled} onClick={() => pick("redo")} aria-pressed={value?.pick === "redo"} className={cls("redo")}><MessageSquare size={15} /> 다시</button>
        </div>
        {value?.pick === "redo" && (
          <input
            defaultValue={value.note ?? ""}
            onBlur={(e) => e.target.value !== (value.note ?? "") && onChange({ pick: "redo", note: e.target.value })}
            maxLength={300}
            aria-label="어떻게 고칠까요?"
            placeholder="예: 조금 덜 밝게, 더 따뜻하게"
            className="mt-2 w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-base outline-none focus:border-accent"
          />
        )}
        <details className="mt-2">
          <summary className="cursor-pointer py-1 text-sm font-semibold text-ink-2">보정값 보기</summary>
          {PANELS.map((g) => (
            <section key={g.name} className="mt-2">
              <h3 className="text-xs font-bold text-ink-3">{g.name}</h3>
              {g.keys.map(([k, name]) => {
                const v = p.params[k] ?? 0;
                const max = k === "exposure" ? 2 : 100;
                return (
                  <div key={k} className={`mt-1 grid grid-cols-[84px_1fr_44px] items-center gap-2 text-[13px] ${v ? "" : "text-ink-3"}`}>
                    <span>{name}</span>
                    <span className="relative h-0.5 bg-line">
                      <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink-2" style={{ left: `${50 + (v / max) * 50}%` }} />
                    </span>
                    <span className="text-right tabular-nums">{v > 0 && "+"}{k === "exposure" ? v.toFixed(2) : v}</span>
                  </div>
                );
              })}
            </section>
          ))}
        </details>
      </div>
    </article>
  );
}
