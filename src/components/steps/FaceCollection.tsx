"use client";

import { Lock } from "lucide-react";
import type { Progress } from "@/lib/progress";
import { myFace, unlockText } from "@/lib/progress";
import { setProfile, useProfile } from "@/lib/profile";

/** 작가 얼굴 모음. 열린 얼굴은 눌러서 대표 얼굴로 */
export function FaceCollection({ pr, onDone }: { pr: Progress; onDone?: () => void }) {
  const face = myFace(pr, useProfile().face);
  const open = pr.faces.filter((f) => f.open).length;
  return (
    <section id="faces" className="mt-8 scroll-mt-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">대표 얼굴</h2>
        <span className="text-sm text-ink-3 tabular-nums">
          <b className="text-accent">{open}</b> / {pr.faces.length}
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-3 min-[400px]:grid-cols-5">
        {pr.faces.map((f) => {
          const on = face === f.id;
          return (
            <li key={f.id}>
              <button
                disabled={!f.open}
                onClick={() => {
                  setProfile({ face: f.id });
                  onDone?.();
                }}
                aria-pressed={on}
                title={`〈${f.work}〉 ${f.by} — ${f.open ? f.why : `${unlockText(f)}에 열려요`}`}
                className="group flex w-full flex-col items-center gap-1 text-center disabled:cursor-not-allowed"
              >
                <span className={`relative block aspect-square w-full overflow-hidden rounded-full ${on ? "ring-[3px] ring-accent ring-offset-2 ring-offset-paper" : ""}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- 작은 정사각 초상 */}
                  <img
                    src={`/faces/${f.id}.jpg`}
                    alt=""
                    className={`size-full object-cover transition-transform duration-300 ${f.open ? "group-hover:scale-110" : "scale-110 opacity-40 blur-[3px] grayscale"}`}
                  />
                  {!f.open && (
                    <span className="absolute inset-0 grid place-items-center text-ink-2">
                      <Lock size={16} />
                    </span>
                  )}
                </span>
                <span className={`line-clamp-1 text-[11px] font-semibold ${f.open ? "" : "text-ink-3"}`}>{f.name}</span>
                <span className="line-clamp-2 text-[10px] leading-tight text-ink-3">{f.open ? f.by : unlockText(f)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
