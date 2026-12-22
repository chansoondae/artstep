// scripts/build-map.mjs 와 같은 투영 (seoul-map.json 좌표계)
const P = { minLng: 126.76, maxLat: 37.705, scale: 2400, k: Math.cos((37.55 * Math.PI) / 180) };

export function project(lat: number, lng: number): [number, number] {
  return [(lng - P.minLng) * P.k * P.scale, (P.maxLat - lat) * P.scale];
}
