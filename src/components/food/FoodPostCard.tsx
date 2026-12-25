"use client";
/* eslint-disable @next/next/no-img-element -- 사진은 build_food.py 가 이미 알맞은 크기로 줄여 둠 */

import { useRef, useState } from "react";
import { Bookmark, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { foodMapUrl, ZONE_NAME, type FoodPost, type FoodReview } from "@/lib/food";
import { toggleSavedFood } from "@/lib/foodSaved";

const fmtDate = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일`;

export function FoodPostCard({ post: p, saved, first }: { post: FoodPost; saved: boolean; first: boolean }) {
  const [author, ...others] = p.reviews;
  return (
    <article id={p.id} className="border-b border-line bg-surface pb-4">
      <header className="flex items-center gap-2.5 px-4 py-2.5">
        <Avatar r={author} className="size-10" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold leading-tight">
            {author.by}
            {others.length > 0 && <span className="font-medium text-ink-2"> 외 {others.length}명</span>}
          </p>
          <p className="mt-0.5 truncate text-[13px] leading-tight text-ink-2">{ZONE_NAME[p.zone]}</p>
        </div>
        <time dateTime={author.date} className="shrink-0 text-xs text-ink-3">{fmtDate(author.date)}</time>
      </header>

      <Photos post={p} first={first} />

      <div className="flex items-start gap-1 pl-4 pr-1.5 pt-2">
        <div className="min-w-0 flex-1 pt-1.5">
          <h2 className="break-keep text-lg font-bold leading-snug">{p.name}</h2>
          <p className="mt-0.5 text-[13px] text-ink-2">{p.kind === "cafe" ? "카페" : "맛집"} · {p.type}</p>
        </div>
        <a href={foodMapUrl(p)} target="_blank" rel="noreferrer" aria-label={`${p.name} 네이버 지도에서 보기`} className="grid size-11 shrink-0 place-items-center rounded-full text-ink active:bg-accent-soft">
          <MapPin size={24} />
        </a>
        <button onClick={() => toggleSavedFood(p.id)} aria-pressed={saved} aria-label={`${p.name} 저장`} className={`grid size-11 shrink-0 place-items-center rounded-full active:bg-accent-soft ${saved ? "feed-pop text-accent" : "text-ink"}`}>
          <Bookmark size={24} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="px-4">
        <p className="mt-2 break-keep text-[15px] leading-relaxed">{p.pitch}</p>
        <p className="mt-1.5 break-keep text-[13px] text-ink-3">{p.address}</p>
        <ul className="mt-3 space-y-3">
          {p.reviews.map((r) => (
            <li key={r.url} className="flex gap-2.5">
              <Avatar r={r} className="mt-0.5 size-7" />
              <div className="min-w-0 flex-1">
                <p className="whitespace-pre-line break-keep text-sm leading-relaxed [overflow-wrap:anywhere]">
                  <b className="mr-1.5">{r.by}</b>
                  {r.text}
                </p>
                <a href={r.url} target="_blank" rel="noreferrer" aria-label={`${r.by}님의 ${p.name} 후기 원문`} className="inline-block py-1 text-xs font-semibold text-ink-3">
                  후기 원문 보기
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export function Avatar({ r, className }: { r: FoodReview; className: string }) {
  return <img src={r.avatar} alt="" loading="lazy" className={`shrink-0 rounded-full border border-line object-cover ${className}`} />;
}

/** 옆으로 넘기는 사진. 손가락으로 밀거나, 마우스로는 양옆 화살표 */
export function Photos({ post, first, ratio = 4 / 5, counter = true }: { post: FoodPost; first: boolean; /** 가로/세로 */ ratio?: number; counter?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  // 손을 대면 나머지 사진도 미리 불러와 넘길 때 비어 보이지 않게
  const [touched, setTouched] = useState(false);
  const n = post.photos.length;
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });

  return (
    <div className="group relative" onPointerEnter={() => setTouched(true)}>
      <div
        ref={track}
        onScroll={(e) => {
          setTouched(true);
          setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth));
        }}
        style={{ aspectRatio: ratio }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-line"
      >
        {post.photos.map(([src, w, h], i) => (
          <img
            key={src}
            src={src}
            width={w}
            height={h}
            alt={`${post.name} 사진 ${i + 1}`}
            loading={(first && i === 0) || touched ? "eager" : "lazy"}
            decoding="async"
            className="size-full shrink-0 snap-center snap-always object-cover"
          />
        ))}
      </div>
      {n > 1 && (
        <>
          {counter && <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">{at + 1}/{n}</span>}
          {at > 0 && <Arrow side="left" onClick={() => go(at - 1)} />}
          {at < n - 1 && <Arrow side="right" onClick={() => go(at + 1)} />}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {post.photos.map(([src], i) => (
              <span key={src} className={`size-1.5 rounded-full shadow-[0_0_2px_rgb(0_0_0/0.5)] ${i === at ? "bg-white" : "bg-white/50"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Arrow({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "이전 사진" : "다음 사진"}
      className={`absolute top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-black opacity-0 transition-opacity focus-visible:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 ${side === "left" ? "left-2.5" : "right-2.5"}`}
    >
      <Icon size={20} />
    </button>
  );
}
