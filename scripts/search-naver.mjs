// 네이버 검색 결과(블로그·뉴스·웹문서)의 제목·요약을 모아 2026 전시 이력의 빈칸을 채웁니다.
// 공식 홈페이지가 없거나(인스타그램만) 지난 전시 목록이 없는 곳용.
//
//   node scripts/search-naver.mjs [--only 이름,이름 | --only @파일] [--refresh]
//   → scripts/out/search/<galleryId>.json  (build_history.py 가 함께 읽음)
//
// 헤드리스 Chrome(DevTools 9333)을 씁니다. 검색 사이 2~3초 쉬어 과한 요청을 피합니다.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "scripts/out/search");
mkdirSync(outDir, { recursive: true });
const argv = process.argv.slice(2);
const onlyArg = argv.includes("--only") ? argv[argv.indexOf("--only") + 1] : null;
const only = onlyArg ? (onlyArg.startsWith("@") ? readFileSync(onlyArg.slice(1), "utf8").split("\n").filter(Boolean) : onlyArg.split(",")) : null;
const refresh = argv.includes("--refresh");
const PORT = process.env.CDP_PORT ?? "9333";

const galleries = JSON.parse(readFileSync(path.join(root, "src/data/galleries.json"), "utf8")).filter((g) => g.status !== "CLOSED_PERMANENTLY");

const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
let seq = 0;
const pending = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) {
    pending.get(d.id)(d);
    pending.delete(d.id);
  }
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Page.enable");

// 결과 묶음: 링크가 있는 결과 하나 = 제목 + 요약 + 날짜
const EXTRACT = `(() => {
  const out = [];
  const seen = new Set();
  const root = document.querySelector('#main_pack') || document.body;
  for (const a of root.querySelectorAll('a[href]')) {
    const t = (a.innerText || '').trim();
    if (t.length < 8 || t.length > 140) continue;
    // 결과 하나를 감싸는 가장 가까운 상자
    let box = a;
    for (let i = 0; i < 6 && box.parentElement; i++) {
      box = box.parentElement;
      if ((box.innerText || '').length > 120) break;
    }
    const text = (box.innerText || '').trim().slice(0, 600);
    if (seen.has(text)) continue;
    seen.add(text);
    out.push({ title: t, text, href: a.href });
  }
  return out.slice(0, 60);
})()`;

async function search(q, where) {
  const url = `https://search.naver.com/search.naver?where=${where}&query=${encodeURIComponent(q)}`;
  await send("Page.navigate", { url });
  await sleep(2500);
  const r = await send("Runtime.evaluate", { expression: EXTRACT, returnByValue: true });
  return r.result?.result?.value ?? [];
}

let n = 0;
for (const g of galleries) {
  if (only && !only.includes(g.name)) continue;
  const file = path.join(outDir, `${g.id}.json`);
  if (existsSync(file) && !refresh) continue;
  n++;
  const results = [];
  for (const [q, where] of [
    [`${g.name} 전시 2026`, "nexearch"],
    [`${g.name} 2026 전시`, "blog"],
    [`${g.name} 개인전 2026`, "news"],
  ]) {
    try {
      for (const x of await search(q, where)) results.push({ ...x, q, where });
    } catch (e) {
      results.push({ error: String(e), q, where });
    }
    await sleep(1500 + Math.random() * 1500);
  }
  writeFileSync(file, JSON.stringify({ id: g.id, name: g.name, results, searchedAt: new Date().toISOString() }, null, 1));
  console.log(`${n}. ${g.name} — 결과 ${results.length}`);
}
await send("Target.closeTarget", { targetId: target.id }).catch(() => {});
ws.close();
console.log("끝");
