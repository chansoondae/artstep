"use client";

import { computeProgress } from "./progress";
import { useSeen, useVisits } from "./visits";

/** 내 기록 전체(발자국·본 전시)로 계산한 점수와 레벨. 화면마다 값이 달라지지 않게 항상 이것을 사용 */
export const useProgress = () => computeProgress(useVisits(), useSeen());
