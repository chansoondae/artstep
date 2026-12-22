import raw from "@/data/galleries.json";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { STORIES } from "@/data/stories";

export type Gallery = {
  id: string;
  name: string;
  area: AreaId;
  neighborhood: string;
  gu: string | null;
  address: string;
  naverLink: string;
  lat: number;
  lng: number;
  /** true 면 구/지역 중심 근사 좌표 (scripts/geocode.mjs 로 보정 전) */
  approx: boolean;
  placeId: string | null;
  status: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY" | "NOT_FOUND" | "UNKNOWN" | "UNVERIFIED";
  googleMapsUri: string | null;
  website: string | null;
  photo: string | null;
  /** Google regularOpeningHours (day: 0=일요일) */
  hours?: {
    text: string[];
    periods: { open: Pt; close?: Pt }[];
  } | null;
};
type Pt = { day: number; hour: number; minute: number };

// 영구 폐업으로 확인된 곳은 앱에서 숨깁니다.
export const GALLERIES = (raw as Gallery[]).filter((g) => g.status !== "CLOSED_PERMANENTLY");
export const GALLERY_BY_ID = Object.fromEntries(GALLERIES.map((g) => [g.id, g]));

export const galleriesIn = (area: AreaId) => GALLERIES.filter((g) => g.area === area);

export function storyOf(g: Gallery): string {
  const area = AREA_BY_ID[g.area];
  const story = STORIES[g.name];
  if (story) return `${g.name}. ${story}`;
  return `${g.name}. ${area.name} 지역, ${g.neighborhood}에 있는 전시 공간입니다. 주소는 ${g.address.replace(/^서울\s*/, "서울특별시 ")}입니다. 방문 전 운영 시간과 현재 전시를 확인해 주세요.`;
}

export const hasStory = (g: Gallery) => Boolean(STORIES[g.name]);

export const STATS = {
  galleries: GALLERIES.length,
  stories: GALLERIES.length,
};

export function mapsSearchUrl(g: Gallery) {
  if (g.googleMapsUri) return g.googleMapsUri;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${g.name} ${g.address}`)}`;
}
export function directionsUrl(g: Gallery) {
  const dest = g.approx ? encodeURIComponent(`${g.name} ${g.address}`) : `${g.lat},${g.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}${g.placeId ? `&destination_place_id=${g.placeId}` : ""}`;
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmtDistance = (km: number) => (km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)}m` : `${km.toFixed(1)}km`);
