"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { APIProvider, Map, useMap } from "@vis.gl/react-google-maps";
import type { CourseStop } from "@/lib/course";
import { HtmlMarker } from "./HtmlMarker";
import { ThemedStyle } from "./ThemedStyle";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
type Pos = { lat: number; lng: number };

/**
 * 코스를 앱 안의 구글 지도에 그림: 출발점 → 번호 핀을 점선으로 연결.
 * 구글이 한국의 도보 경로를 주지 않아(2026-12 확인, 결과 0건) 길을 따라가지 않고 방문 순서만 보여 줍니다.
 */
export function CourseMap({ origin, stops, showOrigin, className = "h-72" }: { origin: Pos; /** 실제 내 위치일 때만 출발점을 그림 (동네 중심은 가상의 점) */ showOrigin: boolean; stops: CourseStop[]; className?: string }) {
  const router = useRouter();
  const { lat, lng } = origin;
  const path = useMemo<Pos[]>(() => [...(showOrigin ? [{ lat, lng }] : []), ...stops.map((s) => ({ lat: s.g.lat, lng: s.g.lng }))], [lat, lng, showOrigin, stops]);
  if (!KEY) return null;
  return (
    <div className={`overflow-hidden rounded-2xl bg-paper ${className}`} role="group" aria-label="코스 지도">
      <APIProvider apiKey={KEY} language="ko" region="KR">
        {/* cooperative: 화면을 넘기다 지도에 손가락이 걸리지 않게 두 손가락으로 움직임 */}
        <Map defaultCenter={path[0]} defaultZoom={15} gestureHandling="cooperative" disableDefaultUI clickableIcons={false} isFractionalZoomEnabled className="h-full w-full">
          <ThemedStyle />
          <CoursePath path={path} />
          {showOrigin && (
            <HtmlMarker position={path[0]} zIndex={1}>
              <span title="내 위치" className="block size-4 rounded-full border-[3px] border-surface bg-ink shadow-[0_0_0_6px_rgb(0_0_0/0.12)]" />
            </HtmlMarker>
          )}
          {stops.map((s, i) => (
            <HtmlMarker key={s.g.id} position={{ lat: s.g.lat, lng: s.g.lng }} zIndex={20 - i} onClick={() => router.push(`/gallery/${s.g.id}`)}>
              <span title={s.g.name} className="grid size-8 place-items-center rounded-full border-2 border-surface bg-accent text-sm font-bold text-on-accent shadow-md">{i + 1}</span>
            </HtmlMarker>
          ))}
        </Map>
      </APIProvider>
    </div>
  );
}

function CoursePath({ path }: { path: Pos[] }) {
  const map = useMap();
  useEffect(() => {
    if (!map || typeof google === "undefined") return;
    const line = new google.maps.Polyline({ map, path, strokeOpacity: 0.9, strokeWeight: 9, zIndex: 1, clickable: false });
    const dash = new google.maps.Polyline({ map, path, strokeOpacity: 0, zIndex: 2, clickable: false });
    const paint = () => {
      const css = getComputedStyle(document.documentElement);
      const color = css.getPropertyValue("--accent").trim();
      line.setOptions({ strokeColor: css.getPropertyValue("--surface").trim() }); // 도로와 구분되게 밝은 바탕선
      dash.setOptions({
        icons: [{ icon: { path: "M 0,-3.5 0,3.5", scale: 1, strokeColor: color, strokeOpacity: 1, strokeWeight: 4 }, offset: "0", repeat: "12px" }],
      });
    };
    paint();
    const mo = new MutationObserver(paint); // 테마가 바뀌면 선 색도
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-mode"] });
    const b = new google.maps.LatLngBounds();
    path.forEach((p) => b.extend(p));
    map.fitBounds(b, { top: 28, bottom: 40, left: 32, right: 32 });
    return () => {
      mo.disconnect();
      line.setMap(null);
      dash.setMap(null);
    };
  }, [map, path]);
  return null;
}
