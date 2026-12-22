"use client";

import { useEffect, useState } from "react";
import { EXHIBITIONS_CHECKED_ON, todayISO } from "./exhibitions";

/** 첫 렌더는 확인일, 마운트 후 실제 서울 날짜 (프리렌더 안정성) */
export function useSeoulToday() {
  const [d, setD] = useState(EXHIBITIONS_CHECKED_ON);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 현재 날짜는 마운트 후에만 읽음
    setD(todayISO());
  }, []);
  return d;
}
