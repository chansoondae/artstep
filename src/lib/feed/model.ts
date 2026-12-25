// 추천 점수 계산 (화면·데이터와 분리된 순수 함수). 설명: docs/feed-recommendation.md
// scripts/eval-feed.mjs 가 node 로 직접 불러오므로 이 파일에서는 다른 모듈을 import 하지 말 것

export type Place = { id: string; lat: number; lng: number };

/** 문자열마다 늘 같은 0~1 값 */
export function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 서울 안에서 쓰는 직선거리(km) */
export function km(a: Place, b: Place) {
  const y = (a.lat - b.lat) * 111.2;
  const x = (a.lng - b.lng) * 111.2 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(x, y);
}

/** 갤러리끼리의 유사도. 숫자 자리(index)는 ids 의 순서 */
export type Model = {
  people: number;
  ids: string[];
  /** 갤러리마다 다녀간 사람의 비율 0~1 */
  pop: number[];
  /** 갤러리마다 비슷한 곳 [index, 유사도, 함께 다녀간 사람 수] */
  sim: [number, number, number][][];
};

const SHRINK = 5; // 함께 간 사람이 이 수일 때 유사도를 절반만 믿음
const MIN_BOTH = 3; // 이보다 적게 겹치면 우연으로 보고 버림
const BANDS = [0.3, 0.7, 1.5, 3, 6, Infinity]; // 거리 구간(km)

/** 이용자별 방문 목록 → 갤러리 유사도 */
export function buildModel(places: Place[], people: string[][], top = 20): Model {
  const at = new Map(places.map((p, i) => [p.id, i]));
  const n = places.length;
  const count = new Array<number>(n).fill(0);
  const norm = new Array<number>(n).fill(0);
  const both = Array.from({ length: n }, () => new Float64Array(n)); // 영향력을 줄여 더한 내적
  const heads = Array.from({ length: n }, () => new Uint16Array(n)); // 함께 다녀간 사람 수
  for (const visited of people) {
    const mine = [...new Set(visited)].flatMap((id) => at.get(id) ?? []);
    const w = 1 / Math.log2(2 + mine.length); // 많이 체크한 사람일수록 한 쌍마다의 영향력을 줄임
    for (const i of mine) {
      count[i]++;
      norm[i] += w;
      for (const j of mine) {
        both[i][j] += w;
        heads[i][j]++;
      }
    }
  }

  // 코사인 × 겹친 수 보정
  const raw = (i: number, j: number) =>
    norm[i] && norm[j] ? (both[i][j] / Math.sqrt(norm[i] * norm[j])) * (heads[i][j] / (heads[i][j] + SHRINK)) : 0;

  // 가까워서 함께 간 만큼을 빼기 위해, 거리 구간마다 평균 유사도를 구함
  const sum = BANDS.map(() => 0), pairs = BANDS.map(() => 0);
  const band = (i: number, j: number) => BANDS.findIndex((b) => km(places[i], places[j]) <= b);
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++) {
      if (!count[i] || !count[j]) continue;
      const b = band(i, j);
      sum[b] += raw(i, j);
      pairs[b]++;
    }

  const round = (x: number) => Math.round(x * 1000) / 1000;
  return {
    people: people.length,
    ids: places.map((p) => p.id),
    pop: count.map((c) => round(people.length ? c / people.length : 0)),
    sim: places.map((_, i) => {
      const list: [number, number, number][] = [];
      for (let j = 0; j < n; j++) {
        if (i === j || heads[i][j] < MIN_BOTH) continue;
        const b = band(i, j);
        const s = round(raw(i, j) - sum[b] / pairs[b]);
        if (s > 0) list.push([j, s, heads[i][j]]);
      }
      return list.sort((x, y) => y[1] - x[1]).slice(0, top);
    }),
  };
}

export type Weights = { taste: number; near: number; show: number; pop: number };

/** 체크한 갤러리 수에 따른 비중 (합 1). 목표는 '이미 갔을 곳'을 맞히는 것. 바꿀 때는 eval-feed.mjs 로 비교 */
export function weightsFor(n: number): Weights {
  if (n === 0) return { taste: 0, near: 0, show: 0.1, pop: 0.9 };
  if (n < 3) return { taste: 0.2, near: 0.3, show: 0.1, pop: 0.4 };
  if (n < 10) return { taste: 0.4, near: 0.15, show: 0.1, pop: 0.35 };
  return { taste: 0.45, near: 0.1, show: 0.1, pop: 0.35 };
}

export const total = (w: Weights, p: Weights) => w.taste * p.taste + w.near * p.near + w.show * p.show + w.pop * p.pop;

/** 취향을 알려 주는 곳. weight: 다녀온 곳 1, 가고 싶은 곳은 그보다 작게. 최근에 체크한 것이 뒤 */
export type Anchor = { id: string; weight: number };

/** 요소별 점수 (각각 0~1) + 추천 이유에 쓸 근거 */
export type Parts = Weights & { because: string | null; nearTo: string | null; nearKm: number };

const NEAR_KM = 1.2; // 이만큼 멀어질 때마다 거리 점수가 약 1/3로
const RECENT = 5; // 최근에 체크한 곳 주변은 두 배로 (지금 그 동네를 떠올리며 체크하는 중이므로)

/** 모든 갤러리의 취향·거리·인기 점수. 전시 점수(show)는 전시마다 달라 부르는 쪽에서 채움 */
export function scoreAll(places: Place[], model: Model, anchors: Anchor[]): Map<string, Parts> {
  const n = places.length;
  const at = new Map(model.ids.map((id, i) => [id, i]));
  const taste = new Array<number>(n).fill(0);
  const best = new Array<number>(n).fill(0);
  const because = new Array<string | null>(n).fill(null);
  for (const a of anchors) {
    const i = at.get(a.id);
    if (i === undefined) continue;
    const w = a.weight * (1 - 0.7 * model.pop[i]); // 누구나 가는 곳은 취향을 덜 알려 줌
    for (const [j, s] of model.sim[i]) {
      taste[j] += w * s;
      if (w * s > best[j]) {
        best[j] = w * s;
        because[j] = a.id;
      }
    }
  }
  const maxTaste = Math.max(...taste, 1e-9);
  const maxPop = Math.max(...model.pop, 1e-9);
  const from = anchors.flatMap((a, i) => {
    const place = places[at.get(a.id) ?? -1];
    return place ? [{ place, w: a.weight * (i >= anchors.length - RECENT ? 2 : 1) }] : [];
  });
  // 가까운 곳에 많이 다녔을수록 높음 (한 곳이 가까운 것보다 그 동네를 자주 다닌 것이 중요)
  const near = places.map((p) => from.reduce((s, f) => s + (f.place.id === p.id ? 0 : f.w * Math.exp(-km(f.place, p) / NEAR_KM)), 0));
  const maxNear = Math.max(...near, 1e-9);

  return new Map(
    places.map((p, j) => {
      let nearTo: string | null = null, nearKm = Infinity;
      for (const { place: r } of from) {
        const d = r.id === p.id ? Infinity : km(r, p);
        if (d < nearKm) [nearTo, nearKm] = [r.id, d];
      }
      return [
        p.id,
        { taste: taste[j] / maxTaste, near: near[j] / maxNear, show: 0, pop: model.pop[j] / maxPop, because: because[j], nearTo, nearKm },
      ];
    }),
  );
}
