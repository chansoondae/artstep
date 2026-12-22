"use client";

import { useSyncExternalStore } from "react";
import { seoulNow } from "./hours";

// 목록에 갤러리가 200곳 넘게 떠도 타이머는 하나만 (1분마다)
type Now = ReturnType<typeof seoulNow>;
let now: Now | null = null;
let timer: ReturnType<typeof setInterval> | undefined;
const subs = new Set<() => void>();

function refresh() {
  const next = seoulNow();
  if (now && next.day === now.day && next.minutes === now.minutes) return;
  now = next;
  subs.forEach((f) => f());
}
function subscribe(f: () => void) {
  subs.add(f);
  if (subs.size === 1) {
    timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh); // 앱으로 돌아왔을 때 바로 갱신
  }
  return () => {
    subs.delete(f);
    if (!subs.size) {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      now = null;
    }
  };
}

/** 서울의 지금 요일·시각. 서버 렌더와 첫 화면에서는 null (정적 HTML 과 어긋나지 않게) */
export const useNow = (): Now | null => useSyncExternalStore(subscribe, () => (now ??= seoulNow()), () => null);
