"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Footprints, List, MapPin } from "lucide-react";
import { SeoulMap } from "@/components/SeoulMap";
import { useSelectedArea } from "@/components/AppShell";
import { YearShows } from "@/components/YearShows";
import { PageHeader } from "@/components/PageHeader";
import { AREA_BY_ID } from "@/data/areas";
import { galleriesIn, STATS } from "@/lib/galleries";
import { useVisits } from "@/lib/visits";
import { useProgress } from "@/lib/useProgress";

/** 홈 화면 (ticker 는 서버에서 계산해 넘겨 받음) */
export function HomeClient({ ticker }: { ticker: ReactNode }) {
  const { area, setArea } = useSelectedArea();
  const router = useRouter();
  const a = AREA_BY_ID[area];
  const n = galleriesIn(area).length;
  const visits = useVisits();
  const pr = useProgress();
  const ap = pr.areas.find((x) => x.area.id === area);
  const mine = ap?.n ?? 0;

  return (
    <main className="px-4">
      <PageHeader title="전시, 어디까지 가 봤니?" />
      {ticker}

      <YearShows className="mt-3" />

      <section className="mt-4">
        <SeoulMap selected={area} onSelect={setArea} onOpen={(id) => router.push(`/area/${id}`)} visited={visits} />
        <p className="mt-1 text-center text-xs text-ink-3">● 다녀온 곳 · ○ 아직 안 가 본 곳 — 지역을 한 번 더 누르면 갤러리 목록으로</p>
      </section>

      {/* 서울 전체 · 고른 동네 진행 현황 */}
      <section className="mt-4 rounded-3xl bg-feature px-5 py-4 text-white shadow-card">
        <div className="flex flex-wrap items-baseline justify-center gap-x-2.5 text-[13px] font-semibold min-[400px]:text-[15px]">
          <span className="font-bold">SEOUL</span>
          <span>{STATS.galleries} GALLERIES</span>
          <span className="h-3.5 w-px self-center bg-white/40" />
          <Link href="/steps" className="flex items-center gap-1">
            <Footprints size={15} /> {pr.visited} STEPS
          </Link>
        </div>
        <div className="my-3 h-px bg-white/25" />
        <div className="flex flex-wrap items-center justify-center gap-x-2.5 text-[13px] min-[400px]:text-[15px]">
          <span className="flex items-center gap-1 text-white/80">
            <MapPin size={16} />
          </span>
          <span className="font-bold">{a.name}</span>
          <span className="h-3.5 w-px bg-white/40" />
          <span className="tabular-nums">
            {mine} / {n}
          </span>
          <span className="h-3.5 w-px bg-white/40" />
          <span>{ap ? ap.name : "아직 0곳"}</span>
        </div>
        {/* 이 동네 진행 막대 */}
        <div className="mx-auto mt-3 h-1.5 max-w-[260px] overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${n ? (mine / n) * 100 : 0}%` }} />
        </div>
      </section>

      <section className="mt-4 grid grid-cols-2 gap-2.5">
        <Link
          href={`/steps#hive-${area}`}
          className="flex items-center justify-center gap-2 rounded-2xl bg-accent py-3.5 font-bold text-on-accent shadow-card active:opacity-90"
        >
          <Footprints size={20} /> 내 스크래치 맵
        </Link>
        <Link
          href={`/area/${area}`}
          className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface py-3.5 font-bold text-accent active:bg-accent-soft"
        >
          <List size={20} /> 갤러리 {n}곳
        </Link>
      </section>

      <Link
        href="/area/etc"
        className="mt-2.5 block rounded-2xl bg-surface px-4 py-3 text-center text-sm text-ink-2 active:bg-accent-soft"
      >
        그 밖의 서울 곳곳 미술관 {galleriesIn("etc").length}곳 보기 ›
      </Link>

      {/* 개발 중인 화면: 배포된 사이트에는 나오지 않음 */}
      {process.env.NODE_ENV !== "production" && (
        <nav aria-label="개발 중" className="mt-2.5 grid grid-cols-2 gap-2.5 text-center text-sm font-semibold text-accent">
          <a href="https://claude.ai/artifact/8mbcU2Y2ph4f4ZoU8E3s6V" target="_blank" rel="noreferrer" className="col-span-2 rounded-2xl border border-dashed border-ink-3 py-3 active:bg-accent-soft">추천 피드 기획서</a>
          <Link href="/food" className="col-span-2 rounded-2xl border border-dashed border-ink-3 py-3 active:bg-accent-soft">미술관 근처 맛집·카페</Link>
          <Link href="/feed" className="rounded-2xl border border-dashed border-ink-3 py-3 active:bg-accent-soft">추천 피드 시험판</Link>
          <Link href="/docs/feed" className="rounded-2xl border border-dashed border-ink-3 py-3 active:bg-accent-soft">피드 설계 문서</Link>
        </nav>
      )}
    </main>
  );
}
