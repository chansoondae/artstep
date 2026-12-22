"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { APIProvider, Map, useMap } from "@vis.gl/react-google-maps";
import { ExternalLink, Footprints, X } from "lucide-react";
import type { Gallery } from "@/lib/galleries";
import { mapsSearchUrl } from "@/lib/galleries";
import { useVisits } from "@/lib/visits";
import { closingIn, closingLabel } from "@/lib/exhibitions";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { step } from "@/lib/step";
import { HtmlMarker } from "./map/HtmlMarker";
import { ThemedStyle } from "./map/ThemedStyle";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

type Props = {
  galleries: Gallery[];
  center?: [number, number];
  zoom?: number;
  selectedId?: string;
  user?: { lat: number; lng: number } | null;
  className?: string;
  fit?: boolean;
};

export function GalleryMap({ galleries, center, zoom = 13, selectedId, user, className = "h-80", fit = true }: Props) {
  const [active, setActive] = useState<Gallery | null>(
    selectedId ? (galleries.find((g) => g.id === selectedId) ?? null) : null,
  );
  const visits = useVisits();
  const today = useSeoulToday();
  const [hoverId, setHoverId] = useState<string | null>(null);

  if (!KEY) return <NoKey className={className} />;

  const c = center ?? (galleries[0] ? [galleries[0].lat, galleries[0].lng] : [37.5665, 126.978]);

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-paper ${className}`}>
      <APIProvider apiKey={KEY} language="ko" region="KR">
        <Map
          defaultCenter={{ lat: c[0], lng: c[1] }}
          defaultZoom={zoom}
          gestureHandling="greedy"
          disableDefaultUI
          clickableIcons={false}
          className="h-full w-full"
        >
          <ThemedStyle />
          {fit && galleries.length > 1 && <FitBounds galleries={galleries} user={user} />}
          {galleries.map((g) => {
            const on = active?.id === g.id || selectedId === g.id;
            const left = closingIn(g.id, today);
            return (
              <HtmlMarker
                key={g.id}
                position={{ lat: g.lat, lng: g.lng }}
                onClick={() => setActive(g)}
                onMouseEnter={() => setHoverId(g.id)}
                onMouseLeave={() => setHoverId((h) => (h === g.id ? null : h))}
                zIndex={hoverId === g.id ? 30 : on ? 10 : left !== null ? 4 : visits[g.id] ? 3 : 1}
              >
                {/* ● 다녀온 곳 · ○ 아직 · 주황 테두리 = 전시 마감 임박 */}
                <span className="gm-pin" data-active={on} data-visited={Boolean(visits[g.id])} data-closing={left !== null}>
                  <span className={`gm-dot block rounded-full shadow-md ${on ? "size-5" : "size-4"}`} />
                  <span className="gm-tip rounded-lg bg-player px-2.5 py-1 text-xs font-semibold text-white shadow-card">
                    {g.name}
                    {visits[g.id] && <span className="ml-1 opacity-70">· 다녀옴</span>}
                    {left !== null && <span className="ml-1 text-[#ffb59f]">· {closingLabel(left)}</span>}
                  </span>
                </span>
              </HtmlMarker>
            );
          })}
          {user && (
            <HtmlMarker position={user} zIndex={20}>
              <span className="block size-4 rounded-full border-[3px] border-surface bg-ink shadow-[0_0_0_6px_rgb(0_0_0/0.12)]" />
            </HtmlMarker>
          )}
        </Map>
      </APIProvider>

      {/* 범례 */}
      <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-2.5 rounded-full bg-surface/90 px-3 py-1.5 text-[11px] font-semibold text-ink-2 shadow-sm backdrop-blur">
        <span className="flex items-center gap-1"><span className="gm-dot block size-2.5 rounded-full" data-v="1" /> 다녀옴</span>
        <span className="flex items-center gap-1"><span className="gm-dot block size-2.5 rounded-full" data-v="0" /> 아직</span>
        <span className="flex items-center gap-1"><span className="block size-2.5 rounded-full border-2 border-[var(--urgent)]" /> 마감 임박</span>
      </div>

      {active && (
        <div className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-xl bg-surface p-3 shadow-card">
          <Link href={`/gallery/${active.id}`} className="min-w-0 flex-1">
            <p className="truncate font-bold">{active.name}</p>
            <p className="truncate text-xs text-ink-3">{active.address}</p>
          </Link>
          {/* 방문 인증 */}
          <button
            onClick={() => step(active.id)}
            aria-pressed={Boolean(visits[active.id])}
            aria-label={visits[active.id] ? `${active.name} 방문 표시 지우기` : `${active.name} 다녀왔어요`}
            className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition-transform active:scale-90 ${
              visits[active.id] ? "bg-accent-soft text-accent ring-1 ring-accent" : "bg-accent text-on-accent"
            }`}
          >
            <Footprints size={16} /> {visits[active.id] ? "다녀옴" : "가 봤어요"}
          </button>
          <a href={mapsSearchUrl(active)} target="_blank" rel="noreferrer" aria-label="Google 지도에서 열기" className="p-1 text-ink-3">
            <ExternalLink size={18} />
          </a>
          <button onClick={() => setActive(null)} aria-label="닫기" className="p-1 text-ink-3">
            <X size={18} />
          </button>
        </div>
      )}
      {galleries.some((g) => g.approx) && (
        <span className="absolute left-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[10px] text-ink-3">
          일부 위치는 근사치입니다
        </span>
      )}
    </div>
  );
}

function FitBounds({ galleries, user }: { galleries: Gallery[]; user?: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || typeof google === "undefined") return;
    const b = new google.maps.LatLngBounds();
    galleries.forEach((g) => b.extend({ lat: g.lat, lng: g.lng }));
    if (user) b.extend(user);
    map.fitBounds(b, 40);
  }, [map, galleries, user]);
  return null;
}

function NoKey({ className }: { className: string }) {
  return (
    <div className={`grid place-items-center rounded-2xl border border-dashed border-line bg-accent-soft p-6 text-center ${className}`}>
      <div>
        <p className="font-bold text-accent">Google 지도 키가 필요해요</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-2">
          <code>.env.local</code> 에 <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> 를 넣고 다시 실행하세요.
        </p>
      </div>
    </div>
  );
}
