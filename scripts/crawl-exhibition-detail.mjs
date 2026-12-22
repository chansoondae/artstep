// 확정된 전시(src/data/exhibitions.json)의 상세 페이지에서 소개 글·작품 이미지·캡션을 수집
//   node scripts/crawl-exhibition-detail.mjs [--refresh]
// 결과: scripts/out/detail/<key>.json → scripts/build_exhibitions_json.py 가 앱 데이터로 합침
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, "scripts/out/detail");
mkdirSync(outDir, { recursive: true });
const refresh = process.argv.includes("--refresh");
const retryEmpty = process.argv.includes("--empty"); // 문단 0 인 것만 다시
const data = JSON.parse(readFileSync(path.join(root, "src/data/exhibitions.json"), "utf8"));
export const keyOf = (u) => createHash("md5").update(u).digest("hex").slice(0, 12);

const t = await (await fetch("http://127.0.0.1:9333/json/new?about:blank", { method: "PUT" })).json();
const ws = new WebSocket(t.webSocketDebuggerUrl);
let seq = 0;
const pend = new Map();
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
};
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}, ms = 25000) =>
  new Promise((res, rej) => {
    const id = ++seq;
    const to = setTimeout(() => (pend.delete(id), rej(new Error("timeout " + method))), ms);
    pend.set(id, (d) => (clearTimeout(to), res(d.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ev = async (e, awaitPromise = false) => (await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise }))?.result?.value;
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

// 본문 문단 + 큰 이미지와 그 캡션
const EXTRACT = `(() => {
  const abs = (u) => { try { return new URL(u, location.href).href } catch { return null } };
  const vis = (el) => el.offsetParent !== null || getComputedStyle(el).position === 'fixed';
  // body/html 의 클래스에 header·menu 같은 글자가 들어 있는 사이트가 있어 둘은 제외
  const BAD_SEL = 'header,nav,footer,aside,[class*="cookie"],[class*="footer"],[class*="header"],[class*="menu"],[class*="newsletter"]';
  const bad = (el) => { const b = el.closest(BAD_SEL); return b && b !== document.body && b !== document.documentElement; };
  const paras = [];
  document.querySelectorAll('p, [class*="desc"] div, [class*="text"] div, article div, .content div, td').forEach((el) => {
    if (bad(el) || !vis(el) || el.querySelector('p')) return;
    const t = (el.innerText || '').replace(/\\s+/g, ' ').trim();
    if (t.length >= 60 && t.length <= 2000 && !paras.includes(t)) paras.push(t);
  });
  // 문단 태그가 없는 사이트: 인라인 요소만 가진 글 덩어리
  const INLINE = new Set(['BR','SPAN','B','STRONG','EM','I','A','U','SMALL','FONT','SUP','SUB','MARK']);
  if (paras.length < 2) {
    document.querySelectorAll('div, section, span, li').forEach((el) => {
      if (bad(el) || !vis(el)) return;
      if (![...el.children].every((c) => INLINE.has(c.tagName))) return;
      const t = (el.innerText || '').replace(/[ \\t]+/g, ' ').replace(/\\n{2,}/g, '\\n').trim();
      if (t.length >= 80 && t.length <= 3000 && !paras.includes(t)) paras.push(t);
    });
  }
  const imgs = [];
  document.querySelectorAll('img').forEach((i) => {
    if (bad(i)) return;
    const src = i.currentSrc || i.src || i.getAttribute('data-src');
    const w = i.naturalWidth, h = i.naturalHeight;
    if (!src || src.startsWith('data:') || w < 400 || h < 300) return;
    // 캡션: figcaption > 바로 다음 형제 텍스트 > alt
    const fig = i.closest('figure');
    let cap = fig?.querySelector('figcaption')?.innerText?.trim() || '';
    if (!cap) {
      const sib = (i.closest('a,div,picture') || i).nextElementSibling;
      const st = sib?.innerText?.trim() || '';
      if (st && st.length < 220) cap = st;
    }
    if (!cap) cap = (i.alt || '').trim();
    imgs.push({ src: abs(src), w, h, cap: cap.replace(/\\s+/g, ' ').slice(0, 220) });
  });
  const og = document.querySelector('meta[property="og:image"]')?.content;
  const ogd = document.querySelector('meta[property="og:description"], meta[name="description"]')?.content || '';
  return { url: location.href, title: document.title, h1: [...document.querySelectorAll('h1,h2')].map(h=>h.innerText.trim()).filter(Boolean).slice(0,6), paras: paras.slice(0, 40), imgs: imgs.slice(0, 30), og: og && abs(og), ogd };
})()`;

async function open(url) {
  await send("Page.navigate", { url: "about:blank" });
  await sleep(150);
  await send("Page.navigate", { url });
  for (let i = 0; i < 24; i++) {
    await sleep(500);
    const st = await ev(`[location.href, document.readyState, (document.body?.innerText||'').length]`).catch(() => null);
    if (st && st[0] !== "about:blank" && st[1] === "complete" && st[2] > 200) break;
  }
  await sleep(2500);
  await ev(`(async()=>{for(let i=0;i<10;i++){window.scrollBy(0,innerHeight);await new Promise(r=>setTimeout(r,300))}window.scrollTo(0,0)})()`, true);
  await sleep(800);
}

const jobs = [];
for (const [gid, list] of Object.entries(data.byGallery)) for (const e of list) if (e.url) jobs.push({ gid, e });
let n = 0;
for (const { gid, e } of jobs) {
  const file = path.join(outDir, `${keyOf(e.url)}.json`);
  if (existsSync(file) && !refresh) {
    if (!retryEmpty) continue;
    const old = JSON.parse(readFileSync(file, "utf8"));
    if (old.paras?.length || /instagram\.com/.test(e.url)) continue;
  }
  n++;
  let out;
  try {
    await open(e.url);
    out = { gid, title: e.title, ...(await ev(EXTRACT)) };
  } catch (err) {
    out = { gid, title: e.title, url: e.url, error: err.message };
  }
  writeFileSync(file, JSON.stringify(out, null, 1));
  console.log(`${n}. ${e.title.slice(0, 30)} — 문단 ${out.paras?.length ?? 0}, 이미지 ${out.imgs?.length ?? 0}${out.error ? " ⚠ " + out.error : ""}`);
}
await send("Target.closeTarget", { targetId: t.id }).catch(() => {});
ws.close();
console.log("끝");
