"use client";

import { Eye } from "lucide-react";
import { useProfile, DEFAULT_NICK } from "@/lib/profile";
import { useSeen } from "@/lib/visits";
import { useProgress } from "@/lib/useProgress";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { myFace } from "@/lib/progress";
import type { TickerItem } from "@/lib/ticker";
import { TickerChip } from "./TickerChip";

/** 홈 상단: 전시를 본 사람들이 옆으로 흘러가는 띠. 맨 앞에는 내가 가장 최근에 본 전시 */
export function SeenTicker({ items }: { items: TickerItem[] }) {
  const seen = useSeen();
  const today = useSeoulToday();
  const profile = useProfile();
  const pr = useProgress();
  const last = Object.entries(seen)
    .filter(([k]) => GALLERY_BY_ID[k.split("|")[0]])
    .sort((a, b) => b[1].localeCompare(a[1]))[0];
  const mine = last
    ? {
        nick: profile.nickname || DEFAULT_NICK,
        face: myFace(pr, profile.face),
        shape: profile.shape,
        frame: profile.frame,
        tag: profile.tag,
        title: last[0].slice(last[0].indexOf("|") + 1),
        gallery: GALLERY_BY_ID[last[0].split("|")[0]].name,
        href: `/gallery/${last[0].split("|")[0]}`,
        ago: "최근",
      }
    : null;

  const row = (hidden: boolean) => (
    <div className="flex shrink-0 gap-2 pr-2" aria-hidden={hidden || undefined}>
      {mine && <TickerChip {...mine} me />}
      {items.filter((it) => it.end >= today).map((it) => (
        <TickerChip key={it.nick} {...it} />
      ))}
    </div>
  );

  return (
    <section className="-mx-4 mt-2" aria-label="지금 전시를 본 사람들">
      <div className="mb-1.5 flex items-center gap-1.5 px-4 text-xs font-semibold text-ink-3">
        <Eye size={13} className="text-accent" /> 지금 본 사람들
        <span className="rounded-full border border-line px-1.5 py-px text-[10px] normal-case tracking-normal">예시</span>
      </div>
      <div className="ticker-mask overflow-hidden motion-reduce:overflow-x-auto">
        <div className="ticker-track flex w-max pl-4 hover:[animation-play-state:paused] focus-within:[animation-play-state:paused]">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
