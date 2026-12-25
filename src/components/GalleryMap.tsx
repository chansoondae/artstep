"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { APIProvider, Map, useMap } from "@vis.gl/react-google-maps";
import { Bookmark, Coffee, ExternalLink, Footprints, Utensils, X } from "lucide-react";
import type { Gallery } from "@/lib/galleries";
import { mapsSearchUrl } from "@/lib/galleries";
import { useVisits } from "@/lib/visits";
import { closingIn, closingLabel } from "@/lib/exhibitions";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { step } from "@/lib/step";
import { foodMapUrl, type FoodSpot } from "@/lib/food";
import { toggleSavedFood, useSavedFood } from "@/lib/foodSaved";
import { HtmlMarker } from "./map/HtmlMarker";
import { ThemedStyle } from "./map/ThemedStyle";

const KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

type Pos = { lat: number; lng: number };
type Props = {
  galleries: Gallery[];
  /** 맛집·카페 (지도 화면에서만) */
  foods?: FoodSpot[];
  /** 처음에 맞출 범위. 없으면 galleries */
  bounds?: Pos[];
  center?: [number, number];
  zoom?: number;
  selectedId?: string;
  user?: { lat: number; lng: number } | null;
  className?: string;
  fit?: boolean;
};

export function GalleryMap({ galleries, foods, bounds, center, zoom = 13, selectedId, user, className = "h-80", fit = true }: Props) {
  const [active, setActive] = useState<Gallery | null>(
    selectedId ? (galleries.find((g) => g.id === selectedId) ?? null) : null,
  );
  const [food, setFood] = useState<FoodSpot | null>(null);
  const visits = useVisits();
  const today = useSeoulToday();
  const [hoverId, setHoverId] = useState<string | null>(null);

  // 목록에서 빠지면(필터) 카드도 닫음
  const openFood = food && foods?.some((f) => f.id === food.id) ? food : null;
  const openGallery = active && !openFood && (!foods || galleries.some((g) => g.id === active.id)) ? active : null;
  const points = bounds ?? galleries;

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
          {fit && points.length > 1 && <FitBounds points={points} user={user} />}
          {galleries.map((g) => {
            const on = openGallery?.id === g.id || selectedId === g.id;
            const left = closingIn(g.id, today);
            return (
              <HtmlMarker
                key={g.id}
                position={{ lat: g.lat, lng: g.lng }}
                onClick={() => {
                  setActive(g);
                  setFood(null);
                }}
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
          {foods?.map((f) => (
            <HtmlMarker
              key={f.id}
              position={f}
              onClick={() => setFood(f)}
              onMouseEnter={() => setHoverId(f.id)}
              onMouseLeave={() => setHoverId((h) => (h === f.id ? null : h))}
              zIndex={hoverId === f.id ? 30 : openFood?.id === f.id ? 10 : 2}
            >
              <span className="gm-pin" data-active={openFood?.id === f.id}>
                <FoodMark kind={f.kind} on={openFood?.id === f.id} />
                <span className="gm-tip rounded-lg bg-player px-2.5 py-1 text-xs font-semibold text-white shadow-card">
                  {f.name} <span className="opacity-70">· {f.type}</span>
                </span>
              </span>
            </HtmlMarker>
          ))}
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

      {openFood && <FoodCard f={openFood} onClose={() => setFood(null)} />}
      {openGallery && (
        <div className="absolute inset-x-2 bottom-2 flex items-center gap-2 rounded-xl bg-surface p-3 shadow-card">
          <Link href={`/gallery/${openGallery.id}`} className="min-w-0 flex-1">
            <p className="truncate font-bold">{openGallery.name}</p>
            <p className="truncate text-xs text-ink-3">{openGallery.address}</p>
          </Link>
          {/* 방문 인증 */}
          <button
            onClick={() => step(openGallery.id)}
            aria-pressed={Boolean(visits[openGallery.id])}
            aria-label={visits[openGallery.id] ? `${openGallery.name} 방문 표시 지우기` : `${openGallery.name} 다녀왔어요`}
            className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-2 text-xs font-bold transition-transform active:scale-90 ${
              visits[openGallery.id] ? "bg-accent-soft text-accent ring-1 ring-accent" : "bg-accent text-on-accent"
            }`}
          >
            <Footprints size={16} /> {visits[openGallery.id] ? "다녀옴" : "가 봤어요"}
          </button>
          <a href={mapsSearchUrl(openGallery)} target="_blank" rel="noreferrer" aria-label="Google 지도에서 열기" className="p-1 text-ink-3">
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

/** 갤러리의 동그란 점과 구분되게 네모난 핀 */
export function FoodMark({ kind, on = false }: { kind: FoodSpot["kind"]; on?: boolean }) {
  const Icon = kind === "cafe" ? Coffee : Utensils;
  return (
    <span className={`grid place-items-center rounded-md border border-white text-white shadow-md ${kind === "cafe" ? "bg-[#6b4a2f]" : "bg-[#9a3b4f]"} ${on ? "size-7" : "size-5"}`}>
      <Icon size={on ? 16 : 12} strokeWidth={2.4} />
    </span>
  );
}

function FoodCard({ f, onClose }: { f: FoodSpot; onClose: () => void }) {
  const saved = Boolean(useSavedFood()[f.id]);
  return (
    <div className="absolute inset-x-2 bottom-2 flex items-center gap-1 rounded-xl bg-surface p-2.5 shadow-card">
      <Link href={`/food#${f.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- 이미 알맞은 크기로 줄여 둔 사진 */}
        <img key={f.id} src={f.photos[0][0]} alt="" className="size-16 shrink-0 rounded-lg bg-line object-cover" />
        <span className="min-w-0">
          <span className="block truncate font-bold">{f.name}</span>
          <span className="block truncate text-xs text-ink-3">{f.type} · {f.address}</span>
          <span className="mt-0.5 line-clamp-2 break-keep text-xs leading-snug text-ink-2">{f.pitch}</span>
        </span>
      </Link>
      <button onClick={() => toggleSavedFood(f.id)} aria-pressed={saved} aria-label={`${f.name} 저장`} className={`grid size-9 shrink-0 place-items-center ${saved ? "text-accent" : "text-ink-3"}`}>
        <Bookmark size={20} fill={saved ? "currentColor" : "none"} />
      </button>
      <a href={foodMapUrl(f)} target="_blank" rel="noreferrer" aria-label={`${f.name} 네이버 지도에서 열기`} className="grid size-9 shrink-0 place-items-center text-ink-3">
        <ExternalLink size={18} />
      </a>
      <button onClick={onClose} aria-label="닫기" className="grid size-9 shrink-0 place-items-center text-ink-3">
        <X size={18} />
      </button>
    </div>
  );
}

function FitBounds({ points, user }: { points: Pos[]; user?: Pos | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || typeof google === "undefined") return;
    const b = new google.maps.LatLngBounds();
    points.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    if (user) b.extend(user);
    map.fitBounds(b, 40);
  }, [map, points, user]);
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
