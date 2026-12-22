import data from "@/data/exhibitions.json";

export type Exhibition = {
  title: string;
  artist: string | null;
  /** 큰 기관 안의 전시장 (예: 한가람디자인미술관) */
  venue?: string | null;
  start: string | null;
  end: string;
  image: string | null;
  imageSource: string | null;
  url: string;
};

const OFFICIAL = data.byGallery as Record<string, Exhibition[]>;

/** 같은 전시인지: 글자만 남겨 한쪽이 다른 쪽을 품으면 (같은 기간에 여러 전시가 열리는 곳이 많아 기간은 보지 않음) */
const norm = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
export const sameShow = (a: { title: string }, b: { title: string }) => {
  const x = norm(a.title), y = norm(b.title);
  if (!x || !y) return false;
  // 두 글자 이하 제목('사유', '병풍')은 다른 제목에 우연히 들어가기 쉬워 똑같을 때만
  if (Math.min(x.length, y.length) <= 2) return x === y;
  return x.includes(y) || y.includes(x);
};

/** 공식 페이지에서 고른 현재 전시 + 2026 이력에서 찾은 아직 안 끝난 전시 (중복 제외). 이력은 아래에서 import */
let merged: Record<string, Exhibition[]> | null = null;
function byGallery(): Record<string, Exhibition[]> {
  if (merged) return merged;
  const out: Record<string, Exhibition[]> = {};
  for (const [gid, list] of Object.entries(OFFICIAL)) out[gid] = [...list];
  for (const [gid, list] of Object.entries(history.byGallery as Record<string, PastExhibition[]>)) {
    for (const h of list) {
      if (h.end < EXHIBITIONS_CHECKED_ON) continue;
      const cur = (out[gid] ??= []);
      if (cur.some((e) => sameShow(e, h))) continue;
      cur.push({ title: h.title, artist: h.artist, venue: h.venue ?? null, start: h.start, end: h.end, image: null, imageSource: null, url: h.url ?? "" });
    }
  }
  return (merged = out);
}
export const EXHIBITIONS_CHECKED_ON = data.checkedOn;

/** 서울 기준 오늘 (YYYY-MM-DD). 렌더 중에는 부르지 말 것 (useSeoulToday 사용) */
export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
}

const started = (e: { start: string | null }, today: string) => !e.start || e.start <= today;

/** 아직 끝나지 않은 전시 (열려 있는 것 먼저, 그다음 끝나는 날짜 순). today 기본값은 확인일 (정적 렌더용) */
export function exhibitionsOf(galleryId: string, today = EXHIBITIONS_CHECKED_ON): Exhibition[] {
  return (byGallery()[galleryId] ?? [])
    .filter((e) => e.end >= today)
    .sort((a, b) => Number(started(b, today)) - Number(started(a, today)) || a.end.localeCompare(b.end));
}

/** 오늘 실제로 볼 수 있는 전시 */
export const onViewNow = (galleryId: string, today: string) => exhibitionsOf(galleryId, today).filter((e) => started(e, today));

/** 링크 글: 전시 정보 사이트로 가는 링크를 '공식 페이지'라고 부르지 않기 */
export const linkLabel = (url: string) =>
  /newmdtimes\.com|art-map\.co\.kr|culture\.seoul\.go\.kr|seoulartradar\.com/.test(url) ? "전시 정보에서 자세히" : "공식 페이지에서 자세히";

export function fmtRange(e: { start: string | null; end: string }) {
  const f = (s: string) => s.replaceAll("-", ".");
  if (!e.start) return `~ ${f(e.end)}`;
  const [sy] = e.start.split("-");
  const [ey] = e.end.split("-");
  return `${f(e.start)} – ${sy === ey ? f(e.end).slice(5) : f(e.end)}`;
}

/** 그날 열려 있던 전시 (방문 점수용) */
export function onViewAt(galleryId: string, date: string): Exhibition[] {
  return (byGallery()[galleryId] ?? []).filter((e) => (!e.start || e.start <= date) && date <= e.end);
}

// ── 전시 상세 (scripts/build_exhibition_details.py 가 만듦) ──
import details from "@/data/exhibition-details.json";

export type ExhibitionDetail = {
  /** 소개 문단 (공식 페이지에서 고른 것) */
  intro: string[];
  lang: "ko" | "en";
  /** 작품·전경 이미지 */
  works: { src: string; cap: string }[];
};
const DETAILS = details as Record<string, ExhibitionDetail>;
// 같은 링크를 여러 전시가 쓰면 "링크#제목" 으로 저장됨
export const detailOf = (e: Exhibition): ExhibitionDetail | null => DETAILS[`${e.url}#${e.title}`] ?? DETAILS[e.url] ?? null;

/** D-day 표시: 시작 전 / 오늘 마감 / n일 남음 */
export function dday(e: Exhibition, today: string): { label: string; urgent: boolean } {
  const day = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
  if (e.start && e.start > today) {
    const n = Math.round((day(e.start) - day(today)) / 864e5);
    return { label: n === 1 ? "내일 시작" : `${n}일 뒤 시작`, urgent: false };
  }
  const n = Math.round((day(e.end) - day(today)) / 864e5);
  if (n <= 0) return { label: "오늘 마감", urgent: true };
  return { label: `${n}일 남음`, urgent: n <= 7 };
}

/** 오늘 열려 있는 전시 중 가장 먼저 끝나는 것이 7일 안이면 남은 날 수 (0 = 오늘 마감), 아니면 null */
export function closingIn(galleryId: string, today: string, within = 7): number | null {
  const open = onViewNow(galleryId, today);
  if (!open.length) return null;
  const left = Math.round((Date.parse(open[0].end) - Date.parse(today)) / 864e5);
  return left <= within ? left : null;
}
export const closingLabel = (left: number) => (left === 0 ? "오늘 마감" : `마감 D-${left}`);

// ── 2026 전시 이력 (scripts/build_history.py 가 만듦) ──
import history from "@/data/history-2026.json";

export type PastExhibition = { title: string; artist: string | null; venue?: string | null; start: string | null; end: string; url: string | null; source: string };
const HISTORY = history.byGallery as Record<string, PastExhibition[]>;
export const HISTORY_YEAR = history.year;

/** 올해 이미 끝난 전시 (최근에 끝난 것부터). 지금 하는 전시는 exhibitionsOf 에 */
export function pastOf(galleryId: string, today: string): PastExhibition[] {
  // 현재 전시로 실렸다가 끝난 것도 이어서 보여 줌. '봤어요'가 제목으로 저장되므로 같은 전시면 그 제목을 유지
  const ended: PastExhibition[] = (byGallery()[galleryId] ?? [])
    .filter((e) => e.end < today && e.end >= `${HISTORY_YEAR}-01-01`)
    .map((e) => ({ title: e.title, artist: e.artist, venue: e.venue, start: e.start, end: e.end, url: e.url || null, source: "official" }));
  const known = byGallery()[galleryId] ?? [];
  const rest = (HISTORY[galleryId] ?? []).filter((h) => h.end < today && !known.some((e) => e.end === h.end && sameShow(e, h)));
  return [...ended, ...rest].sort((a, b) => b.end.localeCompare(a.end));
}

/** 올해 열렸거나 열리고 있는 전시 (아직 시작 안 한 것은 뺌) — '몇 개 중 몇 개 봤니'의 분모 */
export const yearShowsOf = (galleryId: string, today: string): { title: string }[] => [
  ...onViewNow(galleryId, today).filter((e) => !e.start || e.start <= `${HISTORY_YEAR}-12-31`),
  ...pastOf(galleryId, today).filter((e) => e.end >= `${HISTORY_YEAR}-01-01`),
];

/** 관리 화면용: 기간과 상관없이 전부 */
export const allExhibitionsOf = (galleryId: string): Exhibition[] => byGallery()[galleryId] ?? [];
export const historyOf = (galleryId: string): PastExhibition[] => HISTORY[galleryId] ?? [];
export const HISTORY_CHECKED_ON = history.checkedOn;
