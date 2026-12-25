// ⚠ 지어낸 이용자 80명의 방문 기록 (피드 프로토타입용). 실제 기록이 생기면 이 파일을 뺄 것
// 갤러리마다 '숨은 성향'을 임의로 정하고, 사람은 좋아하는 성향·자주 가는 동네·유명한 곳 위주로 다녔다고 가정합니다.
// 성향은 실제 갤러리의 특징과 아무 관련이 없습니다. eval-feed.mjs 도 쓰므로 값을 import 하지 말 것
type DemoPlace = { id: string; area: string };

export const DEMO_COUNT = 80;
const STYLES = 5;

export function demoVisits(places: DemoPlace[], famous: readonly string[], rnd: (s: string) => number, count = DEMO_COUNT): string[][] {
  const areas = [...new Set(places.map((p) => p.area))];
  const pick = (s: string, n: number) => Math.floor(rnd(s) * n);
  return Array.from({ length: count }, (_, u) => {
    const styles = [pick(`${u}/style1`, STYLES), pick(`${u}/style2`, STYLES)];
    const home = [areas[pick(`${u}/area1`, areas.length)], areas[pick(`${u}/area2`, areas.length)]];
    const n = Math.round(4 + 146 * rnd(`${u}/n`) ** 3); // 대부분 적게, 몇 명만 아주 많이
    return places
      .map((p) => {
        const fame = famous.includes(p.id) ? 40 : 0.3 + 3 * rnd(`fame/${p.id}`) ** 4;
        const w = fame * (styles.includes(pick(`style/${p.id}`, STYLES)) ? 7 : 1) * (home.includes(p.area) ? 4 : 1);
        return { id: p.id, s: rnd(`${u}/${p.id}`) ** (1 / w) };
      })
      .sort((a, b) => b.s - a.s)
      .slice(0, n)
      .map((x) => x.id);
  });
}
