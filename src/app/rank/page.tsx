"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Crown } from "lucide-react";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { HISTORY_YEAR } from "@/lib/exhibitions";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { DEFAULT_NICK, useProfile } from "@/lib/profile";
import { myFace } from "@/lib/progress";
import { CATEGORIES, demoRunners, galleryOf, rank, sampleMe, RANK_AREAS, yearKeys, type CategoryId, type Ranked, type Runner } from "@/lib/ranking";
import { useKept } from "@/lib/useKept";
import { useProgress } from "@/lib/useProgress";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { useSeen, useVisits } from "@/lib/visits";
import { PageHeader } from "@/components/PageHeader";
import { FaceAvatar } from "@/components/steps/FaceAvatar";
import { StepsTabs } from "@/components/steps/StepsTabs";

const TOP = 10;

export default function RankPage() {
  const [cat, setCat] = useKept<CategoryId>("rank-cat", "shows");
  const [area, setArea] = useKept<AreaId>("rank-area", "samcheong");
  const today = useSeoulToday();
  const seen = useSeen();
  const visits = useVisits();
  const profile = useProfile();
  const pr = useProgress();
  const others = useMemo(() => demoRunners(today), [today]);

  const sample = useMemo(() => sampleMe(today), [today]);

  const keys = yearKeys(today);
  const mySeen = Object.keys(seen).filter((k) => keys.has(k));
  const myVisits = Object.keys(visits).filter((id) => GALLERY_BY_ID[id] && visits[id].startsWith(`${HISTORY_YEAR}`));
  const own: Runner = {
    me: true,
    nick: profile.nickname || DEFAULT_NICK,
    face: myFace(pr, profile.face),
    shape: profile.shape,
    frame: profile.frame,
    tag: profile.tag,
    level: `Lv.${pr.level.rank} ${pr.level.name}`,
    seen: mySeen,
    visited: [...new Set([...myVisits, ...mySeen.map(galleryOf)])],
  };
  // 올해 기록이 하나도 없으면 예시 기록으로 자리를 보여 줌
  const isSample = own.visited.length === 0;
  const me: Runner = isSample ? { ...own, seen: sample.seen, visited: sample.visited, level: sample.level } : own;
  const c = CATEGORIES.find((x) => x.id === cat)!;
  const list = rank([...others, me], cat, area);
  const mineAt = list.findIndex((r) => r.me);
  const mine = mineAt < 0 ? null : list[mineAt];
  const podium = list.slice(0, 3);
  const rest = list.slice(3, TOP);
  // 10위 밖이면 내 앞뒤 한 명씩
  const around = mineAt >= TOP ? list.slice(Math.max(TOP, mineAt - 1), mineAt + 2) : [];
  const ahead = mine ? list.filter((r) => r.value > mine.value).at(-1) : null;

  return (
    <main className="px-4">
      <PageHeader title="전시 랭킹" />
      <StepsTabs />

      <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {CATEGORIES.map((x) => (
          <button
            key={x.id}
            onClick={() => setCat(x.id)}
            aria-pressed={cat === x.id}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-sm ${cat === x.id ? "border-accent bg-accent font-bold text-on-accent" : "border-line bg-surface text-ink-2"}`}
          >
            {x.name}
          </button>
        ))}
      </div>
      {cat === "area" && (
        <div className="no-scrollbar -mx-4 mt-1.5 flex gap-2 overflow-x-auto px-4 pb-1">
          {RANK_AREAS.map((a) => (
            <button
              key={a.id}
              onClick={() => setArea(a.id)}
              aria-pressed={area === a.id}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] ${area === a.id ? "bg-ink font-bold text-paper" : "bg-accent-soft text-accent"}`}
            >
              {a.name}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            {HISTORY_YEAR} {cat === "area" ? `${AREA_BY_ID[area].name} 고수` : c.name}
          </h2>
          <p className="mt-0.5 text-sm text-ink-3">{c.desc}</p>
        </div>
        <span className="mt-1 shrink-0 rounded-full border border-line px-2 py-0.5 text-xs font-semibold text-ink-3">예시</span>
      </div>

      {/* 내 순위 */}
      <section className="mt-3 flex items-center gap-3 rounded-2xl bg-accent px-4 py-3.5 text-on-accent shadow-card" aria-label="내 순위">
        {mine ? (
          <>
            <p className="shrink-0 text-2xl font-bold tabular-nums">
              {mine.rank}
              <span className="text-sm font-semibold">위</span>
            </p>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold">
                {isSample && "예시 · "}
                {list.length}명 중 · {mine.value}
                {c.unit}
              </p>
              <p className="truncate text-xs opacity-85">
                {isSample ? "표시하면 진짜 순위로 바뀌어요" : ahead ? `${ahead.value - mine.value}${c.unit} 더 ${c.unit === "곳" ? "가면" : "보면"} ${ahead.nick}님과 같은 순위` : "지금 1위예요!"}
              </p>
            </div>
          </>
        ) : (
          <p className="flex-1 text-sm font-semibold">{c.unit === "곳" ? "이 동네 갤러리에 ‘가 봤어요’를 누르면 순위에 들어가요" : "올해 본 전시에 ‘봤어요’를 누르면 순위에 들어가요"}</p>
        )}
        <Link href="/all" className="shrink-0 rounded-full bg-on-accent px-3.5 py-2 text-xs font-bold text-accent">
          {c.unit === "곳" ? "갤러리 찾기" : "본 전시 찾기"}
        </Link>
      </section>

      <Podium list={podium} unit={c.unit} />

      <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl bg-surface">
        {rest.map((r) => (
          <Row key={r.me ? "me" : r.nick} r={r} unit={c.unit} />
        ))}
        {(around.length > 0 || !mine) && (
          <li aria-hidden className="py-1 text-center text-ink-3">
            ⋮
          </li>
        )}
        {around.map((r) => (
          <Row key={r.me ? "me" : r.nick} r={r} unit={c.unit} />
        ))}
        {!mine && <Row r={{ ...me, rank: null, value: 0 }} unit={c.unit} />}
      </ol>

      <p className="mt-4 text-xs leading-relaxed text-ink-3">{isSample ? "지금 보이는 순위는 나를 포함해 모두 지어낸 예시예요." : "나를 뺀 이용자는 모두 지어낸 예시예요."} 내 기록은 이 기기에만 있고 다른 사람에게 보이지 않아요.</p>
    </main>
  );
}

function Podium({ list, unit }: { list: Ranked[]; unit: string }) {
  // 화면에서는 2 · 1 · 3 위 순서로, 읽을 때는 1위부터
  const look = [
    { order: "order-2", bar: "h-24", size: 68 },
    { order: "order-1", bar: "h-16", size: 56 },
    { order: "order-3", bar: "h-12", size: 56 },
  ];
  return (
    <ol className="mt-6 grid grid-cols-3 items-end gap-2">
      {list.map((r, i) => (
        <li key={r.me ? "me" : r.nick} className={`flex min-w-0 flex-col items-center text-center ${look[i].order}`}>
          {r.rank === 1 && <Crown size={22} className="mb-1.5 text-[#c9a227]" fill="currentColor" aria-hidden />}
          <FaceAvatar face={r.face} size={look[i].size} shape={r.shape} frame={r.frame} />
          <p className={`mt-2 w-full truncate text-sm font-bold ${r.me ? "text-accent" : ""}`}>{r.me ? `나 · ${r.nick}` : r.nick}</p>
          <p className="w-full truncate text-xs text-ink-3">{r.note ?? r.level}</p>
          <div className={`mt-2 flex w-full flex-col items-center justify-center rounded-t-2xl ${look[i].bar} ${r.rank === 1 ? "bg-accent text-on-accent" : "bg-accent-soft text-accent"}`}>
            <span className="text-lg font-bold leading-tight tabular-nums">
              {r.value}
              <span className="text-xs font-semibold">{unit}</span>
            </span>
            <span className="text-xs font-semibold opacity-80">{r.rank}위</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Row({ r, unit }: { r: Omit<Ranked, "rank"> & { rank: number | null }; unit: string }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-2.5 ${r.me ? "bg-accent-soft" : ""}`}>
      <span className="w-6 shrink-0 text-center text-sm font-bold tabular-nums text-ink-3">{r.rank ?? "–"}</span>
      <FaceAvatar face={r.face} size={36} shape={r.shape} frame={r.frame} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">
          {r.me && <span className="mr-1 text-accent">나 ·</span>}
          {r.nick}
        </p>
        <p className="truncate text-xs text-ink-3">{r.note ?? r.level}</p>
      </div>
      <span className="shrink-0 font-bold tabular-nums">
        {r.value}
        <span className="text-xs font-semibold text-ink-3">{unit}</span>
      </span>
    </li>
  );
}
