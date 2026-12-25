import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CompareView, type ComparePhoto } from "@/components/food/CompareView";
import { FOOD } from "@/lib/food";
import edits from "@/../scripts/food_edits.json";

export const metadata: Metadata = { title: "사진 보정 비교", robots: { index: false } };

/** 보정 전후를 보고 고르는 내부 화면. 개발 서버에서만 열림 (보정본: scripts/food_develop.py preview) */
export default function ComparePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const all = edits as Record<string, Record<string, number | string>>;
  const seen = new Set<string>();
  const photos: ComparePhoto[] = FOOD.flatMap((p) =>
    p.photos.flatMap(([src, w, h], i) => {
      const id = src.slice(src.lastIndexOf("/") + 1, -".webp".length);
      const { by, ...params } = all[id] ?? { by: "skip" };
      if (by === "skip" || seen.has(id)) return [];
      seen.add(id);
      return [{ id, w, h, shop: p.name, no: i + 1, params: params as Record<string, number> }];
    }),
  );
  return <CompareView photos={photos} total={new Set(FOOD.flatMap((p) => p.photos.map((x) => x[0]))).size} />;
}
