// Google Places API (New) 로 갤러리 좌표·영업상태 확인 + 신규 갤러리 후보 찾기
//
//   node --env-file-if-exists=.env.local scripts/geocode.mjs            # 목록 검증(좌표/폐업 여부)
//   node --env-file-if-exists=.env.local scripts/geocode.mjs --refresh  # 캐시 무시하고 전부 다시
//   node --env-file-if-exists=.env.local scripts/geocode.mjs --discover # 신규 후보 CSV
//   node --env-file-if-exists=.env.local scripts/geocode.mjs --hours    # 영업시간
//        --query "한화 퐁피두" --query "신세계 더 헤리티지"   # 이름 지정 검색 추가 (--only-query 면 이것만)
//
// 필요: GOOGLE_MAPS_SERVER_KEY (Places API (New) 사용 설정된 서버용 키)
// 결과: src/data/places-cache.json → .venv/bin/python -I scripts/import_xlsx.py 를 다시 돌리면 반영됩니다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const KEY = process.env.GOOGLE_MAPS_SERVER_KEY;
if (!KEY) {
  console.error("GOOGLE_MAPS_SERVER_KEY 가 없습니다. .env.local 에 넣어주세요.");
  process.exit(1);
}
const args = new Set(process.argv.slice(2));
const cachePath = path.join(root, "src/data/places-cache.json");
const cache = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, "utf8")) : {};
const galleries = JSON.parse(readFileSync(path.join(root, "src/data/galleries.json"), "utf8"));
// 다른 곳을 잡았던 곳은 places-overrides.json 의 requery 검색어로 다시 찾음
const OV = existsSync(path.join(root, "src/data/places-overrides.json")) ? JSON.parse(readFileSync(path.join(root, "src/data/places-overrides.json"), "utf8")) : {};
const REQUERY = Object.fromEntries(Object.entries(OV.requery ?? {}).filter(([k]) => !k.startsWith("_")));
const centers = JSON.parse(readFileSync(path.join(root, "src/data/area-centers.json"), "utf8"));

const FIELDS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.location",
  "places.businessStatus", "places.googleMapsUri", "places.websiteUri", "places.photos", "places.types",
].join(",");

// 신규 후보 검색용: 사진·웹사이트를 빼서 더 싼 등급으로 조회
const DISCOVER_FIELDS = [
  "places.id", "places.displayName", "places.formattedAddress", "places.location",
  "places.businessStatus", "places.googleMapsUri", "places.types", "places.primaryTypeDisplayName", "nextPageToken",
].join(",");

async function searchText(body, fields = FIELDS, full = false) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": fields },
        body: JSON.stringify({ languageCode: "ko", regionCode: "KR", ...body }),
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      const json = await res.json();
      return full ? json : (json.places ?? []);
    } catch (e) {
      // 네트워크 오류만 재시도 (HTTP 오류는 바로 던짐)
      if (/^\d{3} /.test(e.message) || attempt >= 3) throw e;
      await sleep(1000 * attempt);
    }
  }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SEOUL_BIAS = { circle: { center: { latitude: 37.55, longitude: 126.99 }, radius: 25000 } };

async function verify() {
  let n = 0, failed = 0;
  for (const g of galleries) {
    if (cache[g.name] && !args.has("--refresh")) continue;
    try {
      const [p] = await searchText({ textQuery: REQUERY[g.name] ?? `${g.name} ${g.address}`, locationBias: SEOUL_BIAS, pageSize: 1 });
      cache[g.name] = p
        ? {
            placeId: p.id,
            googleName: p.displayName?.text,
            googleAddress: p.formattedAddress,
            lat: p.location?.latitude,
            lng: p.location?.longitude,
            status: p.businessStatus ?? "UNKNOWN", // OPERATIONAL | CLOSED_TEMPORARILY | CLOSED_PERMANENTLY
            googleMapsUri: p.googleMapsUri,
            website: p.websiteUri,
            photo: p.photos?.[0]?.name, // /api/photo 가 서버 키로 프록시
          }
        : { status: "NOT_FOUND" };
      console.log(`${++n}. ${g.name} → ${cache[g.name].status} ${cache[g.name].googleName ?? ""}`);
    } catch (e) {
      if (/^40[13] /.test(e.message)) {
        console.error(`\n권한 오류로 중단합니다: ${e.message.slice(0, 300)}`);
        console.error("→ 키의 '애플리케이션 제한'이 '웹사이트'면 서버 호출이 막힙니다. '없음'으로 바꾸거나 서버용 키를 따로 만드세요.");
        console.error("→ 프로젝트에서 Places API (New) 가 '사용 설정'되어 있고 결제 계정이 연결됐는지도 확인하세요.");
        process.exit(1);
      }
      console.error(g.name, e.message);
      failed++;
      continue;
    }
    writeFileSync(cachePath, JSON.stringify(cache, null, 1));
    await sleep(120);
  }
  if (failed) console.log(`\n오류로 건너뛴 곳 ${failed}곳 (다시 실행하면 이어서 조회합니다)`);
  const bad = Object.entries(cache).filter(([, v]) => v.status !== "OPERATIONAL");
  console.log(`\n확인 필요 ${bad.length}곳:`);
  for (const [k, v] of bad) console.log(`  - ${k}: ${v.status}`);
}

// 아트 디스트릭트 밖이지만 미술 공간이 있는 곳 (검색 지점만, 앱의 지역은 아님)
const EXTRA_SPOTS = {
  "여의도": [37.5250, 126.9260],
  "명동·회현": [37.5620, 126.9810],
  "연희·연남": [37.5640, 126.9270],
  "용산역": [37.5290, 126.9660],
  "문래": [37.5160, 126.8960],
  "마곡": [37.5620, 126.8300],
  "성수(넓게)": [37.5420, 127.0560],
};
const AREA_NAMES = {
  samcheong: "삼청·북촌", seochon: "서촌·광화문", insadong: "인사동·을지로", pyeongchang: "평창·부암",
  seongbuk: "성북동", hannam: "한남·용산", seongsu: "성수", cheongdam: "청담·신사", gangnam: "강남·서초",
  songpa: "송파·잠실", etc: "서울 곳곳",
};
const ART_TYPES = new Set(["art_gallery", "museum", "cultural_center", "art_studio", "performing_arts_theater"]);
const norm = (s) => (s ?? "").replace(/[\s()\-·.,&]/g, "").toLowerCase();
function km(a, b) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
function nearestArea(lat, lng) {
  let best = ["etc", Infinity];
  for (const [id, c] of Object.entries(centers)) {
    if (id === "etc") continue;
    const d = km([lat, lng], c);
    if (d < best[1]) best = [id, d];
  }
  return best[1] <= 2.5 ? best[0] : "etc";
}

async function discover() {
  const ignored = new Set(
    Object.keys((existsSync(path.join(root, "src/data/places-overrides.json"))
      ? JSON.parse(readFileSync(path.join(root, "src/data/places-overrides.json"), "utf8")).ignore : {}) ?? {}),
  );
  const knownIds = new Set(
    Object.entries(cache).filter(([n, v]) => !ignored.has(n) && v.placeId).map(([, v]) => v.placeId),
  );
  const knownNames = galleries.map((g) => norm(g.name)).filter((n) => n.length >= 2);
  const isKnownName = (name) => {
    const n = norm(name);
    return knownNames.some((k) => n === k || (k.length >= 3 && (n.includes(k) || k.includes(n))));
  };

  const found = new Map(); // placeId → row
  let calls = 0;
  const take = (p, via) => {
    if (!p.location || found.has(p.id) || knownIds.has(p.id)) return;
    if (p.businessStatus && p.businessStatus !== "OPERATIONAL") return;
    if (!(p.formattedAddress ?? "").includes("서울")) return;
    const types = p.types ?? [];
    if (!types.some((t) => ART_TYPES.has(t))) return;
    const area = nearestArea(p.location.latitude, p.location.longitude);
    found.set(p.id, {
      area: AREA_NAMES[area],
      name: p.displayName?.text,
      address: p.formattedAddress?.replace(/^대한민국\s*/, ""),
      type: p.primaryTypeDisplayName?.text ?? types[0],
      maybeDuplicate: isKnownName(p.displayName?.text) ? "이름 비슷한 곳이 목록에 있음" : "",
      via,
      googleMapsUri: p.googleMapsUri,
      placeId: p.id,
    });
  };

  // 1) 이름을 지정한 검색: --query "한화 퐁피두" --query "신세계 더 헤리티지"
  const argv = process.argv.slice(2);
  const named = argv.flatMap((a, i) => (a === "--query" ? [argv[i + 1]] : [])).filter(Boolean);
  for (const q of named) {
    const places = await searchText({ textQuery: q, locationBias: SEOUL_BIAS, pageSize: 5 }, DISCOVER_FIELDS);
    calls++;
    console.log(`"${q}" →`, places.map((p) => `${p.displayName?.text} (${(p.types ?? []).slice(0, 2).join("/")})`).join(", ") || "없음");
    // 지정 검색은 유형 필터 없이 첫 결과를 후보로
    if (places[0]) {
      const p = places[0];
      const before = found.size;
      take({ ...p, types: [...(p.types ?? []), "art_gallery"] }, `지정: ${q}`);
      if (found.size === before) console.log(`  → 이미 목록에 있거나 서울 밖/영업 중 아님`);
    }
  }

  // 2) 지점별 주변 검색
  if (!args.has("--only-query")) {
    const spots = [
      ...Object.entries(centers).filter(([a]) => a !== "etc").map(([a, c]) => [AREA_NAMES[a], c]),
      ...Object.entries(EXTRA_SPOTS),
    ];
    const queries = [
      { textQuery: "갤러리", includedType: "art_gallery" },
      { textQuery: "미술관", includedType: "museum" },
      { textQuery: "현대미술 전시 공간" },
    ];
    for (const [label, [lat, lng]] of spots) {
      for (const q of queries) {
        let pageToken;
        for (let page = 0; page < 2; page++) {
          const res = await searchText(
            { ...q, pageSize: 20, pageToken, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 1500 } } },
            DISCOVER_FIELDS, true,
          ).catch((e) => (console.error(label, q.textQuery, e.message.slice(0, 120)), {}));
          calls++;
          (res.places ?? []).forEach((p) => take(p, `${label} · ${q.textQuery}`));
          pageToken = res.nextPageToken;
          if (!pageToken) break;
          await sleep(300);
        }
      }
      process.stdout.write(`${label} 완료 (누적 후보 ${found.size}, 호출 ${calls})\n`);
    }
  }

  mkdirSync(path.join(root, "scripts/out"), { recursive: true });
  const header = ["지역(제안)", "이름", "주소", "유형", "중복 의심", "찾은 경로", "Google 지도", "placeId"];
  const rows = [...found.values()].sort((a, b) => a.area.localeCompare(b.area, "ko") || a.name.localeCompare(b.name, "ko"));
  const csv = [header, ...rows.map((r) => [r.area, r.name, r.address, r.type, r.maybeDuplicate, r.via, r.googleMapsUri, r.placeId])]
    .map((r) => r.map((c) => `"${String(c ?? "").replaceAll('"', '""')}"`).join(","))
    .join("\n");
  writeFileSync(path.join(root, "scripts/out/new-candidates.csv"), "\uFEFF" + csv);
  console.log(`\n신규 후보 ${rows.length}곳 (API 호출 ${calls}회) → scripts/out/new-candidates.csv`);
}

// 영업시간: Place Details (regularOpeningHours) → cache[name].hours
async function hours() {
  let n = 0, failed = 0;
  for (const [name, v] of Object.entries(cache)) {
    if (!v.placeId || (v.hours !== undefined && !args.has("--refresh"))) continue;
    try {
      const res = await fetch(`https://places.googleapis.com/v1/places/${v.placeId}?languageCode=ko`, {
        headers: { "X-Goog-Api-Key": KEY, "X-Goog-FieldMask": "regularOpeningHours" },
      });
      if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
      const j = await res.json();
      v.hours = j.regularOpeningHours
        ? { text: j.regularOpeningHours.weekdayDescriptions ?? [], periods: j.regularOpeningHours.periods ?? [] }
        : null;
      console.log(`${++n}. ${name} → ${v.hours ? v.hours.text.length + "일" : "정보 없음"}`);
      writeFileSync(cachePath, JSON.stringify(cache, null, 1));
    } catch (e) {
      if (/^40[13] /.test(e.message)) { console.error(e.message.slice(0, 300)); process.exit(1); }
      console.error(name, e.message.slice(0, 120));
      failed++;
    }
    await sleep(100);
  }
  console.log(`완료. 실패 ${failed}곳 (다시 실행하면 이어서)`);
}

await (args.has("--discover") ? discover() : args.has("--hours") ? hours() : verify());
