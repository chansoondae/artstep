"use client";

import { usePathname } from "next/navigation";

/** 현재 경로. /?v=morandi 같은 홈 주소는 /look/* 로 미리 만들어 두므로 (next.config.ts) 홈으로 취급 */
export function useAppPath() {
  const path = usePathname();
  return path.startsWith("/look/") ? "/" : path;
}
