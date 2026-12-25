"use client";

import { useRouter } from "next/navigation";
import { SeoulMap } from "@/components/SeoulMap";
import { useSelectedArea } from "@/components/AppShell";
import { useVisits } from "@/lib/visits";

/** 서울 일러스트 지도 (주변 탭 아래쪽) */
export function SeoulOverview() {
  const { area, setArea } = useSelectedArea();
  const router = useRouter();
  const visits = useVisits();
  return (
    <section className="mt-5">
      <SeoulMap selected={area} onSelect={setArea} onOpen={(id) => router.push(`/area/${id}`)} visited={visits} />
      <p className="mt-1 text-center text-xs text-ink-3">● 다녀온 곳 · ○ 아직 안 가 본 곳 — 지역을 한 번 더 누르면 갤러리 목록으로</p>
    </section>
  );
}
