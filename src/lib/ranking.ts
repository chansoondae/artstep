// 2026 랭킹. 본 전시('봤어요')와 다녀온 갤러리(발자국) 두 기록으로 계산하고, 나와 다른 사람이 같은 기준을 씀
// 지금은 예시 이용자(demoPeople)와 비교. 서버가 생기면 demoRunners() 자리에 실제 이용자 기록을 넣으면 됨
import { AREAS, type AreaId } from "@/data/areas";
import { DEMO_PEOPLE, type DemoPerson } from "@/data/demoPeople";
import { yearShowsOf } from "./exhibitions";
import { GALLERIES, GALLERY_BY_ID } from "./galleries";
import { DEFAULT_LOOK, type Look } from "./look";
import { computeProgress } from "./progress";
import { seenKey } from "./visits";

export type Runner = Look & { nick: string; face: string | null; level: string; /** 올해 본 전시: 갤러리id|전시 제목 */ seen: string[]; /** 올해 다녀온 갤러리 id (전시를 본 갤러리 포함) */ visited: string[]; me?: boolean };

export const CATEGORIES = [
  { id: "shows", name: "전시왕", unit: "개", desc: "올해 본 전시가 많은 순" },
  { id: "galleries", name: "갤러리왕", unit: "곳", desc: "올해 다녀온 갤러리가 많은 순" },
  { id: "area", name: "동네 고수", unit: "곳", desc: "이 동네에서 다녀온 갤러리가 많은 순" },
  { id: "loyal", name: "한 우물", unit: "개", desc: "한 갤러리에서 본 전시가 많은 순" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const galleryOf = (key: string) => key.slice(0, key.indexOf("|"));

/** 올해 전시의 기록 키 전부 (하루에 한 번만 계산) */
let cached: { today: string; keys: Set<string> } | null = null;
export function yearKeys(today: string): Set<string> {
  if (cached?.today !== today) cached = { today, keys: new Set(GALLERIES.flatMap((g) => yearShowsOf(g.id, today).map((e) => seenKey(g.id, e.title)))) };
  return cached.keys;
}

function count({ seen, visited }: Runner, category: CategoryId, area: AreaId): { value: number; note?: string } {
  if (category === "shows") return { value: seen.length };
  if (category === "galleries") return { value: visited.length };
  if (category === "area") return { value: visited.filter((id) => GALLERY_BY_ID[id]?.area === area).length };
  const per = new Map<string, number>();
  for (const k of seen) per.set(galleryOf(k), (per.get(galleryOf(k)) ?? 0) + 1);
  const top = [...per].sort((a, b) => b[1] - a[1])[0];
  return top ? { value: top[1], note: GALLERY_BY_ID[top[0]].name } : { value: 0 };
}

export type Ranked = Runner & { rank: number; value: number; note?: string };

/** 많은 순. 같은 수면 같은 순위 (1, 2, 2, 4). 기록이 없는 사람은 뺌 */
export function rank(runners: Runner[], category: CategoryId, area: AreaId): Ranked[] {
  const list = runners
    .map((r) => ({ ...r, ...count(r, category, area) }))
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value || Number(Boolean(b.me)) - Number(Boolean(a.me)) || a.nick.localeCompare(b.nick, "ko"));
  return list.map((r) => ({ ...r, rank: list.findIndex((x) => x.value === r.value) + 1 }));
}

/** 문자열마다 늘 같은 0~1 값 */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 예시 이용자: 실제 올해 전시 중에서 자주 가는 동네 위주로 본 전시를 정해 둠 (새로고침해도 같음) */
export const demoRunners = (today: string): Runner[] => build(DEMO_PEOPLE, today);

/** 내 기록이 아직 없을 때 화면에 보여 줄 '예시 나' (10위 밖) */
export const sampleMe = (today: string): Runner => build([{ ...DEFAULT_LOOK, nick: "예시 나", face: "duchess", shows: 20, areas: ["samcheong", "hannam"] }], today)[0];

function build(people: DemoPerson[], today: string): Runner[] {
  const keys = [...yearKeys(today)];
  return people.map(({ shows, areas, loyal, ...p }) => {
    const mine = GALLERIES.filter((g) => areas.includes(g.area)).map((g) => ({ g, n: yearShowsOf(g.id, today).length }));
    const favorite = loyal ? mine.filter((x) => x.n >= 4 && x.n <= 15).sort((a, b) => hash(p.nick + b.g.id) - hash(p.nick + a.g.id))[0]?.g.id : null;
    const seen = keys
      .map((k) => {
        const id = galleryOf(k);
        const weight = id === favorite ? 30 : areas.includes(GALLERY_BY_ID[id].area) ? 5 : 1;
        return { k, s: hash(p.nick + k) ** (1 / weight) };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, shows)
      .map((x) => x.k);
    // 전시는 표시하지 않고 발자국만 남긴 갤러리도 조금씩 (사람마다 0~60%)
    const from = new Set(seen.map(galleryOf));
    const extra = GALLERIES.filter((g) => !from.has(g.id))
      .map((g) => ({ id: g.id, s: hash(`${p.nick}/${g.id}`) ** (1 / (areas.includes(g.area) ? 5 : 1)) }))
      .sort((a, b) => b.s - a.s)
      .slice(0, Math.round(from.size * hash(`${p.nick}/extra`) * 0.6));
    const visited = [...from, ...extra.map((x) => x.id)];
    const visits = Object.fromEntries(visited.map((id) => [id, `day-${id}`])); // 날짜가 겹치지 않게 (투어 데이 점수 제외)
    const { level } = computeProgress(visits, Object.fromEntries(seen.map((k) => [k, today])));
    return { ...p, seen, visited, level: `Lv.${level.rank} ${level.name}` };
  });
}

/** 랭킹에서 고를 수 있는 동네 */
export const RANK_AREAS = AREAS.filter((a) => GALLERIES.some((g) => g.area === a.id));
