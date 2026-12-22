"use client";

import Link from "next/link";
import { Footprints } from "lucide-react";
import type { Gallery } from "@/lib/galleries";
import { GalleryPhoto } from "./GalleryPhoto";
import { ShowBadge } from "./ShowBadge";
import { OpenText } from "./OpeningHours";
import { closingIn, exhibitionsOf } from "@/lib/exhibitions";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { useVisits } from "@/lib/visits";
import { step } from "@/lib/step";

/** 갤러리 카드 한 줄: 카드를 누르면 상세로, 오른쪽 버튼은 아직 ↔ 다녀옴 (동네·검색·주변·목록 창에서 같이 씀) */
export function GalleryRow({
  g,
  index,
  meta,
  current = false,
  ref,
}: {
  g: Gallery;
  index?: number;
  /** 앞에 붙일 정보 (예: 거리) */
  meta?: string;
  /** 지금 보고 있는 갤러리 */
  current?: boolean;
  ref?: React.Ref<HTMLLIElement>;
}) {
  const today = useSeoulToday();
  const ex = exhibitionsOf(g.id, today)[0]; // 열려 있는 전시가 먼저
  const onView = ex && (!ex.start || ex.start <= today);
  const left = closingIn(g.id, today);
  const visits = useVisits();
  const visited = Boolean(visits[g.id]);
  return (
    <li
      ref={ref}
      className={`lift flex items-center gap-3 rounded-2xl p-2.5 pr-3 hover:bg-accent-soft ${current ? "bg-accent-soft ring-2 ring-inset ring-accent" : "bg-surface"}`}
    >
      <Link href={`/gallery/${g.id}`} aria-current={current ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-3">
        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
          <GalleryPhoto g={g} w={200} className="lift-img size-full object-cover" />
          {index !== undefined && (
            <span className="absolute left-1 top-1 rounded-md bg-black/50 px-1.5 text-[10px] font-bold text-white">{index}</span>
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate font-bold">{g.name}</p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-2">
            {ex && <ShowBadge closing={left} onView={onView} />}
            <span className="truncate">{ex ? ex.title : g.address.replace(/^서울\s*/, "")}</span>
          </p>
          <p className="mt-1 truncate text-xs text-ink-3 [&>span+span]:before:mx-1 [&>span+span]:before:font-normal [&>span+span]:before:text-ink-3 [&>span+span]:before:content-['·']">
            {meta && <span className="font-semibold text-ink-2">{meta}</span>}
            <span>{g.neighborhood}</span>
            {g.status === "CLOSED_TEMPORARILY" ? <span className="font-semibold text-ink-2">임시휴관</span> : <OpenText g={g} />}
          </p>
        </div>
      </Link>
      {/* 방문 인증: 한 번 누르면 다녀옴, 다시 누르면 아직 (알림에서 되돌리기) */}
      <button
        onClick={() => step(g.id)}
        aria-pressed={visited}
        aria-label={visited ? `${g.name} 방문 표시 지우기` : `${g.name} 다녀왔어요`}
        className={`flex min-h-12 w-13 shrink-0 flex-col items-center justify-center gap-1 rounded-xl border py-1.5 transition-transform active:scale-90 ${
          visited ? "border-accent bg-accent text-on-accent" : "border-dashed border-ink-3 bg-surface text-ink-3 hover:border-accent hover:text-accent"
        }`}
      >
        <Footprints size={18} strokeWidth={visited ? 2.6 : 2} />
        <span className="text-[11px] font-bold leading-none">{visited ? "다녀옴" : "아직"}</span>
      </button>
    </li>
  );
}
