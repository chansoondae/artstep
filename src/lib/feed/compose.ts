// 점수를 바탕으로 전시·갤러리·새 동네·맛집 카드를 섞어 피드를 만듦
import { AREA_BY_ID, AREAS, type AreaId } from "@/data/areas";
import { onViewNow, pastOf, type Exhibition } from "@/lib/exhibitions";
import { fmtDistance, GALLERIES, GALLERY_BY_ID, galleriesIn } from "@/lib/galleries";
import { FOOD_SPOTS, ZONE_NAME, type FoodSpot } from "@/lib/food";
import { seenKey, type Seen, type Visits } from "@/lib/visits";
import { hash, km, scoreAll, total, weightsFor, type Anchor, type Model, type Parts, type Weights } from "./model";
import { SEEDS } from "./seeds";

export type FeedRecords = {
  visits: Visits;
  seen: Seen;
  /** 가고 싶어요 · 관심 없어요: 카드 key → true */
  want: Record<string, true>;
  hidden: Record<string, true>;
  /** 다녀온 맛집·카페: 가게 id → true */
  ate: Record<string, true>;
};

export type Why = { parts: Parts; weights: Weights; total: number };
/** uid: 갤러리id 또는 갤러리id|전시 제목. key: 다시 나온 카드까지 구분하는 값 */
type Pick = { key: string; uid: string; gid: string; reason: string; why: Why };
/** 다녀온 갤러리에서 봤을 만한 전시 */
export type SeenShow = { title: string; start: string | null; end: string; now: boolean };
export type FeedItem =
  | ({ kind: "gallery"; seed?: boolean } & Pick)
  | ({ kind: "show"; show: Exhibition } & Pick)
  /** uid 는 가게 id */
  | { kind: "food"; key: string; uid: string; reason: string }
  | { kind: "recap"; key: string; gid: string; shows: SeenShow[] }
  | { kind: "area"; key: string; area: AreaId };

export const PAGE = 10;
const SEED_UNTIL = 3; // 이만큼 체크하기 전에는 대표 여섯 곳을 앞에
const WANT_WEIGHT = 0.6;
const REPEAT_GAP = 40, REPEAT_MAX = 3; // 그냥 지나간 카드는 40장 뒤부터 다시, 모두 세 번까지
const PASS_PENALTY = 0.75; // 지나칠 때마다 점수에 곱함
const RECAP_SHOWS = 4;
const AREA_RUN = 2, AREA_MAX = 4; // 같은 동네: 연속 2장, 10장 안에 4장까지
const FOOD_NEAR = 1.5; // km. 바로 앞 갤러리에서 이 안에 있는 맛집·카페만 "○○에서 350m" 로 이어 줌
// 12장의 구성: 갔을 만한 갤러리 4, 지금 전시 2, 다녀온 곳의 전시 2, 맛집 1, 카페 1, 새 동네 1, 동네 소식 1
const SLOTS = ["gallery", "show", "gallery", "food", "recap", "gallery", "show", "explore", "cafe", "gallery", "recap", "area"] as const;

const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const left = (e: Exhibition, today: string) => days(today, e.end);
const fresh = (e: Exhibition, today: string) => Boolean(e.start && days(e.start, today) <= 14);
const timely = (e: Exhibition, today: string) => (left(e, today) <= 7 ? 1 : fresh(e, today) ? 0.8 : 0.5);

/**
 * 지금의 비슷한 사람·인기 점수는 지어낸 이용자로 계산한 것이라 "많은 분들이 간 곳" 같은 말은 쓰지 않음 (실제 기록이 쌓이면 바꿀 것).
 * 점수에 크게 보탠 요소를 추천 이유로. 인기는 누구에게나 같은 말이라 다른 이유가 약할 때만
 */
function reasonOf({ parts, weights: w }: Why, e: Exhibition | undefined, today: string) {
  const show = !e ? "" : left(e, today) <= 7 ? "곧 끝나는 전시" : fresh(e, today) ? "새로 시작한 전시" : "";
  const options = [
    { v: w.taste * parts.taste, text: parts.because && `${GALLERY_BY_ID[parts.because].name}에 이어 가 볼 만한 곳` },
    { v: w.near * parts.near, text: parts.nearTo && parts.nearKm < 3 && `${GALLERY_BY_ID[parts.nearTo].name}에서 ${fmtDistance(parts.nearKm)}` },
    { v: w.show * parts.show, text: show },
    { v: 0.4 * w.pop * parts.pop, text: parts.pop >= 0.3 && "먼저 가 볼 만한 곳" },
  ];
  return options.filter((o) => o.text && o.v > 0).sort((a, b) => b.v - a.v)[0]?.text || (e ? "지금 볼 수 있는 전시" : "새로 발견해 볼 곳");
}

/**
 * 그 갤러리에 갔다면 봤을 만한 올해 전시. 지금 하는 것, 최근에 끝난 것, 오래 열린 것이 앞.
 * 체크한 날짜는 실제 방문일이 아닌 경우가 많아 쓰지 않음. 실제 기록이 쌓이면 '이 갤러리에 간 사람 중 본 비율'로 바꿀 것
 */
export function likelySeen(gid: string, today: string): SeenShow[] {
  const chance = (s: SeenShow) => (s.now ? 1 : 0.9 * Math.exp(-days(s.end, today) / 120)) + 0.3 * (s.start ? Math.min(days(s.start, s.end) / 90, 1) : 0.3);
  return [
    ...onViewNow(gid, today).map((e) => ({ title: e.title, start: e.start, end: e.end, now: true })),
    ...pastOf(gid, today).map((e) => ({ title: e.title, start: e.start, end: e.end, now: false })),
  ].sort((a, b) => chance(b) - chance(a));
}

type Input = { base: FeedItem[]; count: number; records: FeedRecords; model: Model; today: string; seed: number; /** 누르지 않고 지나간 횟수 (uid 마다) */ passed: Record<string, number> };

/** base(이미 본 카드)는 그대로 두고 그 뒤에 count 장을 이어 붙임. 더 보여 줄 것이 없으면 덜 붙음 */
export function compose({ base, count, records, model, today, seed, passed }: Input): FeedItem[] {
  const { visits, seen, want, hidden, ate } = records;
  const out = [...base];
  const used = new Set(base.map((x) => x.key));
  const times = new Map<string, number>(); // uid 마다 나온 횟수
  const lastAt = new Map<string, number>(); // uid·갤러리마다 마지막으로 나온 자리
  const mark = (x: FeedItem, i: number) => {
    if ("uid" in x) {
      times.set(x.uid, (times.get(x.uid) ?? 0) + 1);
      lastAt.set(x.uid, i);
    }
    if ("gid" in x) lastAt.set(x.gid, i);
  };
  base.forEach(mark);

  const visited = Object.keys(visits).filter((id) => GALLERY_BY_ID[id]);
  const wanted = Object.keys(want).map((k) => k.split("|")[0]).filter((id) => GALLERY_BY_ID[id] && !visits[id]);
  const anchors: Anchor[] = [...[...new Set(wanted)].map((id) => ({ id, weight: WANT_WEIGHT })), ...visited.map((id) => ({ id, weight: 1 }))];
  const weights = weightsFor(anchors.length ? Math.max(1, visited.length) : 0);
  const parts = scoreAll(GALLERIES, model, anchors);

  const make = (gid: string, e: Exhibition | undefined): Pick => {
    const p = { ...parts.get(gid)!, show: e ? timely(e, today) : 0 };
    const why = { parts: p, weights, total: total(weights, p) };
    const uid = e ? seenKey(gid, e.title) : gid;
    why.total *= PASS_PENALTY ** Math.min(passed[uid] ?? 0, 4);
    return { key: uid, uid, gid, why, reason: reasonOf(why, e, today) };
  };

  const shows: FeedItem[] = [], places: FeedItem[] = [];
  for (const g of GALLERIES) {
    if (g.status === "CLOSED_TEMPORARILY" || hidden[g.id] || visits[g.id]) continue; // 다녀온 곳은 다시 묻지 않고 recap 으로
    const open = onViewNow(g.id, today).filter((e) => !seen[seenKey(g.id, e.title)] && !hidden[seenKey(g.id, e.title)]);
    for (const show of open) shows.push({ kind: "show", show, ...make(g.id, show) });
    places.push({ kind: "gallery", ...make(g.id, undefined) });
  }
  const score = (x: FeedItem) => ("why" in x ? x.why.total : 0);
  // 점수가 거의 같은 곳은 새로 섞을 때마다 순서가 달라지게
  const order = (list: FeedItem[]) => {
    const s = new Map(list.map((x) => [x, score(x) + 0.03 * hash(`${seed}/${x.key}`)]));
    return list.sort((a, b) => s.get(b)! - s.get(a)!);
  };
  order(shows);
  order(places);

  const areaOf = (x: FeedItem) => ("gid" in x ? GALLERY_BY_ID[x.gid].area : null);
  const fits = (x: FeedItem) => {
    const a = areaOf(x);
    if (a === "etc") return true; // '서울 곳곳'은 한 동네가 아님
    const near = out.slice(1 - PAGE).map(areaOf);
    const run = near.length >= AREA_RUN && near.slice(-AREA_RUN).every((b) => b === a);
    return !run && near.filter((b) => b === a).length < AREA_MAX;
  };
  const ago = (id: string) => out.length - (lastAt.get(id) ?? -Infinity);
  const free = (x: FeedItem) =>
    "why" in x &&
    (times.get(x.uid) ?? 0) < REPEAT_MAX &&
    ago(x.uid) >= REPEAT_GAP &&
    // 갤러리 카드는 그곳 전시 카드가 나온 지도 오래됐을 때, 전시 카드는 10장 안에 같은 갤러리가 없을 때
    ago(x.gid) >= (x.kind === "gallery" ? REPEAT_GAP : PAGE);
  const take = (list: FeedItem[]) => {
    const all = list.filter(free);
    // 한 명이라도 다녀간 곳이 먼저. 그런 곳을 한 번씩 다 보여 준 뒤에야 아무도 체크하지 않은 곳
    const known = all.filter((x) => "why" in x && x.why.parts.pop > 0);
    const isNew = (x: FeedItem) => "uid" in x && !times.has(x.uid);
    const rest = all.filter((x) => !known.includes(x) && isNew(x));
    const ok = known.some(isNew) || !rest.length ? known : rest;
    return ok.find(fits) ?? ok[0] ?? all[0];
  };
  // 맛집·카페: 바로 앞에 나온 갤러리에서 가까운 곳. 근처에 없으면 최근 다녀온 갤러리 근처에서
  const nextFood = (kind: FoodSpot["kind"]): FeedItem | null => {
    const all = FOOD_SPOTS.filter((f) => !ate[f.id] && !hidden[f.id] && (times.get(f.id) ?? 0) < REPEAT_MAX && ago(f.id) >= REPEAT_GAP);
    const shown = out.findLast((x) => "gid" in x);
    const from = [...new Set([...(shown && "gid" in shown ? [shown.gid] : []), ...visited.slice(-5).reverse()])];
    const value = (f: FoodSpot, d: number) =>
      (Math.exp(-d / 0.5) + 0.05 * (f.reviews.length - 1) + 0.15 * hash(`${seed}/${f.id}`)) * PASS_PENALTY ** Math.min(passed[f.id] ?? 0, 4);
    for (const gid of from) {
      const near = all.map((f) => ({ f, d: km(GALLERY_BY_ID[gid], f) })).filter((x) => x.d <= FOOD_NEAR);
      const same = near.filter((x) => x.f.kind === kind);
      const best = (same.length ? same : near).sort((a, b) => value(b.f, b.d) - value(a.f, a.d))[0];
      if (best) return { kind: "food", key: best.f.id, uid: best.f.id, reason: `${GALLERY_BY_ID[gid].name}에서 ${fmtDistance(best.d)}` };
    }
    const f = all.filter((x) => x.kind === kind).sort((a, b) => value(b, 1) - value(a, 1))[0];
    return f ? { kind: "food", key: f.id, uid: f.id, reason: `${ZONE_NAME[f.zone]}에서 회원이 다녀온 곳` } : null;
  };
  const push = (x: FeedItem) => {
    const again = "uid" in x ? (times.get(x.uid) ?? 0) : 0;
    const item = again ? { ...x, key: `${x.key}#${again}` } : x;
    mark(item, out.length);
    out.push(item);
    used.add(item.key);
  };

  // 대표 여섯 곳
  const seeds = visited.length >= SEED_UNTIL ? [] : SEEDS.filter((id) => !visits[id] && !used.has(id) && !hidden[id])
    .sort((a, b) => hash(`${seed}/${a}`) - hash(`${seed}/${b}`));
  const pushSeed = () => {
    const x = places.find((p) => p.key === seeds[0]);
    seeds.shift();
    if (x?.kind === "gallery") push({ ...x, seed: true, reason: "먼저 물어볼게요, 가 보셨나요?" });
    return Boolean(x);
  };

  const areaCount = new Map<AreaId, number>();
  for (const id of visited) areaCount.set(GALLERY_BY_ID[id].area, (areaCount.get(GALLERY_BY_ID[id].area) ?? 0) + 1);

  // 다녀온 갤러리마다 아직 표시하지 않은 전시를 4개씩. 최근에 체크한 곳부터, 피드에서 이미 물어본 전시는 빼고
  const asked = new Set(base.flatMap((x) => (x.kind === "recap" ? x.shows.map((s) => seenKey(x.gid, s.title)) : [])));
  const nextRecap = (): FeedItem | null => {
    for (const gid of [...visited].reverse()) {
      if (ago(gid) < REPEAT_GAP) continue; // 방금 카드 안에서 물어본 곳
      const list = likelySeen(gid, today).filter((s) => !seen[seenKey(gid, s.title)] && !asked.has(seenKey(gid, s.title))).slice(0, RECAP_SHOWS);
      if (!list.length) continue;
      list.forEach((s) => asked.add(seenKey(gid, s.title)));
      return { kind: "recap", key: `recap:${gid}:${list[0].title}`, gid, shows: list };
    }
    return null;
  };

  const goal = base.length + count;
  while (out.length < goal) {
    if (!visited.length && seeds.length) {
      pushSeed();
      continue;
    }
    const slot = SLOTS[out.length % SLOTS.length];
    if (slot === "gallery" && seeds.length && pushSeed()) continue;
    if (slot === "food" || slot === "cafe") {
      const x = nextFood(slot);
      if (x) {
        push(x);
        continue;
      }
    }
    if (slot === "recap") {
      const x = nextRecap();
      if (x) {
        push(x);
        continue;
      }
    }
    if (slot === "area") {
      const a = [...areaCount].filter(([id]) => id !== "etc" && !used.has(`area:${id}`)).sort((x, y) => y[1] - x[1])[0]?.[0];
      if (a && areaCount.get(a)! < galleriesIn(a).length) {
        push({ kind: "area", key: `area:${a}`, area: a });
        continue;
      }
    }
    if (slot === "explore" && visited.length) {
      const away = [...shows, ...places].filter((x) => {
        const a = areaOf(x);
        return a && a !== "etc" && !areaCount.has(a);
      });
      const value = (x: FeedItem) => ("why" in x ? x.why.parts.pop + x.why.parts.show : 0) + hash(`${seed}/new/${x.key}`);
      const x = take(away.sort((a, b) => value(b) - value(a)));
      if (x && "why" in x) {
        push({ ...x, reason: `아직 안 가 본 동네, ${AREA_BY_ID[GALLERY_BY_ID[x.gid].area].name}` });
        continue;
      }
    }
    const x = slot === "gallery" ? (take(places) ?? take(shows)) : (take(shows) ?? take(places));
    if (!x) break;
    push(x);
  }
  return out;
}

export const areaProgress = (area: AreaId, visits: Visits) => {
  const list = galleriesIn(area);
  return { name: AREAS.find((a) => a.id === area)!.name, n: list.filter((g) => visits[g.id]).length, total: list.length };
};
