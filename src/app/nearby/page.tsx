"use client";

import { useMemo, useState } from "react";
import { LocateFixed } from "lucide-react";
import { AREAS, type AreaId } from "@/data/areas";
import { distanceKm, fmtDistance, GALLERIES } from "@/lib/galleries";
import { useKept } from "@/lib/useKept";
import { CourseCard } from "@/components/CourseCard";
import { GalleryRow } from "@/components/GalleryRow";
import { GalleryMap } from "@/components/GalleryMap";
import { PageHeader } from "@/components/PageHeader";
import { SeoulOverview } from "@/components/SeoulOverview";

type Origin = { lat: number; lng: number; name: string; area?: AreaId };
const FAR_KM = 5; // 이보다 멀면 걸어서 갈 곳이 없으니 동네를 고르게 안내

export default function Nearby() {
  const [origin, setOrigin] = useKept<Origin | null>("nearby-origin", null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const locate = () => {
    if (!navigator.geolocation) return setErr("이 기기에서는 위치를 쓸 수 없어요. 아래에서 동네를 골라 주세요.");
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (r) => {
        setOrigin({ lat: r.coords.latitude, lng: r.coords.longitude, name: "내 위치" });
        setErr(null);
        setLoading(false);
      },
      (e) => {
        setErr(e.code === e.PERMISSION_DENIED ? "위치 권한이 꺼져 있어요. 아래에서 동네를 골라도 돼요." : "위치를 찾지 못했어요. 아래에서 동네를 골라 주세요.");
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const near = useMemo(
    () =>
      origin
        ? GALLERIES.map((g) => ({ g, d: distanceKm(origin, g) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, 20)
        : [],
    [origin],
  );
  const mapped = useMemo(() => near.slice(0, 10).map((x) => x.g), [near]);
  const here = origin && !origin.area; // 실제 내 위치
  const far = here && near[0].d > FAR_KM;

  const areaPicker = (
    <div className="mt-4 flex flex-wrap gap-2">
      {AREAS.filter((a) => a.label).map((a) => (
        <button
          key={a.id}
          onClick={() => setOrigin({ lat: a.center[0], lng: a.center[1], name: a.name, area: a.id })}
          aria-pressed={origin?.area === a.id}
          className={`rounded-full border px-3.5 py-2 text-sm ${origin?.area === a.id ? "border-accent bg-accent font-bold text-on-accent" : "border-line bg-surface text-ink-2"}`}
        >
          {a.name}
        </button>
      ))}
    </div>
  );

  return (
    <main className="px-4">
      <PageHeader title="오늘 어디 갈까?" />
      <div className="mt-2 rounded-3xl bg-surface p-5">
        <p className="font-bold">{origin ? `${origin.name}에서 출발` : "어디서 출발할까요?"}</p>
        <button
          onClick={locate}
          disabled={loading}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl py-3 font-bold disabled:opacity-60 ${origin ? "border border-line text-accent" : "bg-accent text-on-accent"}`}
        >
          <LocateFixed size={20} /> {loading ? "찾는 중…" : here ? "내 위치 새로고침" : "내 위치로 찾기"}
        </button>
        {err && <p role="alert" className="mt-3 text-sm text-accent">{err}</p>}
        {far && <p className="mt-3 text-sm text-ink-2">가장 가까운 갤러리도 {fmtDistance(near[0].d)} 떨어져 있어요. 가 보고 싶은 동네를 골라 보세요.</p>}
        {areaPicker}
      </div>

      {origin && (
        <>
          {!far && <CourseCard key={`${origin.lat},${origin.lng}`} className="mt-4" galleries={GALLERIES} origin={origin} here={Boolean(here)} title={here ? "여기서 걷기 좋은 코스" : `${origin.name} 걷기 코스`} />}
          <GalleryMap key={origin.area ?? "me"} galleries={mapped} user={origin} className="mt-4 h-72" />
          <h2 className="mt-5 text-lg font-bold">가까운 순 {near.length}곳</h2>
          <ul className="mt-3 space-y-2">
            {near.map(({ g, d }) => (
              <GalleryRow key={g.id} g={g} meta={`${fmtDistance(d)}${g.approx ? " (근사)" : ""}`} />
            ))}
          </ul>
        </>
      )}

      <SeoulOverview />
    </main>
  );
}
