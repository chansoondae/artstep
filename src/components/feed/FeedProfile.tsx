"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Crown, RefreshCw, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { FaceAvatar } from "@/components/steps/FaceAvatar";
import { useProfile } from "@/lib/profile";
import { myFace, type Progress } from "@/lib/progress";

type Props = { pr: Progress; /** 이번에 체크한 수 */ fresh: number; /** 갤러리왕 순위 (예시 이용자만) */ rank: number | null; onShuffle: () => void; children?: ReactNode };

/** 처음엔 큰 프로필 카드, 스크롤하면 줄어들며 맨 위 한 줄 요약으로 바뀜 */
export function FeedProfile({ pr, fresh, rank, onShuffle, children }: Props) {
  const { face, shape, frame } = useProfile();
  const card = useRef<HTMLAnchorElement>(null);
  const bar = useRef<HTMLElement>(null);
  const [stuck, setStuck] = useState(false);

  // 스크롤한 만큼 카드는 작고 흐려지고(0→1), 요약은 카드가 사라진 뒤에 나타남. 다시 그리지 않도록 스타일만 바꿈
  useEffect(() => {
    let frameId = 0;
    const update = () => {
      frameId = 0;
      if (!card.current || !bar.current) return;
      const slot = card.current.parentElement!.getBoundingClientRect(); // 카드 자신은 크기가 바뀌므로 자리로 잼
      const p = Math.min(1, Math.max(0, -slot.top / Math.max(1, slot.height - bar.current.offsetHeight)));
      const gone = Math.min(1, Math.max(0, (p - 0.35) / 0.35));
      const q = Math.max(0, (p - 0.7) / 0.3);
      card.current.style.transform = `scale(${1 - 0.2 * p})`;
      card.current.style.opacity = String(1 - gone);
      bar.current.style.opacity = String(q);
      bar.current.style.transform = `translateY(${(q - 1) * 14}px)`;
      setStuck(q > 0.5);
    };
    const onScroll = () => (frameId ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const me = myFace(pr, face);
  const label = `내 전시 기록 · Lv.${pr.level.rank} ${pr.level.name} · 갤러리 ${pr.visited}곳 · 전시 ${pr.shows}개`;
  const shuffle = (
    <button onClick={onShuffle} aria-label="피드 새로 섞기" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 active:bg-accent-soft">
      <RefreshCw size={18} />
    </button>
  );

  return (
    <>
      <div className="flex items-center justify-between pb-1.5 pt-[calc(env(safe-area-inset-top)+10px)]">
        <Logo eyebrow />
        <span className="-mr-2.5 flex">
          <Link href="/all" aria-label="검색" className="grid size-11 place-items-center rounded-full text-ink-2 active:bg-accent-soft">
            <Search size={20} />
          </Link>
          {shuffle}
        </span>
      </div>

      <div>
        <Link
          ref={card}
          href="/steps"
          aria-label={label}
          inert={stuck}
          className="flex origin-bottom items-center gap-3 rounded-3xl bg-accent py-5 pl-5 pr-4 text-on-accent"
        >
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[15px] font-bold">
              <Crown size={18} /> {pr.level.name}
            </span>
            <span className="mt-1.5 flex flex-wrap items-baseline gap-x-1 text-base font-bold">
              <b key={pr.visited} className="feed-pop text-[46px] font-extrabold leading-none tracking-tight tabular-nums">{pr.visited}</b>
              개 갤러리를 방문했어요
            </span>
            <span className="mt-2 block text-sm font-semibold opacity-80">
              전시 {pr.shows}개{rank !== null && ` · 갤러리왕 ${rank}위`}
            </span>
          </span>
          <span className="relative mb-1.5 shrink-0 rounded-full bg-on-accent/15 p-1.5">
            <FaceAvatar face={me} rank={pr.level.rank} size={74} shape={shape} frame={frame} />
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full border-2 border-accent bg-on-accent px-2.5 text-[13px] font-bold leading-6 text-accent tabular-nums">
              Lv.{pr.level.rank}
            </span>
          </span>
        </Link>
      </div>
      {children}

      <header
        ref={bar}
        data-summary
        inert={!stuck}
        style={{ opacity: 0 }}
        className="fixed inset-x-0 top-0 z-30"
      >
        <div className="app-col flex items-center gap-1 border-b border-line bg-paper pl-4 pr-1.5 pt-[env(safe-area-inset-top)]">
          <Link href="/steps" aria-label={label} className="flex h-14 min-w-0 flex-1 items-center gap-2.5">
            <FaceAvatar face={me} rank={pr.level.rank} size={34} shape={shape} frame={frame} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-1.5 text-[13px] leading-tight">
                <b className="truncate">Lv.{pr.level.rank} {pr.level.name}</b>
                {fresh > 0 && <span key={fresh} className="feed-pop shrink-0 font-bold tabular-nums text-accent">+{fresh}</span>}
              </span>
              <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line">
                <span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(3, pr.toNext * 100)}%` }} />
              </span>
            </span>
            {([["갤러리", pr.visited], ["전시", pr.shows]] as const).map(([name, n]) => (
              <span key={name} className="min-w-11 shrink-0 text-center leading-none">
                <b key={n} className="feed-pop block text-xl leading-none tabular-nums">{n}</b>
                <span className="mt-1 block text-[11px] text-ink-2">{name}</span>
              </span>
            ))}
          </Link>
          {shuffle}
        </div>
      </header>
    </>
  );
}
