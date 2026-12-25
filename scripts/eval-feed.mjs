// 추천 정확도 시험: 방문 기록의 1/5을 숨기고, 나머지로 추천한 10곳에 숨긴 곳이 몇 곳 들어가는지 봄
//   node scripts/eval-feed.mjs                  예시 이용자
//   node scripts/eval-feed.mjs 기록.csv         실제 기록 (첫 줄은 제목, 열 순서: 익명 번호, 갤러리 ID, 날짜)
// 전시 시의성은 과거 시점을 되살릴 수 없어 빼고, 인기·거리·취향만 비교합니다. Node 22.18 이상
import { readFileSync } from "node:fs";
import { buildModel, hash, scoreAll, total, weightsFor } from "../src/lib/feed/model.ts";
import { demoVisits } from "../src/lib/feed/demo.ts";
import { SEEDS } from "../src/lib/feed/seeds.ts";

const FOLDS = 5, TOP = 10;
const places = JSON.parse(readFileSync(new URL("../src/data/galleries.json", import.meta.url), "utf8")).filter((g) => g.status !== "CLOSED_PERMANENTLY");
const known = new Set(places.map((p) => p.id));

function fromCsv(path) {
  const by = new Map();
  let unknown = 0;
  for (const line of readFileSync(path, "utf8").replace(/^\uFEFF/, "").trim().split(/\r?\n/).slice(1)) {
    const [user, id] = line.split(",").map((s) => s.trim().replace(/^"|"$/g, ""));
    if (!known.has(id)) { unknown++; continue; }
    by.set(user, (by.get(user) ?? new Set()).add(id));
  }
  if (unknown) console.log(`⚠ 이 앱에 없는 갤러리 ID ${unknown}줄은 뺐습니다`);
  return [...by.values()].map((s) => [...s]);
}
const people = process.argv[2] ? fromCsv(process.argv[2]) : demoVisits(places, SEEDS, hash);

const only = (k) => () => ({ taste: 0, near: 0, show: 0, pop: 0, [k]: 1 });
const METHODS = { 무작위: null, 인기순: only("pop"), 거리순: only("near"), "비슷한 사람만": only("taste"), "섞은 점수": weightsFor };
const result = Object.fromEntries(Object.keys(METHODS).map((k) => [k, { hit: 0, hidden: 0, shown: 0 }]));

for (let f = 0; f < FOLDS; f++) {
  const hide = (u, id) => Math.floor(hash(`${u}|${id}|fold`) * FOLDS) === f;
  const train = people.map((v, u) => v.filter((id) => !hide(u, id)));
  const model = buildModel(places, train);
  people.forEach((v, u) => {
    const answer = new Set(v.filter((id) => hide(u, id)));
    if (!answer.size || train[u].length < 3) return;
    const mine = new Set(train[u]);
    const parts = scoreAll(places, model, train[u].map((id) => ({ id, weight: 1 })));
    for (const [name, w] of Object.entries(METHODS)) {
      const score = (id) => (w ? total(w(mine.size), parts.get(id)) : hash(`${u}/${id}/rand`));
      const top = places.filter((p) => !mine.has(p.id)).map((p) => [p.id, score(p.id)]).sort((a, b) => b[1] - a[1]).slice(0, TOP);
      const r = result[name];
      r.hit += top.filter(([id]) => answer.has(id)).length;
      r.hidden += Math.min(TOP, answer.size);
      r.shown += TOP;
    }
  });
}

console.log(`${process.argv[2] ? "실제 기록" : "예시(지어낸) 기록"} · 이용자 ${people.length}명 · 방문 ${people.reduce((s, v) => s + v.length, 0)}건`);
console.table(Object.fromEntries(Object.entries(result).map(([k, r]) => [k, { "10곳 중 적중": +((r.hit / r.shown) * TOP).toFixed(2), "숨긴 곳을 찾은 비율(%)": +((r.hit / r.hidden) * 100).toFixed(1) }])));
