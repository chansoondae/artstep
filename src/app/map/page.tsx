"use client";

import { useState } from "react";
import type { AreaId } from "@/data/areas";
import { AreaChips } from "@/components/AreaChips";
import { GALLERIES } from "@/lib/galleries";
import { GalleryMap } from "@/components/GalleryMap";
import { PageHeader } from "@/components/PageHeader";

export default function MapPage() {
  const [area, setArea] = useState<AreaId | "all">("all");
  const list = area === "all" ? GALLERIES : GALLERIES.filter((g) => g.area === area);
  return (
    <main className="px-4">
      <PageHeader title="갤러리 지도" />
      <AreaChips value={area} onChange={setArea} />
      {/* 전체: 바깥 동네까지 다 맞추면 너무 멀어지니 삼청~한남 도심을 먼저 보여 줌 */}
      <GalleryMap
        key={area}
        galleries={list}
        {...(area === "all" ? { center: [37.5605, 126.9875] as [number, number], zoom: 13, fit: false } : { zoom: 12 })}
        className="mt-3 h-[calc(100dvh-236px)] min-h-80"
      />
    </main>
  );
}
