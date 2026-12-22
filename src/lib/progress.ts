// 방문 기록으로 계산하는 종합 점수 · 종합 레벨 · 지역 레벨 · 칭호 · 열린 얼굴
// 저장하지 않고 방문 기록에서 바로 구합니다 (기록이 곧 근거).
import { AREAS, type Area, type AreaId } from "@/data/areas";
import { FACES, type Face } from "@/data/faces";
import { galleriesIn, GALLERY_BY_ID } from "./galleries";
import type { Seen, Visits } from "./visits";

/** 점수표 — 화면의 '점수 받는 법'에도 그대로 보여 줍니다 */
export const POINTS = {
  visit: { pt: 10, label: "갤러리 방문", how: "갤러리 한 곳에 다녀올 때마다" },
  newArea: { pt: 20, label: "새 동네 첫 방문", how: "처음 가 보는 동네의 첫 갤러리" },
  show: { pt: 10, label: "본 전시", how: "전시마다 눈 표시 — 전시가 바뀌면 또" },
  tour: { pt: 15, label: "투어 데이", how: "하루에 세 곳 이상 다녀오면" },
} as const;

// ── 지역 레벨 ───────────────────────────────
export const AREA_LEVELS = [
  { lv: 0, name: "아직 0곳", bonus: 0 },
  { lv: 1, name: "첫 방문", bonus: 0 },
  { lv: 2, name: "단골", bonus: 30 },
  { lv: 3, name: "동네 고수", bonus: 60 },
  { lv: 4, name: "올클리어", bonus: 150 },
] as const;

/**
 * 레벨별로 필요한 갤러리 수 [첫 방문, 단골, 동네 고수, 올클리어]
 * 단골: 3곳 또는 1/4 이상 · 동네 고수: 절반 이상 · 올클리어: 전부.
 * 갤러리가 적은 동네(예: 성수 4곳)에서도 순서가 뒤집히지 않게 한 단계씩 벌려 둡니다.
 */
export function areaGoals(total: number): [number, number, number, number] {
  const regular = Math.max(2, Math.min(Math.max(3, Math.ceil(total / 4)), total - 2));
  const expert = Math.max(regular + 1, Math.ceil(total / 2));
  return [1, regular, expert, total];
}
function areaLv(n: number, total: number) {
  if (n >= total) return 4;
  return areaGoals(total).filter((goal) => n >= goal).length;
}

export type AreaProgress = { area: Area; n: number; total: number; lv: number; name: string; next: { name: string; need: number } | null };

// ── 종합 레벨 ───────────────────────────────
export const LEVELS = [
  { rank: 1, name: "아트루키", min: 0, line: "갤러리 문을 하나 열 때마다 칸이 하나씩 긁혀요." },
  { rank: 2, name: "아트뉴비", min: 60, line: "동네 하나를 천천히 걸어 봤어요. 다른 동네도 궁금하지 않나요?" },
  { rank: 3, name: "아트버디", min: 180, line: "주말마다 전시를 챙기는 사람이 되어 가요. 같이 갈 친구도 불러 보세요." },
  { rank: 4, name: "아트러버", min: 350, line: "하루에 몇 곳씩 도는 게 익숙해졌어요." },
  { rank: 5, name: "아트홀릭", min: 600, line: "전시 오픈 날짜를 달력에 적어 두는 사람이 됐어요." },
  { rank: 6, name: "아트덕후", min: 900, line: "서울의 미술 지도가 머릿속에 그려지기 시작했어요." },
  { rank: 7, name: "아트컬렉터", min: 1300, line: "본 전시가 쌓여 나만의 컬렉션이 됐어요." },
  { rank: 8, name: "아트마스터", min: 1800, line: "어느 동네에 뭐가 걸렸는지 먼저 알아요." },
  { rank: 9, name: "아트레전드", min: 2500, line: "갤러리에서 먼저 알아보는 얼굴이 됐어요." },
  { rank: 10, name: "아트신", min: 3400, line: "" },
] as const;

export type Progress = ReturnType<typeof computeProgress>;

export function computeProgress(visits: Visits, seen: Seen = {}) {
  const entries = Object.entries(visits).filter(([id]) => GALLERY_BY_ID[id]);

  const areas: AreaProgress[] = AREAS.map((area) => {
    const list = galleriesIn(area.id);
    const n = list.filter((g) => visits[g.id]).length;
    const lv = list.length ? areaLv(n, list.length) : 0;
    const goal = lv < 4 ? areaGoals(list.length)[lv] : null;
    return {
      area, n, total: list.length, lv, name: AREA_LEVELS[lv].name,
      next: goal ? { name: AREA_LEVELS[lv + 1].name, need: goal - n } : null,
    };
  }).filter((a) => a.total > 0);

  const shows = Object.keys(seen).filter((k) => GALLERY_BY_ID[k.split("|")[0]]).length;
  const perDay = new Map<string, number>();
  for (const [, d] of entries) perDay.set(d, (perDay.get(d) ?? 0) + 1);
  const tourDays = [...perDay.values()].filter((n) => n >= 3).length;
  const opened = areas.filter((a) => a.n > 0).length;
  const areaBonus = areas.reduce((s, a) => s + AREA_LEVELS.slice(0, a.lv + 1).reduce((t, l) => t + l.bonus, 0), 0);

  const breakdown = [
    { key: "visit", label: POINTS.visit.label, count: entries.length, pt: entries.length * POINTS.visit.pt },
    { key: "newArea", label: POINTS.newArea.label, count: opened, pt: opened * POINTS.newArea.pt },
    { key: "show", label: POINTS.show.label, count: shows, pt: shows * POINTS.show.pt },
    { key: "tour", label: POINTS.tour.label, count: tourDays, pt: tourDays * POINTS.tour.pt },
    { key: "areaLv", label: "동네 레벨 보너스", count: areas.filter((a) => a.lv >= 2).length, pt: areaBonus },
  ];
  const score = breakdown.reduce((s, b) => s + b.pt, 0);

  const level = [...LEVELS].reverse().find((l) => score >= l.min)!;
  const next = LEVELS.find((l) => l.rank === level.rank + 1) ?? null;
  const toNext = next ? (score - level.min) / (next.min - level.min) : 1;

  // 대표 동네: 레벨이 가장 높고, 같으면 더 많이 다닌 곳
  const home = [...areas].filter((a) => a.n > 0).sort((a, b) => b.lv - a.lv || b.n / b.total - a.n / a.total)[0] ?? null;
  // 최고 레벨은 동네 칭호나 설명 없이 이 한마디만
  const title = !next ? "아트신은 아트신" : home ? `${home.area.name} ${home.name}` : "아직 첫 동네를 고르는 중";

  const unlocked = (f: Face) =>
    f.unlock.kind === "start" ||
    (f.unlock.kind === "level" && level.rank >= f.unlock.rank) ||
    (f.unlock.kind === "area" && (areas.find((a) => a.area.id === (f.unlock as { area: AreaId }).area)?.lv ?? 0) >= 2) ||
    (f.unlock.kind === "seen" && shows >= f.unlock.n);
  const faces = FACES.map((f) => ({ ...f, open: unlocked(f) }));

  return { score, breakdown, level, next, toNext, areas, home, title, faces, visited: entries.length, shows };
}

/** 얼굴이 열리는 조건 문구 */
export function unlockText(f: Face) {
  if (f.unlock.kind === "start") return "처음부터";
  if (f.unlock.kind === "level") return `종합 Lv.${f.unlock.rank} ${LEVELS[f.unlock.rank - 1].name}`;
  if (f.unlock.kind === "seen") return `본 전시 ${f.unlock.n}개`;
  const a = AREAS.find((x) => x.id === (f.unlock as { area: AreaId }).area)!;
  return `${a.name} 단골`;
}

/** 지금 보여 줄 내 얼굴: 고른 얼굴이 열려 있으면 그것, 아니면 가장 최근에 열린 얼굴 */
export function myFace(pr: Progress, chosen: string | null): string {
  const open = pr.faces.filter((f) => f.open);
  if (chosen && open.some((f) => f.id === chosen)) return chosen;
  return (open.find((f) => f.unlock.kind === "level" && f.unlock.rank === pr.level.rank) ?? open.find((f) => f.id === "duchess") ?? pr.faces[0]).id;
}
