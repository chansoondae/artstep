// 오늘의 코스: 지금 출발해서 걸어서 볼 수 있는 갤러리를 순서대로 고름
//
// 매번 "가치 ÷ 걸리는 시간(걷기 + 관람)"이 가장 큰 곳을 다음 목적지로 고르는 탐욕 방식입니다.
//  - 가치: 아직 안 가 본 곳, 지금 하는 전시, 7일 안에 끝나는 전시일수록 높음
//  - 도착 시각에 문을 닫았거나 볼 시간이 부족하면 제외 (운영시간을 모르면 감점하고 화~일요일 낮에만)
//  - 고른 뒤에는 가장 덜 걷는 순서로 다시 정렬
//  - 지금 갈 수 있는 곳이 모자라면 다음 날 11시 출발로 다시 계산
import { closingIn, onViewNow } from "./exhibitions";
import { distanceKm, type Gallery } from "./galleries";
import { minutesOpenFrom } from "./hours";
import { seenKey, type Seen, type Visits } from "./visits";

type Pos = { lat: number; lng: number };
export type CourseStop = { g: Gallery; walk: number; arrive: number; show: string | null; closing: number | null; hoursKnown: boolean };
export type Course = {
  /** 오늘부터 며칠 뒤 (0 = 오늘) */
  dayOffset: number;
  /** 출발 시각, 그날 0시부터 분 */
  start: number;
  stops: CourseStop[];
  walkTotal: number;
};

export const COURSE_STOPS = 4;
const STAY = 30; // 한 곳에서 보는 시간(분)
const MIN_VIEW = 25; // 도착 후 적어도 이만큼은 열려 있어야 함
const MAX_WALK = 25; // 한 번에 걷는 한도(분)
const ENOUGH = 3; // 투어 데이(하루 3곳)가 되는 수
const walkMinutes = (a: Pos, b: Pos) => Math.max(1, Math.round((distanceKm(a, b) * 1.3 * 60) / 4.2)); // 직선거리 × 1.3, 시속 4.2km

const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);

/** 도착했을 때 볼 수 있는 시간(분). 갈 수 없으면 0, 운영시간을 모르지만 가 볼 만하면 null */
function viewable(g: Gallery, dayBase: number, arrive: number): number | null {
  const left = minutesOpenFrom(g, dayBase + arrive);
  // 운영시간을 모르는 곳은 갤러리가 보통 여는 때(월요일 빼고 11시~17시 반)에만
  if (left === null) return dayBase === 1440 || arrive < 11 * 60 || arrive > 17.5 * 60 ? 0 : null;
  return left < MIN_VIEW ? 0 : left;
}

/** 고른 곳들을 가장 덜 걷는 순서로 다시 놓음 (4곳이면 24가지 모두 비교). 문 여는 시간은 그대로 지킴 */
function shortest(origin: Pos, stops: CourseStop[], dayBase: number, start: number): CourseStop[] {
  let best = stops;
  let bestWalk = stops.reduce((s, x) => s + x.walk, 0);
  const visit = (done: CourseStop[], rest: CourseStop[], at: Pos, clock: number, walked: number) => {
    if (walked >= bestWalk) return;
    if (!rest.length) {
      best = done;
      bestWalk = walked;
      return;
    }
    for (const s of rest) {
      const walk = walkMinutes(at, s.g);
      const arrive = clock + walk;
      if (walk > MAX_WALK || viewable(s.g, dayBase, arrive) === 0) continue;
      visit([...done, { ...s, walk, arrive }], rest.filter((x) => x !== s), s.g, arrive + STAY, walked + walk);
    }
  };
  visit([], stops, origin, start, 0);
  return best;
}

type Input = { origin: Pos; galleries: Gallery[]; visits: Visits; seen: Seen; today: string; now: { day: number; minutes: number } };

function build({ origin, galleries, visits, seen, today, now }: Input, dayOffset: number, start: number): Course {
  const date = addDays(today, dayOffset);
  const dayBase = ((now.day + dayOffset) % 7) * 1440;
  const pool = galleries.flatMap((g) => {
    if (g.status === "CLOSED_TEMPORARILY") return [];
    const shows = onViewNow(g.id, date);
    const fresh = shows.find((e) => !seen[seenKey(g.id, e.title)]);
    if (visits[g.id] && !fresh) return []; // 다녀왔고 새 전시도 없음
    const closing = fresh && fresh === shows[0] ? closingIn(g.id, date) : null;
    const value = 1 + (visits[g.id] ? 0 : 2) + (fresh ? 2 : 0) + (closing !== null ? 1.5 : 0);
    return [{ g, value, show: fresh?.title ?? null, closing }];
  });

  const stops: CourseStop[] = [];
  let at: Pos = origin;
  let clock = start;
  while (stops.length < COURSE_STOPS) {
    let best: { stop: CourseStop; score: number } | null = null;
    for (const c of pool) {
      if (stops.some((s) => s.g.id === c.g.id)) continue;
      const walk = walkMinutes(at, c.g);
      if (walk > MAX_WALK) continue;
      const left = viewable(c.g, dayBase, clock + walk);
      if (left === 0) continue;
      const score = (c.value - (left === null ? 1 : 0)) / (walk + STAY);
      if (!best || score > best.score)
        best = { score, stop: { g: c.g, walk, arrive: clock + walk, show: c.show, closing: c.closing, hoursKnown: left !== null } };
    }
    if (!best) break;
    stops.push(best.stop);
    at = best.stop.g;
    clock = best.stop.arrive + STAY;
  }
  const ordered = shortest(origin, stops, dayBase, start);
  return { dayOffset, start, stops: ordered, walkTotal: ordered.reduce((s, x) => s + x.walk, 0) };
}

export function planCourse(input: Input): Course | null {
  const { minutes } = input.now;
  const tries: [number, number][] = [];
  // 이른 아침이면 오늘 11시, 저녁 7시가 넘었으면 내일부터 (운영시간을 모르는 곳만으로 밤 코스를 짜지 않도록)
  if (minutes < 19 * 60) tries.push([0, Math.max(minutes < 10 * 60 ? 11 * 60 : minutes, 0)]);
  for (let d = 1; d <= 4; d++) tries.push([d, 11 * 60]);
  let best: Course | null = null;
  for (const [d, s] of tries) {
    const c = build(input, d, s);
    if (c.stops.length >= ENOUGH) return c;
    if (c.stops.length > (best?.stops.length ?? 0)) best = c;
  }
  return best;
}

/** 카카오맵 도보 길찾기 (출발지 + 경유지 최대 5곳 + 도착지) */
export function courseUrl(c: Course, origin: Pos & { name: string }) {
  const pt = (name: string, p: Pos) => `${encodeURIComponent(name.replace(/[,/]/g, " "))},${p.lat},${p.lng}`;
  return `https://map.kakao.com/link/by/walk/${[pt(origin.name, origin), ...c.stops.map((s) => pt(s.g.name, s.g))].join("/")}`;
}

export const fmtClock = (m: number) => `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, "0")}`;
