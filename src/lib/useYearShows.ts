"use client";

import { yearKeys } from "./ranking";
import { useSeoulToday } from "./useSeoulToday";
import { useSeen } from "./visits";

/** 올해 서울 전시 중 내가 본 수 */
export function useYearShows() {
  const today = useSeoulToday();
  const seen = useSeen();
  const keys = yearKeys(today);
  return { total: keys.size, mine: Object.keys(seen).filter((k) => keys.has(k)).length };
}
