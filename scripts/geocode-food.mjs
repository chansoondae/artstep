// Google Places API (New) 로 맛집·카페(src/data/food.json) 좌표 찾기 → src/data/food-places.json
//
//   node --env-file-if-exists=.env.local scripts/geocode-food.mjs            # 아직 없는 곳만
//   node --env-file-if-exists=.env.local scripts/geocode-food.mjs --refresh  # 전부 다시 (직접 고친 "by": "hand" 는 유지)
//
// 구가 다르거나 동네에서 너무 먼 결과는 다른 가게로 보고 check 를 적어 둠 → 지도에 나오지 않음.
// 맞는 곳이면 food-places.json 에서 check 를 지우고 "by": "hand" 를 적으면 됩니다.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (f) => JSON.parse(readFileSync(path.join(root, "src/data", f), "utf8"));
const OUT = path.join(root, "src/data/food-places.json");
const KEY = process.env.GOOGLE_MAPS_SERVER_KEY;
if (!KEY) {
  console.error("GOOGLE_MAPS_SERVER_KEY 가 없습니다. .env.local 에 넣어주세요.");
  process.exit(1);
}
const posts = read("food.json");
const places = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : {};
const refresh = process.argv.includes("--refresh");
const centers = { ...read("area-centers.json"), yeouido: [37.5235, 126.928], magok: [37.5635, 126.831] };
const FIELDS = ["id", "displayName", "formattedAddress", "location", "businessStatus"].map((f) => `places.${f}`).join(",");

function km(a, b) {
  const r = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * r) / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(((b[1] - a[1]) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

async function search(p) {
  const [lat, lng] = centers[p.zone];
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": FIELDS },
    body: JSON.stringify({
      languageCode: "ko", regionCode: "KR", pageSize: 1,
      textQuery: `${p.name} 서울 ${p.address}`,
      locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: p.zone === "etc" ? 15000 : 4000 } },
    }),
  });
  if (!res.ok) throw Object.assign(new Error(`${res.status} ${(await res.text()).slice(0, 300)}`), { status: res.status });
  return (await res.json()).places?.[0];
}

const todo = posts.filter((p) => !places[p.id] || (refresh && places[p.id].by !== "hand"));
let failed = 0;
async function worker() {
  for (let p; (p = todo.shift()); ) {
    try {
      const r = await search(p);
      if (!r?.location) {
        places[p.id] = { name: p.name, check: "못 찾음" };
        continue;
      }
      const at = [r.location.latitude, r.location.longitude];
      const gu = p.address.match(/^(\S+구)\s/)?.[1];
      const found = r.formattedAddress ?? "";
      const why =
        gu && !found.includes(gu) ? `구가 다름: ${found}`
        : p.zone !== "etc" && km(at, centers[p.zone]) > 5 ? `동네에서 ${km(at, centers[p.zone]).toFixed(1)}km 떨어짐`
        : r.businessStatus === "CLOSED_PERMANENTLY" ? "폐업으로 나옴" : null;
      places[p.id] = { name: p.name, lat: at[0], lng: at[1], placeId: r.id, google: r.displayName?.text, ...(why && { check: why }) };
    } catch (e) {
      if (e.status === 401 || e.status === 403) {
        console.error(`권한 오류로 중단합니다: ${e.message}`);
        process.exit(1);
      }
      console.error(p.name, e.message);
      failed++;
    }
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

const kept = Object.fromEntries(posts.filter((p) => places[p.id]).map((p) => [p.id, places[p.id]]));
writeFileSync(OUT, "{\n" + Object.entries(kept).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
const check = Object.values(kept).filter((v) => v.check);
console.log(`좌표 ${Object.keys(kept).length - check.length}곳, 확인 필요 ${check.length}곳${failed ? `, 오류 ${failed}곳 (다시 실행하면 이어서 찾음)` : ""}`);
for (const v of check) console.log(`  - ${v.name}: ${v.check} ${v.google ?? ""}`);
