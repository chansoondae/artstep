// 링크 미리보기(OG) 이미지: 서울 지도 + 동네별 갤러리 코스
// 실제 데이터(구 경계, 갤러리 좌표)로 HTML 을 그려 헤드리스 Chrome 으로 1200×630 PNG 를 찍습니다.
//   (Chrome 이 9333 포트로 떠 있어야 함 — crawl-exhibitions.mjs 머리말 참고)
//   node scripts/build-og.mjs
// 결과: src/app/opengraph-image.png, twitter-image.png (+ .alt.txt), public/og/*.png (아래 OUT)
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read = (p) => JSON.parse(readFileSync(path.join(root, p), "utf8"));
const map = read("src/data/seoul-map.json");
const centers = read("src/data/area-centers.json");
const galleries = read("src/data/galleries.json").filter((g) => g.status !== "CLOSED_PERMANENTLY");
const P = { minLng: 126.76, maxLat: 37.705, scale: 2400, k: Math.cos((37.55 * Math.PI) / 180) };
const proj = ([lat, lng]) => [(lng - P.minLng) * P.k * P.scale, (P.maxLat - lat) * P.scale];

// 테마 색은 globals.css 의 밝은 화면 값을 그대로 읽음
const css = readFileSync(path.join(root, "src/app/globals.css"), "utf8");
function palette(theme) {
  const block = css.match(new RegExp(`\\[data-theme="${theme}"\\] \\{([^}]*)\\}`))[1];
  const v = (name) => block.match(new RegExp(`--${name}: (#[0-9a-f]+)`))[1];
  return { paper: v("paper"), surface: v("surface"), ink: v("ink"), ink2: v("ink-2"), ink3: v("ink-3"), line: v("map-stroke"), water: v("map-water"), accent: v("accent") };
}
// 기본은 마르케 블루. /?v=morandi → 모란디, /?v=marquet → 마르케 그레이
const OUT = [
  { theme: "marquet", files: ["src/app/opengraph-image.png", "src/app/twitter-image.png"] },
  { theme: "morandi", files: ["public/og/morandi.png"] },
  { theme: "marquet-grey", files: ["public/og/marquet.png"] },
];
const NAME = { samcheong: "삼청·북촌", seochon: "서촌", insadong: "인사동", pyeongchang: "평창·부암", seongbuk: "성북동", hannam: "한남", seongsu: "성수", cheongdam: "청담", gangnam: "강남" };
// 예시 진행도: 동네 핀에 "n/전체"와 진행 막대 (실제 사용자 기록 아님, 미리보기용 그림)
const DEMO = { samcheong: 0.55, seochon: 0.3, insadong: 0.2, pyeongchang: 0.4, seongbuk: 0.6, hannam: 0.35, seongsu: 0.15, cheongdam: 0.25, gangnam: 0.1 };
const count = (id) => galleries.filter((g) => g.area === id).length;

// 지도: 도심~강남 일대를 오른쪽 영역에 확대 (지도 좌표 x 230~700, y 150~560)
const S = 1.55, OX = 470 - 215 * S, OY = 8 - 150 * S;
const pt = (xy) => [OX + xy[0] * S, OY + xy[1] * S];
const gus = map.gus.map((g) => `<path d="${g.d}"/>`).join("");
const dots = galleries.map((g) => { const [x, y] = pt(proj([g.lat, g.lng])); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`; }).join("");
// 예시로 긁힌 갤러리: 동네별 앞쪽 일부를 꽉 찬 점으로
const been = new Set();
for (const [id, r] of Object.entries(DEMO)) { const l = galleries.filter((g) => g.area === id); l.slice(0, Math.round(l.length * r)).forEach((g) => been.add(g.id)); }
const beenDots = galleries.filter((g) => been.has(g.id)).map((g) => { const [x, y] = pt(proj([g.lat, g.lng])); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.6"/>`; }).join("");
// 네이버는 5:3 으로 잘라 양옆이 75px 씩 사라짐 → 글자와 동네 이름표는 이 여백 안쪽에만
const SAFE = 116;
const total = galleries.length;
const shows = readFileSync(path.join(root, "src/lib/seo.ts"), "utf8").match(/YEAR_SHOWS = (\d+)/)[1];
function draw(C) {
const pins = Object.keys(DEMO).map((s) => {
  const [x, y] = pt(proj(centers[s]));
  const n = count(s), k = Math.round(n * DEMO[s]);
  const t = `${NAME[s]} <tspan fill="${C.accent}" font-weight="700">${k}</tspan><tspan fill="${C.ink3}" font-weight="500">/${n}</tspan>`;
  const w = NAME[s].length * 15 + (String(k).length + String(n).length + 1) * 9 + 26;
  const dx = s === "seochon" || s === "pyeongchang" || s === "hannam" || s === "insadong" ? -w - 12 : 12;
  const dy = { seochon: -48, insadong: 14, samcheong: -8 }[s] ?? 0;
  return `<g transform="translate(${x + dx},${y - 19 + dy})"><rect width="${w}" height="38" rx="11" fill="${C.surface}" stroke="${C.line}" stroke-width="1.2"/><text x="12" y="20" font-size="15" font-weight="700" fill="${C.ink}">${t}</text><rect x="12" y="27" width="${w - 24}" height="4" rx="2" fill="${C.line}"/><rect x="12" y="27" width="${((w - 24) * k) / n}" height="4" rx="2" fill="${C.accent}"/></g>`;
}).join("");
const HEX = "M0-14 12.1-7v14L0 14-12.1 7v-14Z";
// 벌집 한 줄: 긁힌 칸과 빈 칸
const hive = [1, 1, 1, 0, 1, 0, 0, 1, 0, 0].map((on, i) => {
  const x = 14 + i * 26, y = 16 + (i % 2) * 0;
  return `<g transform="translate(${x},${y})"><path d="${HEX}" fill="${on ? C.accent : C.line}" ${on ? "" : `fill-opacity=".7"`}/></g>`;
}).join("");
return `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:${C.paper};font-family:"Pretendard Variable",Pretendard,sans-serif;color:${C.ink};overflow:hidden;position:relative;letter-spacing:-0.01em}
.l{position:absolute;left:${SAFE}px;top:62px;width:460px}.brand{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:700;color:${C.accent};letter-spacing:0.02em}
h1{margin-top:38px;font-size:60px;line-height:1.18;font-weight:700;letter-spacing:-0.035em}.sub{margin-top:20px;font-size:22px;line-height:1.5;color:${C.ink2}}
.hive{display:block;margin-top:40px}.lv{margin-top:18px;font-size:20px;font-weight:700;color:${C.ink}}.lv b{color:${C.ink3};font-weight:500;margin:0 4px}
.foot{position:absolute;left:${SAFE}px;bottom:44px;font-size:16px;color:${C.ink3};letter-spacing:0.04em}</style></head><body>
<svg width="1200" height="630" style="position:absolute;inset:0">
  <g fill="${C.surface}" stroke="${C.line}" stroke-width="1.2" transform="translate(${OX},${OY}) scale(${S})">${gus}</g>
  <path d="${map.river}" fill="none" stroke="${C.water}" stroke-width="${16 / S}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${OX},${OY}) scale(${S})"/>
  <g fill="${C.ink3}" fill-opacity="0.4">${dots}</g>
  <g fill="${C.accent}" stroke="${C.surface}" stroke-width="1.5">${beenDots}</g>
  <defs><linearGradient id="fade" x1="0" x2="1"><stop offset="0" stop-color="${C.paper}"/><stop offset="1" stop-color="${C.paper}" stop-opacity="0"/></linearGradient></defs>
  <rect x="0" y="0" width="510" height="630" fill="${C.paper}"/><rect x="510" y="0" width="140" height="630" fill="url(#fade)"/>
  ${pins}
</svg>
<div class="l">
  <div class="brand">ART FRIENDS</div>
  <h1>전시,<br>어디까지 가 봤니?</h1>
  <p class="sub">2026년 서울 갤러리 ${total}곳, 전시 ${shows}여 개<br>그중 몇 개나 보셨나요?</p>
  <svg class="hive" width="280" height="32" viewBox="0 0 280 32">${hive}</svg>
  <p class="lv">아트루키 <b>›</b> 아트버디 <b>›</b> 아트홀릭 <b>›</b> 아트신</p>
</div>
<div class="foot">본 전시 기록 · 동네 레벨 · 지금 열리는 전시</div>
</body></html>`;
}

const dir = mkdtempSync(path.join(tmpdir(), "og-"));
const file = path.join(dir, "og.html");

const t = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0;
const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) pend.get(d.id)(d.result); };
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
for (const { theme, files } of OUT) {
writeFileSync(file, draw(palette(theme)));
await send("Page.navigate", { url: "file://" + file });
await new Promise((r) => setTimeout(r, 1500));
await send("Runtime.evaluate", { expression: "document.fonts.ready.then(()=>1)", awaitPromise: true });
await new Promise((r) => setTimeout(r, 300));
const shot = await send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } });
for (const f of files) writeFileSync(path.join(root, f), Buffer.from(shot.data, "base64"));
console.log(theme, "→", files.join(", "));
}
const alt = `서울 갤러리 ${total}곳 지도 위에 동네별로 다녀온 갤러리 수가 표시된 그림과 "전시, 어디까지 가 봤니?" 문구가 있는 아트프렌즈 소개 이미지`;
writeFileSync(path.join(root, "src/app/opengraph-image.alt.txt"), alt);
writeFileSync(path.join(root, "src/app/twitter-image.alt.txt"), alt);
await fetch(`http://127.0.0.1:9333/json/close/${t.id}`);
ws.close();
