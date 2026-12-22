"use client";

import Link from "next/link";
import { useState } from "react";
import { Footprints } from "lucide-react";
import { type Gallery } from "@/lib/galleries";
import { galleriesIn } from "@/lib/galleries";
import { useVisits } from "@/lib/visits";
import { useProgress } from "@/lib/useProgress";
import { PageHeader } from "@/components/PageHeader";
import { GalleryPhoto } from "@/components/GalleryPhoto";
import { YearShows } from "@/components/YearShows";
import { StepsTabs } from "@/components/steps/StepsTabs";
import { ProfileCard } from "@/components/steps/ProfileCard";
import { AreaBadges } from "@/components/steps/AreaBadges";
import { FaceCollection } from "@/components/steps/FaceCollection";
import { ScoreGuide } from "@/components/steps/ScoreGuide";
import { LookEditor } from "@/components/steps/LookEditor";

const COLS = 7; // 한 줄 육각형 수 (짝수 줄은 반 칸 밀림)

export default function Steps() {
  const visits = useVisits();
  const pr = useProgress();
  const [tip, setTip] = useState<string | null>(null);
  const toFaces = () => document.getElementById("faces")?.scrollIntoView({ behavior: "smooth" });

  return (
    <main className="px-4">
      <PageHeader title="내 전시 기록" />
      <StepsTabs />
      <YearShows className="mt-3" />
      <ProfileCard pr={pr} onPickFace={toFaces} />
      {pr.visited === 0 && (
        <div className="mt-3 rounded-2xl bg-surface p-4">
          <p className="font-bold">아직 긁은 칸이 없어요</p>
          <p className="mt-1 text-sm text-ink-2">올해 본 전시부터 찾아서 봤어요를 눌러 보세요. 다녀온 갤러리로도 함께 표시돼요.</p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-center text-sm font-bold">
            <Link href="/all" className="rounded-xl bg-accent py-3 text-on-accent">본 전시 찾기</Link>
            <Link href="/nearby" className="rounded-xl border border-line py-3 text-accent">오늘 코스 보기</Link>
          </div>
        </div>
      )}
      <AreaBadges areas={pr.areas} />

      <h2 className="mt-10 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">스크래치 맵</h2>
      {pr.areas.map((ap) => {
        const list = galleriesIn(ap.area.id);
        const rows: Gallery[][] = [];
        for (let i = 0; i < list.length; i += COLS) rows.push(list.slice(i, i + COLS));
        return (
          <section key={ap.area.id} id={`hive-${ap.area.id}`} className="mt-6 scroll-mt-4">
            <div className="flex items-baseline justify-between gap-2">
              <Link href={`/area/${ap.area.id}`} className="font-bold hover:text-accent">
                {ap.area.name}
                <span className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-semibold ${ap.lv ? "bg-accent-soft text-accent" : "bg-surface text-ink-3"}`}>
                  Lv.{ap.lv} {ap.name}
                </span>
              </Link>
              <span className="text-sm tabular-nums text-ink-3">
                <b className={ap.n ? "text-accent" : ""}>{ap.n}</b> / {ap.total}
              </span>
            </div>
            <div className="hive mt-3" style={{ "--cols": COLS } as React.CSSProperties}>
              {rows.map((row, r) => (
                <div key={r} className="hive-row" data-odd={r % 2 === 1}>
                  {row.map((g) => {
                    const on = Boolean(visits[g.id]);
                    return (
                      <Link
                        key={g.id}
                        href={`/gallery/${g.id}`}
                        className="hex"
                        data-on={on}
                        aria-label={`${g.name}${on ? " · 다녀옴" : ""}`}
                        onMouseEnter={() => setTip(g.name)}
                        onMouseLeave={() => setTip(null)}
                      >
                        {on && g.photo && <GalleryPhoto g={g} w={200} className="absolute inset-0 size-full object-cover" />}
                        {on && <Footprints className="relative size-[38%] text-paper drop-shadow" strokeWidth={2.2} />}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <ScoreGuide pr={pr} />
      <LookEditor pr={pr} />
      <FaceCollection pr={pr} onDone={() => window.scrollTo({ top: 0, behavior: "smooth" })} />

      {tip && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--nav-h)+var(--safe-b)+16px)] z-50 flex justify-center">
          <span className="rounded-lg bg-player px-3 py-1.5 text-sm font-semibold text-white shadow-card">{tip}</span>
        </div>
      )}
      <p className="mt-10 text-center text-xs text-ink-3">
        기록과 이름표는 이 기기에만 저장돼요.
      </p>
    </main>
  );
}
