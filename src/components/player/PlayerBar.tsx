"use client";

import Link from "next/link";
import { ChevronDown, ChevronUp, ListMusic, Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { useState } from "react";
import { fmtTime } from "@/lib/tts";
import { usePlayer } from "./PlayerProvider";

const RATES = [0.8, 1, 1.2, 1.5];

export function PlayerBar({ withNav }: { withNav: boolean }) {
  const p = usePlayer();
  const [showList, setShowList] = useState(false);
  if (!p.current) return null;
  const { state } = p;
  const pct = `${(state.progress * 100).toFixed(1)}%`;

  return (
    <div
      className="fixed inset-x-0 z-30"
      style={{ bottom: withNav ? "calc(var(--nav-h) + var(--safe-b))" : 0 }}
    >
      <div className="app-col relative">
        {/* 손잡이 */}
        <button
          aria-label={p.expanded ? "플레이어 접기" : "플레이어 펼치기"}
          onClick={() => p.setExpanded(!p.expanded)}
          className="absolute -top-6 left-1/2 flex h-12 w-24 -translate-x-1/2 items-start justify-center rounded-t-full bg-player pt-1.5 text-white/80"
        >
          {p.expanded ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
        </button>

        <div
          className="relative bg-player text-white"
          style={{ paddingBottom: withNav ? 0 : "var(--safe-b)" }}
        >
          {!p.expanded ? (
            <div className={`flex items-center gap-3 px-5 pt-3 ${withNav ? "pb-8" : "pb-3"}`}>
              <button onClick={() => p.setExpanded(true)} className="min-w-0 flex-1 text-left">
                <p className="truncate text-[15px] font-bold">{p.current.title}</p>
                <p className="truncate text-xs text-white/60">
                  {p.current.subtitle} · {fmtTime(state.elapsed)} / {fmtTime(state.duration)}
                </p>
              </button>
              <button
                onClick={p.toggle}
                aria-label={state.playing ? "일시정지" : "재생"}
                className="grid size-11 place-items-center rounded-full border-2 border-white"
              >
                {state.playing ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" className="ml-0.5" />}
              </button>
              <button onClick={p.close} aria-label="닫기" className="p-1 text-white/70">
                <X size={22} />
              </button>
              <div className="absolute inset-x-0 top-0 h-[3px] bg-white/15">
                <div className="h-full bg-accent" style={{ width: pct }} />
              </div>
            </div>
          ) : (
            <div className="px-5 pb-5 pt-5">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {p.current.href ? (
                    <Link href={p.current.href} className="block truncate text-xl font-bold">
                      {p.current.title}
                    </Link>
                  ) : (
                    <p className="truncate text-xl font-bold">{p.current.title}</p>
                  )}
                  <p className="mt-0.5 truncate text-xs text-white/60">
                    {p.current.subtitle}
                    {state.voiceName ? ` · 음성: ${state.voiceName}` : ""}
                  </p>
                </div>
                <button onClick={p.close} aria-label="닫기" className="-mr-1 p-1 text-white/80">
                  <X size={24} />
                </button>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <button
                  onClick={() => p.skip(-5)}
                  className="shrink-0 rounded-md border border-white/40 px-2 py-0.5 text-sm"
                  aria-label="5초 뒤로"
                >
                  ‹ 5&quot;
                </button>
                <div className="flex-1">
                  <input
                    type="range"
                    className="seek w-full"
                    min={0}
                    max={1000}
                    value={Math.round(state.progress * 1000)}
                    onChange={(e) => p.seek(+e.target.value / 1000)}
                    style={{ ["--p" as string]: pct }}
                    aria-label="재생 위치"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-white/60 tabular-nums">
                    <span>{fmtTime(state.elapsed)}</span>
                    <span>{fmtTime(state.duration)}</span>
                  </div>
                </div>
                <button
                  onClick={() => p.skip(5)}
                  className="shrink-0 rounded-md border border-white/40 px-2 py-0.5 text-sm"
                  aria-label="5초 앞으로"
                >
                  5&quot; ›
                </button>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  onClick={() => p.setRate(RATES[(RATES.indexOf(p.rate) + 1) % RATES.length])}
                  className="w-12 rounded-full bg-white/10 py-1 text-xs font-semibold"
                  aria-label="재생 속도"
                >
                  {p.rate}x
                </button>
                <div className="flex items-center gap-8">
                  <button onClick={p.prev} aria-label="이전" className="text-white/80">
                    <SkipBack size={28} fill="currentColor" />
                  </button>
                  <button
                    onClick={p.toggle}
                    aria-label={state.playing ? "일시정지" : "재생"}
                    className="grid size-16 place-items-center rounded-full border-2 border-white"
                  >
                    {state.playing ? <Pause size={28} fill="white" /> : <Play size={28} fill="white" className="ml-1" />}
                  </button>
                  <button
                    onClick={p.next}
                    disabled={p.index + 1 >= p.queue.length}
                    aria-label="다음"
                    className="text-white/80 disabled:opacity-30"
                  >
                    <SkipForward size={28} fill="currentColor" />
                  </button>
                </div>
                <button
                  onClick={() => setShowList((v) => !v)}
                  aria-label="재생 목록"
                  className={`w-12 rounded-full py-1 ${showList ? "bg-white/25" : ""}`}
                >
                  <ListMusic size={22} className="mx-auto" />
                </button>
              </div>

              {showList && (
                <ol className="no-scrollbar mt-4 max-h-56 overflow-y-auto rounded-xl bg-black/15 p-1.5">
                  {p.queue.map((t, i) => (
                    <li key={t.id}>
                      <button
                        onClick={() => p.jump(i)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                          i === p.index ? "bg-white/15 font-bold" : "text-white/80"
                        }`}
                      >
                        <span className="w-5 text-right text-xs tabular-nums text-white/50">{i + 1}</span>
                        <span className="truncate">{t.title}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}

              {!state.supported && (
                <p className="mt-3 text-xs text-white/70">이 브라우저는 음성 읽기(Web Speech API)를 지원하지 않습니다.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
