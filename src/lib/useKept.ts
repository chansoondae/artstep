"use client";

import { useState } from "react";

// 상세에 들어갔다 돌아와도 검색어·필터가 남도록, 새로고침 전까지 메모리에 보관
const kept = new Map<string, unknown>();

export function useKept<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => (kept.has(key) ? (kept.get(key) as T) : initial));
  const set = (next: T) => {
    kept.set(key, next);
    setValue(next);
  };
  return [value, set] as const;
}
