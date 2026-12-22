// 각 갤러리 공식 홈페이지에서 "전시 카드"(날짜가 적힌 블록)를 수집
// 헤드리스 Chrome 을 DevTools 프로토콜로 조종합니다 (자바스크립트로 그리는 사이트 대응).
//
//   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port=9333 --user-data-dir=/tmp/odii-chrome &
//   node scripts/crawl-exhibitions.mjs [--only 이름,이름] [--refresh] [--deep]
//   --deep: 전시 목록 → 전시 상세 페이지까지 들어가 본문 전체를 저장 (scripts/out/crawl-deep/)
//   --past: 지난 전시(past/archive) 목록 → 2026 탭·2쪽까지 (scripts/out/crawl-past/) — 한 해 전시 이력용
//
// 결과: scripts/out/crawl/<galleryId>.json (원자료) → scripts/build-exhibitions.py 가 정리
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const DEEP = process.argv.includes("--deep");
const PAST = process.argv.includes("--past");
const outDir = path.join(root, PAST ? "scripts/out/crawl-past" : DEEP ? "scripts/out/crawl-deep" : "scripts/out/crawl");
mkdirSync(outDir, { recursive: true });
const argv = process.argv.slice(2);
const onlyArg = argv.includes("--only") ? argv[argv.indexOf("--only") + 1] : null;
// --only @파일 → 파일의 줄마다 이름
const only = onlyArg ? (onlyArg.startsWith("@") ? readFileSync(onlyArg.slice(1), "utf8").split("\n").filter(Boolean) : onlyArg.split(",")) : null;
const refresh = argv.includes("--refresh");
const PORT = process.env.CDP_PORT ?? "9333";

const galleries = JSON.parse(readFileSync(path.join(root, "src/data/galleries.json"), "utf8")).filter(
  (g) => g.status !== "CLOSED_PERMANENTLY" && g.website && !/instagram\.com|facebook\.com/.test(g.website),
);

// --- 최소 CDP 클라이언트 ---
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
const send = (method, params = {}, timeout = 20000) =>
  new Promise((resolve, reject) => {
    const id = ++seq;
    const t = setTimeout(() => (pending.delete(id), reject(new Error(`timeout ${method}`))), timeout);
    pending.set(id, (d) => (clearTimeout(t), d.error ? reject(new Error(d.error.message)) : resolve(d.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send("Page.enable");
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send("Network.enable");
await send("Network.setUserAgentOverride", {
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0 Safari/537.36",
  acceptLanguage: "ko-KR,ko;q=0.9,en;q=0.8",
});

async function open(url) {
  // 이전 페이지가 남아 있지 않도록 빈 페이지를 거쳐 이동
  await send("Page.navigate", { url: "about:blank" }, 10000);
  await sleep(150);
  await send("Page.navigate", { url }, 25000);
  // 로드 대기 (최대 12초)
  for (let i = 0; i < 24; i++) {
    await sleep(500);
    const st = await evaluate(`[location.href, document.readyState, (document.body?.innerText||'').length]`).catch(() => null);
    if (st && st[0] !== "about:blank" && st[1] === "complete" && st[2] > 50) break;
  }
  let href = await evaluate("location.href");
  // Chrome HTTPS-First 경고(http 전용 사이트) → "사이트로 이동" 눌러 진행
  if (href?.startsWith("chrome-error://")) {
    const clicked = await evaluate(`(() => { const b = document.querySelector('#proceed-button, #primary-button'); if (b && /proceed|continue|계속|이동/i.test(b.innerText + b.id)) { b.click(); return true } return false })()`);
    if (clicked) {
      for (let i = 0; i < 24; i++) {
        await sleep(500);
        const st = await evaluate(`[location.href, document.readyState, (document.body?.innerText||'').length]`).catch(() => null);
        if (st && !st[0].startsWith("chrome-error") && st[1] === "complete" && st[2] > 50) break;
      }
      href = await evaluate("location.href");
    }
  }
  if (!href || href === "about:blank" || href.startsWith("chrome-error://")) throw new Error("페이지가 열리지 않음");
  await sleep(DEEP ? 3000 : 1500); // 자바스크립트 렌더링
  if (DEEP) {
    // 내용이 늦게 그려지는 사이트는 조금 더 기다림
    for (let i = 0; i < 8; i++) {
      const len = await evaluate("(document.body?.innerText||'').length").catch(() => 0);
      if (len > 400) break;
      await sleep(1000);
    }
  }
  // 지연 로딩 이미지를 위해 스크롤
  await evaluate(`(async()=>{for(let i=0;i<6;i++){window.scrollBy(0,innerHeight);await new Promise(r=>setTimeout(r,250))}window.scrollTo(0,0)})()`, true);
  await sleep(500);
}
async function evaluate(expression, awaitPromise = false) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise }, 20000);
  return r?.result?.value;
}

// 페이지 안에서 실행: 날짜가 있는 블록 → 카드(텍스트·이미지·링크), 전시 메뉴 링크
const EXTRACT = `(() => {
  const TEXT_MAX = ${PAST ? 30000 : DEEP ? 10000 : 3000};
  const DATE = /(20\\d\\d)\\s*[.\\-\\/년]\\s*\\d{1,2}\\s*[.\\-\\/월]\\s*\\d{1,2}|(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?\\s+\\d{1,2},?\\s+20\\d\\d|\\d{1,2}\\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?\\s+20\\d\\d/i;
  const abs = (u) => { try { return new URL(u, location.href).href } catch { return null } };
  const imgOf = (el) => {
    const out = [];
    el.querySelectorAll('img').forEach((i) => {
      const src = i.currentSrc || i.src || i.getAttribute('data-src') || i.getAttribute('data-lazy-src');
      const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height;
      if (src && !src.startsWith('data:') && (w >= 200 || h >= 200)) out.push({ src: abs(src), w, h, alt: i.alt || '' });
    });
    el.querySelectorAll('*').forEach((n) => {
      const bg = getComputedStyle(n).backgroundImage;
      const m = bg && bg.match(/url\\(["']?([^"')]+)["']?\\)/);
      if (m && !m[1].startsWith('data:') && n.offsetWidth >= 200) out.push({ src: abs(m[1]), w: n.offsetWidth, h: n.offsetHeight, alt: '' });
    });
    return out;
  };
  // 날짜 텍스트를 가진 가장 작은 요소들
  const hits = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const t = walker.currentNode.textContent;
    if (t && DATE.test(t) && walker.currentNode.parentElement?.offsetParent !== null) hits.push(walker.currentNode.parentElement);
  }
  const cards = [], seen = new Set();
  for (const h of hits.slice(0, 80)) {
    let el = h, card = null;
    for (let i = 0; i < 7 && el && el !== document.body; i++, el = el.parentElement) {
      const len = (el.innerText || '').length;
      if (len > 700) break;
      card = el;
      if (imgOf(el).length) break;
    }
    if (!card || seen.has(card)) continue;
    seen.add(card);
    const a = card.closest('a') || card.querySelector('a');
    cards.push({
      text: (card.innerText || '').replace(/\\s+\\n/g, '\\n').replace(/\\n{2,}/g, '\\n').trim().slice(0, 500),
      images: imgOf(card).slice(0, 4),
      href: a ? abs(a.getAttribute('href')) : null,
    });
  }
  const links = [...document.querySelectorAll('a[href]')].map((a) => ({ text: (a.innerText || '').trim().slice(0, 40), href: abs(a.getAttribute('href')) }))
    .filter((l) => l.href && l.href.startsWith('http'));
  const og = document.querySelector('meta[property="og:image"]')?.content || null;
  return { url: location.href, title: document.title, og: og && abs(og), cards, links, text: (document.body.innerText || '').slice(0, TEXT_MAX), h1: [...document.querySelectorAll('h1,h2')].map(h=>h.innerText.trim()).filter(Boolean).slice(0,6) };
})()`;

const EX_LINK = /current|exhibition|exhibit|전시|show|now|program|seoul|서울/i;
const CITY_OTHER = /new[- ]?york|london|paris|hong[- ]?kong|los[- ]?angeles|shanghai|beijing|tokyo|geneva|salzburg|milan|taipei|berlin|palm beach|east hampton|cheonan|천안|jeju|제주|busan|부산|daegu|대구|gimpo|김포|bangkok|singapore|ginza|karuizawa|beirut|monaco|dubai|venice|pantin|marais|bermondsey|mason/i;
const EX_PRIORITY = (l) =>
  (/seoul|서울/i.test(l.text + l.href) ? 4 : 0) -
  (CITY_OTHER.test(l.text + l.href) ? 3 : 0) +
  (/current|현재|진행|now|on view|ongoing/i.test(l.text + l.href) ? 3 : 0) +
  (/exhibition|exhibit|전시/i.test(l.text + l.href) ? 2 : 0) -
  (/past|지난|archive|아카이브|upcoming|예정|news|press|공지/i.test(l.text + l.href) ? 3 : 0);

// 지난 전시 모드: past/archive/지난 링크가 먼저
const PAST_PRIORITY = (l) =>
  (/past|지난|archive|아카이브|종료|previous|prev/i.test(l.text + l.href) ? 6 : 0) +
  (/2026/.test(l.text + l.href) ? 4 : 0) +
  (/exhibition|exhibit|전시/i.test(l.text + l.href) ? 2 : 0) +
  (/seoul|서울/i.test(l.text + l.href) ? 2 : 0) -
  (CITY_OTHER.test(l.text + l.href) ? 5 : 0) -
  (/news|press|notice|공지|login|shop|cart|journal|publication|artists?\/?$|fair|education|교육|채용/i.test(l.text + l.href) ? 5 : 0);

async function crawlPast(g, result, home, host) {
  const same = (u) => { try { return new URL(u).host.replace(/^www\./, "") === host } catch { return false } };
  const visited = new Set([home.url]);
  let queue = (home.links ?? []).filter((l) => same(l.href) && l.href !== home.url && PAST_PRIORITY(l) >= 2)
    .sort((a, b) => PAST_PRIORITY(b) - PAST_PRIORITY(a));
  // 메뉴가 감춰진 사이트: 1차 전시 목록에서 지난 전시 링크를 다시 찾음
  for (let round = 0; round < 2 && visited.size < 7; round++) {
    const next = [];
    for (const l of queue) {
      if (visited.size >= 7) break;
      if (visited.has(l.href)) continue;
      visited.add(l.href);
      try {
        await open(l.href);
        const p = await evaluate(EXTRACT);
        result.pages.push({ ...p, links: undefined, via: "past:" + l.text });
        for (const k of p.links ?? []) {
          if (!same(k.href) || visited.has(k.href)) continue;
          const t = (k.text || "").trim();
          // 2026 연도 탭, 다음 쪽(2·3), 지난 전시 메뉴
          if (/^2026$|^(2|3)$|^next|다음/i.test(t) || PAST_PRIORITY(k) >= 6) next.push(k);
        }
      } catch (e) {
        result.pages.push({ url: l.href, error: e.message });
      }
    }
    queue = next.sort((a, b) => PAST_PRIORITY(b) - PAST_PRIORITY(a));
  }
}

let n = 0;
for (const g of galleries) {
  if (only && !only.includes(g.name)) continue;
  const file = path.join(outDir, `${g.id}.json`);
  if (existsSync(file) && !refresh) continue;
  n++;
  const result = { id: g.id, name: g.name, website: g.website, pages: [], error: null, crawledAt: new Date().toISOString() };
  try {
    await open(g.website.split(/%20|\s+/)[0]);
    const home = await evaluate(EXTRACT);
    result.pages.push({ ...home, links: undefined });
    const host = new URL(home.url).host.replace(/^www\./, "");
    if (PAST) {
      await crawlPast(g, result, home, host);
      throw { done: true };
    }
    const cand = (home.links ?? [])
      .filter((l) => EX_LINK.test(l.text + " " + l.href) && new URL(l.href).host.replace(/^www\./, "") === host && l.href !== home.url)
      .sort((a, b) => EX_PRIORITY(b) - EX_PRIORITY(a));
    const visited = new Set([home.url]);
    const MAX = DEEP ? 7 : 3;
    const same = (u) => { try { return new URL(u).host.replace(/^www\./, "") === host } catch { return false } };
    const listPages = [];
    for (const l of cand) {
      if (visited.size >= (DEEP ? 4 : MAX)) break;
      if (visited.has(l.href) || EX_PRIORITY(l) < 1) continue;
      visited.add(l.href);
      try {
        await open(l.href);
        const p = await evaluate(EXTRACT);
        listPages.push(p);
        result.pages.push({ ...p, links: undefined, via: l.text });
      } catch (e) {
        result.pages.push({ url: l.href, error: e.message });
      }
    }
    if (DEEP) {
      // 전시 상세: 목록/홈의 카드 링크 + "현재/진행중" 링크 + 목록 경로 아래 링크
      const detail = [];
      const push = (u, why, text = "") => { if (u && same(u) && !visited.has(u) && !detail.some((d) => d.u === u) && !/past|지난|archive|news|press|notice|공지|login|shop|cart/i.test(u)) detail.push({ u, why, text }); };
      for (const p of [...listPages, home]) for (const c of p.cards ?? []) push(c.href, "card", c.text);
      for (const p of listPages) {
        const base = new URL(p.url).pathname.replace(/\/$/, "");
        for (const l of p.links ?? []) {
          if (/current|현재|진행|now|on view/i.test(l.text)) push(l.href, "current", l.text + " 2026");
          else if (base.length > 1 && new URL(l.href).pathname.startsWith(base + "/") && l.text.length > 2) push(l.href, "sub", l.text);
        }
      }
      const score = (d) => (/seoul|서울/i.test(d.text + d.u) ? 3 : 0) + (/202[67]/.test(d.text) ? 2 : 0) - (CITY_OTHER.test(d.text + d.u) ? 4 : 0) - (/journal|publishing|artists?\/?$|viewing-room|fair/i.test(d.u) ? 5 : 0);
      detail.sort((a, b) => score(b) - score(a));
      for (const d of detail) {
        if (visited.size >= MAX) break;
        visited.add(d.u);
        try {
          await open(d.u);
          const p = await evaluate(EXTRACT);
          result.pages.push({ ...p, links: undefined, via: d.why });
        } catch (e) {
          result.pages.push({ url: d.u, error: e.message });
        }
      }
    }
  } catch (e) {
    if (!e?.done) result.error = e.message;
  }
  writeFileSync(file, JSON.stringify(result, null, 1));
  const cards = result.pages.reduce((s, p) => s + (p.cards?.length ?? 0), 0);
  console.log(`${n}. ${g.name} — 페이지 ${result.pages.length}, 날짜블록 ${cards}${result.error ? " ⚠ " + result.error : ""}`);
}
await send("Target.closeTarget", { targetId: target.id }).catch(() => {});
ws.close();
console.log("끝");
