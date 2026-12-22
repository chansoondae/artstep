"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, Footprints, Route } from "lucide-react";
import { COURSE_STOPS, courseUrl, fmtClock, planCourse } from "@/lib/course";
import { ShowBadge } from "@/components/ShowBadge";
import { CourseMap } from "@/components/map/CourseMap";
import type { Gallery } from "@/lib/galleries";
import { useNow } from "@/lib/useNow";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { useSeen, useVisits } from "@/lib/visits";

const DAYS = "일월화수목금토";

/** 걸어서 도는 추천 코스: 아직 안 가 본 곳 · 지금 하는 전시 · 도착할 때 문 연 곳 */
export function CourseCard({ galleries, origin, here = false, title, className = "" }: { galleries: Gallery[]; origin: { lat: number; lng: number; name: string }; /** 출발점이 실제 내 위치인지 */ here?: boolean; title: string; className?: string }) {
  const now = useNow();
  const today = useSeoulToday();
  const visits = useVisits();
  const seen = useSeen();
  const { lat, lng } = origin;
  // 화면을 연 때의 시각으로 고정 (1분마다 코스가 바뀌면 헷갈리니까)
  const [openedAt, setOpenedAt] = useState(now);
  if (!openedAt && now) setOpenedAt(now);
  const course = useMemo(
    () => (openedAt ? planCourse({ origin: { lat, lng }, galleries, visits, seen, today, now: openedAt }) : null),
    [openedAt, lat, lng, galleries, visits, seen, today],
  );

  if (!openedAt) return <div className={`h-72 animate-pulse rounded-3xl bg-surface ${className}`} />;
  if (!course)
    return (
      <section className={`rounded-3xl bg-surface p-5 text-sm text-ink-2 ${className}`}>
        <p className="font-bold text-ink">{title}</p>
        <p className="mt-1">걸어서 갈 만한 새 갤러리를 찾지 못했어요. 다른 동네를 골라 보세요.</p>
      </section>
    );

  const day = course.dayOffset === 0 ? "오늘" : course.dayOffset === 1 ? "내일" : `${DAYS[(openedAt.day + course.dayOffset) % 7]}요일`;
  return (
    <section className={`rounded-3xl bg-surface p-5 ${className}`}>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Route size={20} className="text-accent" /> {title}
      </h2>
      <p className="mt-1 text-sm text-ink-2">
        {day} {fmtClock(course.start)} 출발 · {course.stops.length}곳 · 걷기 {course.walkTotal}분
      </p>

      <CourseMap origin={origin} showOrigin={here} stops={course.stops} className="mt-4 h-72" />

      <ol className="mt-4">
        {course.stops.map((s, i) => (
          <li key={s.g.id} className="relative flex gap-3 pb-4 last:pb-0">
            {i < course.stops.length - 1 && <span className="absolute bottom-0 left-[13px] top-7 w-0.5 bg-line" aria-hidden />}
            <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-on-accent">{i + 1}</span>
            <Link href={`/gallery/${s.g.id}`} className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-bold">{s.g.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-ink-3">
                  {fmtClock(s.arrive)} 도착 · {s.walk}분
                </span>
              </span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-ink-2">
                {s.show && <ShowBadge closing={s.closing} />}
                <span className="truncate">{s.show ?? "아직 안 가 본 곳"}</span>
              </span>
              {!s.hoursKnown && <span className="block text-xs text-ink-3">운영시간 정보가 없어요. 가기 전에 확인하세요</span>}
            </Link>
          </li>
        ))}
      </ol>

      <p className="mt-4 flex items-start gap-1.5 text-xs leading-relaxed text-ink-3">
        <Footprints size={14} className="mt-0.5 shrink-0" />
        <span>
          안 가 본 곳과 곧 끝나는 전시부터 최대 {COURSE_STOPS}곳, 한 곳에 30분씩 잡았어요. 하루 세 곳이면 투어 데이 +15점.
        </span>
      </p>
      <p className="mt-2 text-xs text-ink-3">
        점선은 방문 순서예요. 골목길 안내가 필요하면{" "}
        <a href={courseUrl(course, origin)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-accent underline underline-offset-2">
          카카오맵 도보 길찾기 <ExternalLink size={12} />
        </a>
      </p>
    </section>
  );
}
