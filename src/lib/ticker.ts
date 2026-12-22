// 홈 상단 "지금 본 사람들" 띠 — 예시 데이터 (서버에서만 계산)
// ⚠ 닉네임은 모두 지어낸 예시. 실제 회원 닉네임·체크인은 동의를 받은 뒤 서버 데이터로 바꿀 것.
import { AREAS } from "@/data/areas";
import { DEMO_PEOPLE } from "@/data/demoPeople";
import { exhibitionsOf, EXHIBITIONS_CHECKED_ON } from "./exhibitions";
import { galleriesIn } from "./galleries";
import type { Look } from "./look";

export type TickerItem = Look & {
  nick: string;
  face: string;
  title: string;
  gallery: string;
  href: string;
  ago: string;
  /** 전시 끝나는 날: 지나면 띠에서 빠짐 */
  end: string;
};

const AGO = ["방금", "1분 전", "3분 전", "6분 전", "9분 전", "14분 전", "21분 전", "28분 전", "35분 전", "47분 전", "1시간 전", "1시간 전"];

/** 동네마다 돌아가며 지금 하는 전시를 하나씩 — 같은 날엔 같은 목록 */
export function demoTicker(today = EXHIBITIONS_CHECKED_ON): TickerItem[] {
  const pools = AREAS.map((a) =>
    galleriesIn(a.id).flatMap((g) =>
      exhibitionsOf(g.id, today)
        .filter((e) => !e.start || e.start <= today)
        .map((e) => ({ title: e.title, end: e.end, gallery: g.name, href: `/gallery/${g.id}` })),
    ),
  ).filter((p) => p.length);
  const seed = [...today].reduce((s, c) => s + c.charCodeAt(0), 0);
  const picks: { title: string; end: string; gallery: string; href: string }[] = [];
  for (let i = 0; picks.length < AGO.length && i < 200; i++) {
    const pool = pools[i % pools.length];
    const e = pool[(seed + i * 7) % pool.length];
    if (!picks.some((p) => p.title === e.title)) picks.push(e);
  }
  return picks.map((e, i) => {
    const { nick, face, shape, frame, tag } = DEMO_PEOPLE[i];
    return { nick, face, shape, frame, tag, ...e, ago: AGO[i] };
  });
}
