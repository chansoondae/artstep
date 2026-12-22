// ⚠ 모두 지어낸 예시 이용자 (홈 '지금 본 사람들' 띠와 랭킹). 실제 회원 데이터가 생기면 이 파일을 통째로 뺄 것
import type { Look } from "@/lib/look";
import type { AreaId } from "./areas";

export type DemoPerson = Look & {
  nick: string;
  face: string;
  /** 올해 본 전시 수 */
  shows: number;
  /** 자주 가는 동네 */
  areas: AreaId[];
  /** 한 갤러리를 특히 자주 가는 사람인지 */
  loyal?: boolean;
};

export const DEMO_PEOPLE: DemoPerson[] = [
  { nick: "늦은산책", face: "irene", shape: "circle", frame: "gold", tag: "butter", shows: 87, areas: ["samcheong", "seochon"] },
  { nick: "모란디러버", face: "pearl", shape: "arch", frame: "silver", tag: "paper", shows: 64, areas: ["hannam"] },
  { nick: "삼청새벽", face: "roulin", shape: "squircle", frame: "ink", tag: "ink", shows: 71, areas: ["samcheong"], loyal: true },
  { nick: "붓꽃", face: "ophelia", shape: "circle", frame: "lilac", tag: "rose", shows: 38, areas: ["seongbuk", "pyeongchang"] },
  { nick: "mellow", face: "cavalier", shape: "circle", frame: "accent", tag: "accent", shows: 52, areas: ["seongsu", "cheongdam"] },
  { nick: "한남바람", face: "matisse", shape: "arch", frame: "olive", tag: "mint", shows: 58, areas: ["hannam"], loyal: true },
  { nick: "노을한잔", face: "michelangelo", shape: "squircle", frame: "terracotta", tag: "butter", shows: 24, areas: ["insadong"] },
  { nick: "서촌고양이", face: "innocence", shape: "circle", frame: "level", tag: "sky", shows: 46, areas: ["seochon"] },
  { nick: "도슨트지망생", face: "durer", shape: "squircle", frame: "indigo", tag: "sky", shows: 112, areas: [] },
  { nick: "쿠키앤크림", face: "fifer", shape: "arch", frame: "gold", tag: "paper", shows: 13, areas: ["songpa"] },
  { nick: "빛의조각", face: "adele", shape: "circle", frame: "gold", tag: "ink", shows: 76, areas: ["cheongdam", "gangnam"] },
  { nick: "주말갤러리", face: "madameroulin", shape: "squircle", frame: "accent", tag: "rose", shows: 33, areas: ["insadong", "samcheong"] },
  { nick: "을지로3가", face: "vangogh", shape: "squircle", frame: "ink", tag: "paper", shows: 41, areas: ["insadong"], loyal: true },
  { nick: "평창동언덕", face: "cassatt", shape: "arch", frame: "olive", tag: "sky", shows: 29, areas: ["pyeongchang"], loyal: true },
  { nick: "점심시간", face: "duchess", shape: "circle", frame: "silver", tag: "mint", shows: 19, areas: ["gangnam"] },
  { nick: "종이배", face: "venus", shape: "squircle", frame: "indigo", tag: "butter", shows: 8, areas: ["seongbuk"] },
  { nick: "noir", face: "madamex", shape: "arch", frame: "ink", tag: "ink", shows: 67, areas: ["cheongdam", "hannam"] },
  { nick: "석촌호수", face: "white", shape: "arch", frame: "lilac", tag: "mint", shows: 27, areas: ["songpa"], loyal: true },
  { nick: "퇴근길전시", face: "rembrandt", shape: "squircle", frame: "terracotta", tag: "paper", shows: 22, areas: ["seochon", "insadong"] },
  { nick: "초록의자", face: "recamier", shape: "circle", frame: "olive", tag: "mint", shows: 16, areas: ["seongsu"] },
  { nick: "예당단골", face: "lebrun", shape: "arch", frame: "accent", tag: "rose", shows: 49, areas: ["gangnam"], loyal: true },
  { nick: "하루한점", face: "monalisa", shape: "circle", frame: "gold", tag: "sky", shows: 95, areas: ["samcheong", "hannam"] },
  { nick: "봄날의곰", face: "bacchus", shape: "squircle", frame: "level", tag: "butter", shows: 5, areas: ["seochon"] },
  { nick: "첫전시", face: "turban", shape: "circle", frame: "level", tag: "paper", shows: 2, areas: ["hannam"] },
];
