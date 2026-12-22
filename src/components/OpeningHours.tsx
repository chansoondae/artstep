"use client";

import { Clock } from "lucide-react";
import type { Gallery } from "@/lib/galleries";
import { openState } from "@/lib/hours";
import { useNow } from "@/lib/useNow";

/** 지금 볼 수 있는지 한마디 (목록용) */
export function OpenText({ g }: { g: Gallery }) {
  const now = useNow();
  const s = now ? openState(g, now) : null;
  if (!s) return null;
  return <span className={s.open ? "font-semibold text-ok" : ""}>{s.open ? "운영 중" : s.label}</span>;
}

const ORDER = [1, 2, 3, 4, 5, 6, 0]; // 월~일 (text 배열은 월요일부터)

export function OpeningHours({ g }: { g: Gallery }) {
  const now = useNow();
  if (!g.hours?.text?.length) {
    return (
      <div className="flex gap-3">
        <dt className="w-12 shrink-0 font-bold text-accent">운영</dt>
        <dd className="text-ink-3">운영시간 정보가 없어요. 방문 전 확인해 주세요.</dd>
      </div>
    );
  }
  const s = now ? openState(g, now) : null;
  return (
    <div className="flex gap-3">
      <dt className="w-12 shrink-0 font-bold text-accent">운영</dt>
      <dd className="min-w-0 flex-1">
        {s && (
          <p className="mb-1.5 flex items-center gap-1.5">
            <Clock size={14} className={s.open ? "text-ok" : "text-ink-3"} />
            <span className={`font-bold ${s.open ? "text-ok" : "text-ink-2"}`}>
              {s.open ? "운영 중" : "운영 종료"}
            </span>
            <span className="text-ink-3">· {s.label}</span>
          </p>
        )}
        <ul className="space-y-0.5 text-ink-2">
          {g.hours.text.map((line, i) => {
            const today = now && ORDER[i] === now.day;
            const [day, ...rest] = line.split(": ");
            return (
              <li key={i} className={`flex gap-2 ${today ? "font-bold text-ink" : ""}`}>
                <span className="w-12 shrink-0">{day}</span>
                <span>{rest.join(": ").replace("휴무일", "휴관")}</span>
              </li>
            );
          })}
        </ul>
        <p className="mt-1.5 text-[11px] text-ink-3">Google 기준 · 전시 교체 기간이나 공휴일엔 다를 수 있어요</p>
      </dd>
    </div>
  );
}
