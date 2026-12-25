"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Crown, RefreshCw, Search } from "lucide-react";
import { Logo } from "@/components/Logo";
import { SettingsLink } from "@/components/PageHeader";
import { FaceAvatar } from "@/components/steps/FaceAvatar";
import { DEFAULT_NICK, useProfile } from "@/lib/profile";
import { myFace, type Progress } from "@/lib/progress";

type Props = { pr: Progress; /** 이번에 체크한 수 */ fresh: number; /** 갤러리왕 순위 (예시 이용자만) */ rank: number | null; onShuffle: () => void; children?: ReactNode };

const CARD = "172px";
/** 맨 위에 늘 있는 배경색 띠의 두께 */
const STRIP = 6;
const SAFE = "env(safe-area-inset-top, 0px)";
const BAR = `(58px + ${SAFE})`;
/** 펼친 값에서 접힌 값으로. --p 는 접힌 정도 (0→1) */
const mix = (open: string, shut: string) => `calc(${open} + (${shut} - ${open}) * var(--p, 0))`;
/** 앞 절반에 사라지고, 뒤 절반에 나타남 */
const OUT = "calc(1 - 2.5 * var(--p, 0))";
const IN = "calc(2.5 * var(--p, 0) - 1.5)";

/**
 * 프로필 카드 하나가 맨 위에 붙은 채 스크롤한 만큼 줄어들어 한 줄이 됨.
 * 아래 끝이 피드와 같은 속도로 올라가고, 글자·숫자·얼굴·막대는 각자 접힌 자리로 옮겨 감.
 * 차지하는 높이(CARD)는 그대로라 피드가 밀리지 않음
 */
export function FeedProfile({ pr, fresh, rank, onShuffle, children }: Props) {
  const { face, nickname, shape, frame } = useProfile();
  const top = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [shut, setShut] = useState(false);

  // 다시 그리지 않고 --p 만 바꿈
  useEffect(() => {
    let id = 0;
    const update = () => {
      id = 0;
      if (!top.current || !card.current || !bar.current) return;
      const range = parseFloat(CARD) - bar.current.offsetHeight;
      const p = Math.min(1, Math.max(0, (STRIP - top.current.getBoundingClientRect().top) / range));
      card.current.style.setProperty("--p", p.toFixed(4));
      setShut(p > 0.8);
    };
    const onScroll = () => (id ||= requestAnimationFrame(update));
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const nick = nickname || DEFAULT_NICK;
  const textRight = mix("110px", "102px");

  return (
    <>
      <div className="flex items-center justify-between pb-1.5 pt-[calc(env(safe-area-inset-top)+10px)]">
        <Logo eyebrow />
        <span className="-mr-1.5 flex items-center">
          <Link href="/all" aria-label="검색" className="grid size-11 place-items-center rounded-full text-ink-2 active:bg-accent-soft">
            <Search size={20} />
          </Link>
          <button onClick={onShuffle} aria-label="피드 새로 섞기" className="grid size-11 place-items-center rounded-full text-ink-2 active:bg-accent-soft">
            <RefreshCw size={18} />
          </button>
          <SettingsLink />
        </span>
      </div>

      {/* 최신 iOS 사파리는 맨 위에 붙은 요소의 색으로 상태 표시줄을 칠하고, 내려온 뒤에도 그 색을 남겨 둠.
          카드 대신 늘 배경색인 이 띠를 집게 해서 색이 바뀌지 않게 */}
      <div aria-hidden className="fixed inset-x-0 top-0 z-[31] bg-paper" style={{ height: STRIP }} />
      <div ref={top} />
      <div className="pointer-events-none sticky z-30 -mx-4" style={{ height: CARD, top: STRIP }}>
        <div ref={bar} className="invisible absolute" style={{ height: `calc${BAR}` }} />
        <div
          ref={card}
          data-profile
          className="pointer-events-auto relative overflow-hidden bg-accent text-on-accent"
          style={{ height: mix(CARD, BAR), marginInline: mix("16px", "0px"), borderRadius: mix("24px", "0px") }}
        >
          <Link
            href="/steps"
            aria-label={`${nick} · 내 전시 기록 · Lv.${pr.level.rank} ${pr.level.name} · 갤러리 ${pr.visited}곳 · 전시 ${pr.shows}개`}
            className="absolute inset-0 block"
          >
            <span
              className="absolute flex items-center gap-1.5 whitespace-nowrap leading-5"
              style={{ left: mix("20px", "16px"), right: textRight, top: mix("22px", `(8px + ${SAFE})`), fontSize: mix("16px", "14px") }}
            >
              <Crown size={17} className="shrink-0" />
              <b className="truncate">{nick}</b>
              <span className="shrink-0 text-[13px] font-semibold opacity-85">Lv.{pr.level.rank} {pr.level.name}</span>
              {fresh > 0 && <b key={fresh} className="feed-pop shrink-0 text-[13px] tabular-nums" style={{ opacity: IN }}>+{fresh}</b>}
            </span>

            <span
              className="absolute flex items-baseline whitespace-nowrap font-bold"
              style={{ left: mix("20px", "16px"), top: mix("50px", `(28px + ${SAFE})`), height: mix("46px", "22px"), lineHeight: mix("46px", "22px"), fontSize: mix("16px", "13px") }}
            >
              <b key={pr.visited} className="feed-pop mr-0.5 font-extrabold tracking-tight tabular-nums text-[var(--count)]" style={{ fontSize: mix("46px", "18px") }}>{pr.visited}</b>
              <span className="mr-1 text-[var(--count)]">개</span>갤러리
              <span className="relative">
                <span className="max-[374px]:invisible" style={{ opacity: OUT }}>를 방문했어요</span>
                <span className="absolute left-0 top-0 pl-1" style={{ opacity: IN }} aria-hidden>· 전시 <b className="text-[var(--count)]">{pr.shows}개</b></span>
              </span>
            </span>

            <span className="absolute left-5 text-sm font-semibold" style={{ top: mix("104px", "64px"), opacity: OUT }}>
              전시 <b className="text-[var(--count)]">{pr.shows}개</b>{rank !== null && ` · 갤러리왕 ${rank}위`}
            </span>

            <span
              className="absolute overflow-hidden rounded-full bg-on-accent/25"
              style={{ left: mix("20px", "0px"), right: mix("124px", "0px"), bottom: mix("24px", "0px"), height: mix("6px", "4px") }}
            >
              <span className="block h-full rounded-full bg-on-accent transition-[width] duration-500" style={{ width: `${Math.max(3, pr.toNext * 100)}%` }} />
            </span>

            <span
              className="absolute origin-top-right rounded-full bg-on-accent/15 p-1.5"
              style={{ right: mix("18px", "52px"), top: mix("43px", `(9px + ${SAFE})`), transform: `scale(${mix("1", "0.44")})` }}
            >
              <FaceAvatar face={myFace(pr, face)} rank={pr.level.rank} size={74} shape={shape} frame={frame} />
            </span>
          </Link>
          <button
            onClick={onShuffle}
            inert={!shut}
            aria-label="피드 새로 섞기"
            className="absolute right-1.5 grid size-11 place-items-center rounded-full active:bg-on-accent/15"
            style={{ top: `calc(5px + ${SAFE})`, opacity: IN }}
          >
            <RefreshCw size={18} />
          </button>
        </div>
      </div>
      {children}
    </>
  );
}
