"use client";

import { Check } from "lucide-react";
import { FRAMES, SHAPES, TAGS, shapeCls } from "@/lib/look";
import { myFace, type Progress } from "@/lib/progress";
import { DEFAULT_NICK, setProfile, useProfile } from "@/lib/profile";
import { TickerChip } from "@/components/ticker/TickerChip";

/** 이름표 꾸미기: 얼굴 모양 · 테두리 · 이름표 색. 홈의 '지금 본 사람들' 띠에 이렇게 보여요 */
export function LookEditor({ pr }: { pr: Progress }) {
  const p = useProfile();
  const face = myFace(pr, p.face);
  const sw = "relative grid size-8 place-items-center rounded-full ring-offset-2 ring-offset-paper";
  return (
    <section className="mt-8">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">이름표 꾸미기</h2>
      <div className="mt-3 rounded-3xl bg-surface p-4">
        <p className="text-xs text-ink-3">미리보기 — 홈의 ‘지금 본 사람들’ 띠에 이렇게 보여요</p>
        <div className="mt-2 flex">
          <TickerChip nick={p.nickname || DEFAULT_NICK} face={face} shape={p.shape} frame={p.frame} tag={p.tag} title="전시 제목" gallery="갤러리" ago="방금" me />
        </div>

        <p className="mt-4 text-xs font-semibold text-ink-2">얼굴 모양</p>
        <div className="mt-2 flex gap-2">
          {SHAPES.map((s) => (
            <button
              key={s.id}
              onClick={() => setProfile({ shape: s.id })}
              aria-pressed={p.shape === s.id}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${p.shape === s.id ? "border-ink bg-ink text-paper" : "border-line text-ink-2"}`}
            >
              <span className={`size-3.5 ${s.cls} ${p.shape === s.id ? "bg-paper" : "bg-ink-3"}`} />
              {s.name}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs font-semibold text-ink-2">테두리</p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {FRAMES.map((f) => (
            <button
              key={f.id}
              onClick={() => setProfile({ frame: f.id })}
              aria-label={`테두리 ${f.name}`}
              aria-pressed={p.frame === f.id}
              title={f.name}
              className={`${sw} ${p.frame === f.id ? "ring-2 ring-ink" : ""}`}
            >
              {f.color ? (
                <span className={`size-full ${shapeCls(p.shape)}`} style={{ boxShadow: `inset 0 0 0 5px ${f.color}` }} />
              ) : (
                <span className={`face-gold size-[26px] ${shapeCls(p.shape)} bg-paper text-[9px] font-bold leading-[26px] text-ink-2`}>Lv</span>
              )}
              {p.frame === f.id && <Check size={12} strokeWidth={3} className="absolute text-ink" />}
            </button>
          ))}
        </div>

        <p className="mt-4 text-xs font-semibold text-ink-2">이름표 색</p>
        <div className="mt-2 flex flex-wrap gap-2.5">
          {TAGS.map((t) => (
            <button
              key={t.id}
              onClick={() => setProfile({ tag: t.id })}
              aria-label={`이름표 ${t.name}`}
              aria-pressed={p.tag === t.id}
              title={t.name}
              className={`${sw} border border-line ${p.tag === t.id ? "ring-2 ring-ink" : ""}`}
              style={{ background: t.bg, color: t.fg }}
            >
              {p.tag === t.id && <Check size={13} strokeWidth={3} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
