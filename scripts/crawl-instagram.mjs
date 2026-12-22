// 인스타그램만 있는 갤러리: 최근 게시물 캡션(로그인 없이 보이는 og:description)을 수집
//   node scripts/crawl-instagram.mjs [--posts 8]
// 결과: scripts/out/crawl-insta/<galleryId>.json (crawl-exhibitions.mjs 와 같은 형식)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "scripts/out/crawl-insta");
mkdirSync(outDir, { recursive: true });
const argv = process.argv.slice(2);
const POSTS = argv.includes("--posts") ? Number(argv[argv.indexOf("--posts") + 1]) : 8;
const galleries = JSON.parse(readFileSync(path.join(root, "src/data/galleries.json"), "utf8")).filter(
  (g) => g.status !== "CLOSED_PERMANENTLY" && /instagram\.com/.test(g.website ?? ""),
);

const t = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result?.result?.value;
await send("Page.enable");
async function open(url) {
  await send("Page.navigate", { url });
  await sleep(5000);
}

for (const g of galleries) {
  const res = { id: g.id, name: g.name, website: g.website, pages: [], error: null, crawledAt: new Date().toISOString() };
  try {
    await open(g.website);
    const links = (await ev(`[...new Set([...document.querySelectorAll('a[href*="/p/"],a[href*="/reel/"]')].map(a=>a.href))]`)) ?? [];
    for (const u of links.slice(0, POSTS)) {
      await open(u);
      const p = await ev(`({ cap: document.querySelector('meta[property="og:description"]')?.content || '', img: document.querySelector('meta[property="og:image"]')?.content || null })`);
      if (!p?.cap) continue;
      // "N likes, N comments - 계정 - December 22, 2026: "캡션"" → 캡션 + 게시일
      const m = p.cap.match(/- ([A-Z][a-z]+ \d{1,2}, 20\d\d): "([\s\S]*)"\.?\s*$/);
      const text = m ? m[2] : p.cap;
      res.pages.push({ url: u, via: "insta", posted: m?.[1] ?? null, cards: [{ text: text.slice(0, 1500), images: p.img ? [{ src: p.img }] : [], href: u }] });
    }
  } catch (e) {
    res.error = e.message;
  }
  writeFileSync(path.join(outDir, `${g.id}.json`), JSON.stringify(res, null, 1));
  console.log(`${g.name} — 게시물 ${res.pages.length}${res.error ? " ⚠ " + res.error : ""}`);
}
await send("Target.closeTarget", { targetId: t.id });
ws.close();
console.log("끝");
