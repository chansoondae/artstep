"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, ExternalLink, Eye, X } from "lucide-react";
import { see } from "@/lib/step";
import { seenKey, useSeen } from "@/lib/visits";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { dday, detailOf, exhibitionsOf, EXHIBITIONS_CHECKED_ON, fmtRange, linkLabel, type Exhibition } from "@/lib/exhibitions";

const SHOW_FIRST = 2; // 전시가 많으면 앞의 둘만 펼치고 나머지는 접어 둠

export function CurrentExhibitions({ galleryId }: { galleryId: string }) {
  const today = useSeoulToday();
  const list = exhibitionsOf(galleryId, today);
  const [all, setAll] = useState(false);
  const [view, setView] = useState<{ src: string; cap: string } | null>(null);
  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setView(null);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden"; // 크게 보는 동안 뒤 화면이 밀리지 않게
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [view]);
  if (!list.length) return null;
  const shown = all ? list : list.slice(0, SHOW_FIRST);

  return (
    <section className="mt-8">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">
        현재 전시 · On View <span className="text-accent tabular-nums">{list.length}</span>
      </h2>
      <div className="mt-3 space-y-4">
        {shown.map((e) => (
          <ExhibitionCard key={e.title} galleryId={galleryId} e={e} today={today} onOpen={setView} />
        ))}
      </div>
      {list.length > SHOW_FIRST && !all && (
        <button onClick={() => setAll(true)} className="mt-3 w-full rounded-xl bg-paper py-2.5 text-sm font-semibold text-accent">
          전시 {list.length - SHOW_FIRST}개 더 보기
        </button>
      )}
      <p className="mt-2 text-[11px] text-ink-3">
        공식 홈페이지·전시 정보 사이트 기준 · {EXHIBITIONS_CHECKED_ON.replaceAll("-", ".")} 확인 · 이미지 © 각 갤러리·작가
      </p>

      {view && (
        <div role="dialog" aria-modal="true" aria-label="작품 크게 보기" onClick={() => setView(null)} className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-black/90 p-4">
          <button autoFocus aria-label="닫기" className="absolute right-3 top-[max(env(safe-area-inset-top),12px)] grid size-10 place-items-center rounded-full bg-white/15 text-white">
            <X size={22} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- 원본 비율 그대로 */}
          <img src={view.src} alt={view.cap} className="max-h-[80dvh] max-w-full object-contain" />
          {view.cap && <p className="mt-3 max-w-md text-center text-sm text-white/80">{view.cap}</p>}
        </div>
      )}
    </section>
  );
}

function ExhibitionCard({ galleryId, e, today, onOpen }: { galleryId: string; e: Exhibition; today: string; onOpen: (w: { src: string; cap: string }) => void }) {
  const seenOn = useSeen()[seenKey(galleryId, e.title)];
  const notYet = Boolean(e.start && e.start > today);
  const d = detailOf(e);
  const dd = dday(e, today);
  const [more, setMore] = useState(false);
  const intro = d?.intro ?? [];
  const long = intro.join("").length > 220;
  const works = d?.works ?? [];

  return (
    <article className="overflow-hidden rounded-2xl bg-paper">
      {e.image ? (
        <button onClick={() => onOpen({ src: e.image!, cap: e.title })} className="block w-full" aria-label="포스터 크게 보기">
          <Image src={e.image} alt={`${e.title} 전시 이미지`} width={480} height={360} sizes="(max-width: 480px) 100vw, 480px" className="h-auto max-h-[420px] w-full bg-surface object-cover" />
        </button>
      ) : null}
      <div className="p-4">
        <div className="flex items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${dd.urgent ? "bg-[var(--urgent-strong)] text-white" : "bg-accent-soft text-accent"}`}>{dd.label}</span>
          <span className="text-xs text-ink-3 tabular-nums">{fmtRange(e)}</span>
        </div>
        <div className="mt-2 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-bold leading-snug">{e.title}</h3>
            {e.artist && <p className="mt-0.5 text-sm text-ink-2">{e.artist}</p>}
            {e.venue && <p className="mt-0.5 text-xs text-ink-3">{e.venue}</p>}
          </div>
          {/* 봤어요: 전시마다 눈 표시 (갤러리 방문도 같이) */}
          <button
            onClick={() => see(galleryId, e.title, e.end)}
            disabled={notYet}
            aria-pressed={Boolean(seenOn)}
            aria-label={seenOn ? `${e.title} 봤어요 표시 지우기` : `${e.title} 봤어요`}
            className={`flex shrink-0 flex-col items-center gap-0.5 rounded-2xl px-3 py-2 text-[11px] font-bold transition active:scale-95 disabled:opacity-40 ${
              seenOn ? "bg-accent text-on-accent" : "border border-line bg-surface text-ink-2"
            }`}
          >
            <span className="relative">
              <Eye size={22} strokeWidth={2.2} />
              {seenOn && <Check size={12} strokeWidth={3.5} className="absolute -right-1.5 -top-1 rounded-full bg-on-accent p-[1px] text-accent" />}
            </span>
            {notYet ? "곧 열려요" : seenOn ? `${seenOn.slice(5).replace("-", ".")} 봤어요` : "봤어요"}
          </button>
        </div>

        {intro.length > 0 && (
          <div className="mt-3">
            {d?.lang === "en" && <span className="mb-1 inline-block rounded border border-line px-1.5 text-[10px] font-semibold text-ink-3">공식 소개 원문 (영어)</span>}
            <div className={`space-y-2 text-[15px] leading-7 text-ink-2 ${!more && long ? "line-clamp-5" : ""}`}>
              {(more ? intro : intro.slice(0, 2)).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            {long && (
              <button onClick={() => setMore(!more)} className="mt-1 text-sm font-semibold text-accent">
                {more ? "접기" : "더 보기"}
              </button>
            )}
          </div>
        )}

        {works.length > 0 && (
          <ul className="-mx-4 mt-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
            {works.map((w) => (
              <li key={w.src} className="w-36 shrink-0 snap-start">
                <button onClick={() => onOpen(w)} className="block w-full text-left">
                  <Image src={w.src} alt={w.cap || `${e.title} 작품`} width={144} height={144} className="aspect-square w-full rounded-lg bg-surface object-cover" />
                  {w.cap && <span className="mt-1 line-clamp-2 block text-[11px] leading-tight text-ink-3">{w.cap}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}

        {e.url && (
          <a href={e.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-accent">
            {linkLabel(e.url)} <ExternalLink size={14} />
          </a>
        )}
      </div>
    </article>
  );
}
