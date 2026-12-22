"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Settings } from "lucide-react";
import { Logo } from "./Logo";
import { FaceAvatar } from "./steps/FaceAvatar";
import { useProfile } from "@/lib/profile";
import { useProgress } from "@/lib/useProgress";
import { myFace } from "@/lib/progress";

/** 내 얼굴과 레벨 → 내 전시 기록 */
export function MeLink() {
  const { face, nickname, shape, frame } = useProfile();
  const pr = useProgress();
  return (
    <Link href="/steps" aria-label={`내 전시 기록 · ${nickname || "내 이름표"} · Lv.${pr.level.rank}`} className="relative grid size-9 place-items-center">
      <FaceAvatar face={myFace(pr, face)} rank={pr.level.rank} size={30} shape={shape} frame={frame} />
    </Link>
  );
}

/** 톱니: 설정 열기. 설정 화면에서 다시 누르면 원래 화면으로 */
export function SettingsLink() {
  const path = usePathname();
  const router = useRouter();
  const on = path === "/settings";
  const cls = "grid size-9 place-items-center rounded-full transition-[color,background-color,rotate] duration-300";
  if (on)
    return (
      <button
        onClick={() => (history.length > 1 ? router.back() : router.push("/"))}
        aria-label="설정 닫기"
        aria-pressed
        className={`${cls} rotate-90 bg-ink text-paper`}
      >
        <Settings size={20} />
      </button>
    );
  return (
    <Link href="/settings" aria-label="설정" className={`${cls} text-ink-2 hover:bg-surface`}>
      <Settings size={20} />
    </Link>
  );
}

/** 머리말: 왼쪽은 브랜드 줄 + 제목, 오른쪽은 내 얼굴·설정만 (서로 붙지 않게) */
export function PageHeader({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="flex items-center justify-between gap-3 pb-2 pt-[calc(max(env(safe-area-inset-top),16px)+4px)]">
      <div className="min-w-0">
        <Logo eyebrow />
        <h1 className="mt-1 truncate text-[22px] font-bold leading-tight tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-ink-3">{sub}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <MeLink />
        <SettingsLink />
      </div>
    </header>
  );
}
