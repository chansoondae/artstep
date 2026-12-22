// 서울 25개 구 GeoJSON → 일러스트 지도용 SVG path + 구 중심 좌표
// 출처: southkorea/seoul-maps (KOSTAT 2013, simplified)
// 사용법: node scripts/build-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const geo = JSON.parse(
  readFileSync(path.join(root, "scripts/raw/seoul_municipalities_geo_simple.json"), "utf8"),
);

// src/lib/projection.ts 와 같은 값이어야 합니다.
const P = { minLng: 126.76, maxLat: 37.705, scale: 2400, k: Math.cos((37.55 * Math.PI) / 180) };
const proj = ([lng, lat]) => [
  +((lng - P.minLng) * P.k * P.scale).toFixed(1),
  +((P.maxLat - lat) * P.scale).toFixed(1),
];

const gus = geo.features.map((f) => {
  const ring = f.geometry.coordinates[0];
  const pts = ring.map(proj);
  const d = "M" + pts.map((p) => p.join(",")).join("L") + "Z";
  // 면적 가중 중심
  let a = 0, cx = 0, cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[i + 1];
    const c = x0 * y1 - x1 * y0;
    a += c; cx += (x0 + x1) * c; cy += (y0 + y1) * c;
  }
  a /= 2;
  const lng = cx / (6 * a), lat = cy / (6 * a);
  return { name: f.properties.name, nameEn: f.properties.name_eng, d, lat: +lat.toFixed(5), lng: +lng.toFixed(5) };
});

// 한강 (대략적인 중심선, 일러스트용)
const river = [
  [126.765, 37.598], [126.81, 37.588], [126.85, 37.574], [126.875, 37.56], [126.9, 37.546],
  [126.93, 37.536], [126.955, 37.523], [126.975, 37.514], [126.995, 37.512], [127.012, 37.522],
  [127.03, 37.532], [127.05, 37.533], [127.07, 37.527], [127.09, 37.522], [127.105, 37.53],
  [127.12, 37.545], [127.14, 37.557], [127.18, 37.575],
].map(proj);
const riverD = "M" + river.map((p) => p.join(",")).join("L");

const all = gus.flatMap((g) => g.d.slice(1, -1).split("L").map((s) => s.split(",").map(Number)));
const w = Math.ceil(Math.max(...all.map((p) => p[0]))) + 10;
const h = Math.ceil(Math.max(...all.map((p) => p[1]))) + 10;

writeFileSync(
  path.join(root, "src/data/seoul-map.json"),
  JSON.stringify({ width: w, height: h, gus: gus.map(({ name, nameEn, d }) => ({ name, nameEn, d })), river: riverD }),
);
writeFileSync(
  path.join(root, "src/data/seoul-gu-centroids.json"),
  JSON.stringify(Object.fromEntries(gus.map((g) => [g.name, [g.lat, g.lng]])), null, 1),
);
console.log(`seoul-map.json ${w}x${h}, ${gus.length} gus`);
