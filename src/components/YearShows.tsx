"use client";

import Link from "next/link";
import { Eye } from "lucide-react";
import { HISTORY_YEAR } from "@/lib/exhibitions";
import { useYearShows } from "@/lib/useYearShows";

/** 올해 전시, 어디까지 가 봤니: 본 전시 / 앱에 실린 올해 전시 */
export function YearShows({ className = "" }: { className?: string }) {
  const { mine, total } = useYearShows();
  return (
    <Link href="/all" className={`block rounded-2xl bg-accent px-4 py-3.5 text-on-accent shadow-card active:opacity-90 ${className}`}>
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-bold">
          <Eye size={20} /> {HISTORY_YEAR} 전시
        </span>
        <span className="font-bold tabular-nums">
          <span className="text-xl">{mine}</span> / {total}
        </span>
      </span>
      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-on-accent/25">
        <span className="block h-full rounded-full bg-on-accent transition-[width] duration-700" style={{ width: `${total ? (mine / total) * 100 : 0}%` }} />
      </span>
      <span className="mt-1.5 block text-xs opacity-85">{mine ? "본 전시를 더 찾아서 채워 보세요 ›" : "올해 본 전시를 찾아 ‘봤어요’를 눌러 보세요 ›"}</span>
    </Link>
  );
}
