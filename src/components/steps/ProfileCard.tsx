"use client";

import { useState } from "react";
import { Check, Pencil, Share } from "lucide-react";
import { myFace, type Progress } from "@/lib/progress";
import { DEFAULT_NICK, NICK_MAX, setProfile, useProfile } from "@/lib/profile";
import { FaceAvatar } from "./FaceAvatar";

export function ProfileCard({ pr, onPickFace }: { pr: Progress; onPickFace: () => void }) {
  const profile = useProfile();
  const nick = profile.nickname || DEFAULT_NICK;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const save = () => {
    setProfile({ nickname: draft.trim().slice(0, NICK_MAX) });
    setEditing(false);
  };
  const share = async () => {
    const text = `${nick} · Lv.${pr.level.rank} ${pr.level.name} · ${pr.title}\n서울 갤러리 ${pr.visited}곳, ${pr.score}점 — 아트프렌즈 발자국`;
    const data = { title: "내 서울 갤러리 발자국", text, url: location.origin };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else {
      await navigator.clipboard?.writeText(`${text}\n${location.origin}`);
      alert("복사했어요");
    }
  };

  return (
    <section className="mt-3 overflow-hidden rounded-3xl bg-feature text-paper">
      <div className="flex items-center gap-4 p-5 pb-4">
        <button onClick={onPickFace} aria-label="대표 얼굴 바꾸기" className="group relative">
          <FaceAvatar face={myFace(pr, profile.face)} rank={pr.level.rank} size={76} shape={profile.shape} frame={profile.frame} />
          <span className="absolute -bottom-1 -right-1 rounded-full border-2 border-feature bg-paper px-1.5 text-[11px] font-bold text-ink tabular-nums">
            Lv.{pr.level.rank}
          </span>
        </button>
        <div className="min-w-0 flex-1">
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                value={draft}
                maxLength={NICK_MAX}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={DEFAULT_NICK}
                aria-label="닉네임"
                className="min-w-0 flex-1 rounded-lg bg-paper/15 px-2 py-1 text-lg font-bold text-paper outline-none placeholder:text-paper/40 focus:bg-paper/25"
              />
              <button type="submit" aria-label="저장" className="grid size-8 place-items-center rounded-full bg-paper text-ink">
                <Check size={16} strokeWidth={3} />
              </button>
            </form>
          ) : (
            <button
              onClick={() => {
                setDraft(profile.nickname);
                setEditing(true);
              }}
              className="flex max-w-full items-center gap-1.5 text-left"
            >
              <span className="truncate text-base font-semibold text-paper/85">{nick}</span>
              <Pencil size={14} className="shrink-0 opacity-60" />
            </button>
          )}
          {/* 종합 레벨이 이 사람을 나타내는 대표 칭호 */}
          <p className={`mt-1 truncate font-extrabold leading-none tracking-tight ${pr.level.name.length > 4 ? "text-[26px]" : "text-[32px]"}`}>{pr.level.name}</p>
          <p className="mt-1.5 truncate text-sm text-paper/70">{pr.title}</p>
        </div>
        <button onClick={share} aria-label="내 발자국 공유" className="grid size-9 shrink-0 place-items-center rounded-full bg-paper/10">
          <Share size={17} />
        </button>
      </div>

      <div className="border-t border-paper/10 px-5 py-4">
        <div className="flex items-end justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-paper/60">Total score</p>
          <p className="text-xs text-paper/60 tabular-nums">
            {pr.visited}곳 · 동네 {pr.areas.filter((a) => a.n).length}/{pr.areas.length}
          </p>
        </div>
        <p className="mt-1 text-[38px] font-bold leading-none tabular-nums">
          {pr.score.toLocaleString()}
          <span className="ml-1 text-base font-semibold text-paper/60">점</span>
        </p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper/15">
          <div className="h-full rounded-full bg-paper transition-[width] duration-700" style={{ width: `${Math.max(2, pr.toNext * 100)}%` }} />
        </div>
        <p className="mt-2 text-xs text-paper/70">
          {pr.next ? (
            <>
              Lv.{pr.next.rank} <b className="text-paper">{pr.next.name}</b>까지 {pr.next.min - pr.score}점
            </>
          ) : (
            "최고 레벨이에요. 서울의 갤러리를 가장 많이 걸은 사람 중 하나예요."
          )}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-paper/85">{pr.level.line}</p>
      </div>
    </section>
  );
}
