"use client";

import { useMemo } from "react";
import type { AreaId } from "@/data/areas";
import { AreaChips } from "@/components/AreaChips";
import { GALLERIES } from "@/lib/galleries";
import { FOOD_SPOTS, foodArea } from "@/lib/food";
import { FoodMark, GalleryMap } from "@/components/GalleryMap";
import { PageHeader } from "@/components/PageHeader";
import { useKept } from "@/lib/useKept";

type Layers = { gallery: boolean; food: boolean; cafe: boolean };
const LAYERS = [
  { id: "gallery", name: "갤러리" },
  { id: "food", name: "맛집" },
  { id: "cafe", name: "카페" },
] as const;

export default function MapPage() {
  const [area, setArea] = useKept<AreaId | "all">("map.area", "all");
  const [layers, setLayers] = useKept<Layers>("map.layers", { gallery: true, food: true, cafe: true });

  const { galleries, foods, bounds } = useMemo(() => {
    const galleries = GALLERIES.filter((g) => area === "all" || g.area === area);
    const foods = FOOD_SPOTS.filter((f) => area === "all" || foodArea(f) === area);
    // 켜고 끌 때 지도가 움직이지 않게 범위는 동네 기준으로 고정
    return { galleries, foods, bounds: [...galleries, ...foods] };
  }, [area]);
  const count = { gallery: galleries.length, food: foods.filter((f) => f.kind === "food").length, cafe: foods.filter((f) => f.kind === "cafe").length };

  return (
    <main className="px-4">
      <PageHeader title={FOOD_SPOTS.length ? "갤러리·맛집 지도" : "갤러리 지도"} />
      <AreaChips value={area} onChange={setArea} />
      {FOOD_SPOTS.length > 0 && (
        <div role="group" aria-label="지도에 표시할 것" className="mt-2 grid grid-cols-3 gap-2">
          {LAYERS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLayers({ ...layers, [l.id]: !layers[l.id] })}
              aria-pressed={layers[l.id]}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold ${layers[l.id] ? "border-accent bg-surface text-ink" : "border-line text-ink-3 opacity-60"}`}
            >
              {l.id === "gallery" ? <span className="gm-dot block size-3.5 rounded-full" data-v="1" /> : <FoodMark kind={l.id} />}
              {l.name} <span className="font-medium tabular-nums text-ink-3">{count[l.id]}</span>
            </button>
          ))}
        </div>
      )}
      {/* 전체: 바깥 동네까지 다 맞추면 너무 멀어지니 삼청~한남 도심을 먼저 보여 줌 */}
      <GalleryMap
        key={area}
        galleries={layers.gallery ? galleries : []}
        foods={foods.filter((f) => layers[f.kind])}
        bounds={bounds}
        {...(area === "all" ? { center: [37.5605, 126.9875] as [number, number], zoom: 13, fit: false } : { zoom: 12 })}
        className={`mt-3 min-h-80 ${FOOD_SPOTS.length ? "h-[calc(100dvh-288px)]" : "h-[calc(100dvh-236px)]"}`}
      />
    </main>
  );
}
