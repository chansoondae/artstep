// 대표 얼굴: 명화 속 인물의 얼굴 (public/faces, 출처는 face-credits.json · 모두 퍼블릭 도메인)
import type { AreaId } from "./areas";

export type Face = {
  id: string;
  /** 짧은 이름 (목록·알림) */
  name: string;
  /** 작품 제목 */
  work: string;
  /** 화가, 연도 */
  by: string;
  /** 처음부터 / 종합 레벨 n 달성 / 지역 '단골' 달성 / 본 전시(눈 표시) n개 */
  unlock: { kind: "start" } | { kind: "level"; rank: number } | { kind: "area"; area: AreaId } | { kind: "seen"; n: number };
  /** 이 동네(레벨)와 이어지는 이유 */
  why: string;
};

export const FACES: Face[] = [
  // 처음부터: 가볍고 재미있는 얼굴
  { id: "duchess", name: "못생긴 공작부인", work: "늙은 여인 (못생긴 공작부인)", by: "마시스, 1513년경", unlock: { kind: "start" }, why: "못생겨도 당당하게, 첫걸음" },
  { id: "roulin", name: "우체부 룰랭", work: "우체부 조제프 룰랭 (반스 재단)", by: "반 고흐, 1889", unlock: { kind: "start" }, why: "첫 소식을 전하러 나서는 길" },
  { id: "fifer", name: "피리 부는 소년", work: "피리 부는 소년", by: "마네, 1866", unlock: { kind: "start" }, why: "출발 신호를 부는 소년" },
  { id: "irene", name: "꼬마 이렌", work: "이렌 캉 당베르", by: "르누아르, 1880", unlock: { kind: "start" }, why: "처음 집 밖으로 나선 산책" },
  { id: "innocence", name: "순수의 시대", work: "순수의 시대", by: "레이놀즈, 1788년경", unlock: { kind: "start" }, why: "처음 그림을 보는 아이의 옆얼굴" },

  // 동네 단골: 동네 성격과 어울리는 얼굴
  { id: "madameroulin", name: "룰랭 부인", work: "룰랭 부인", by: "반 고흐, 1889", unlock: { kind: "area", area: "samcheong" }, why: "꽃무늬 벽 앞에 앉아 쉬어 가는 북촌의 오후" },
  { id: "ophelia", name: "오필리아", work: "오필리아", by: "밀레이, 1851–52", unlock: { kind: "area", area: "seochon" }, why: "수성동 계곡 물소리가 들리는 골목" },
  { id: "durer", name: "뒤러", work: "1500년의 자화상", by: "뒤러, 1500", unlock: { kind: "area", area: "insadong" }, why: "판화가가 걷던 인쇄 골목" },
  { id: "judith", name: "유디트", work: "홀로페르네스의 목을 베는 유디트 (우피치 미술관)", by: "젠틸레스키, 1620년경", unlock: { kind: "area", area: "pyeongchang" }, why: "산자락 너머, 단호한 한 걸음" },
  { id: "madamex", name: "마담 X", work: "마담 X", by: "사전트, 1884", unlock: { kind: "area", area: "seongbuk" }, why: "성북동 저택의 우아한 옆모습" },
  { id: "matisse", name: "마티스 부인", work: "마티스 부인의 초상 (초록 줄무늬)", by: "마티스, 1905", unlock: { kind: "area", area: "hannam" }, why: "세계의 화랑이 모인 언덕의 대담한 색" },
  // ⚠ 저작권 보호 중(워홀 재단, 2057년까지). 개인 확인용 — 공개 전 교체
  { id: "marilyn", name: "마릴린", work: "오렌지 마릴린", by: "앤디 워홀, 1962", unlock: { kind: "area", area: "seongsu" }, why: "워홀의 팩토리처럼, 공장 골목의 팝" },
  { id: "adele", name: "아델레", work: "아델레 블로흐바우어의 초상 I", by: "클림트, 1907", unlock: { kind: "area", area: "cheongdam" }, why: "금빛으로 반짝이는 명품 거리" },
  { id: "schiele", name: "실레", work: "꽈리가 있는 자화상", by: "에곤 실레, 1912", unlock: { kind: "area", area: "gangnam" }, why: "빌딩 숲 사이 날 선 시선" },
  { id: "venus", name: "비너스", work: "비너스의 탄생", by: "보티첼리, 1485년경", unlock: { kind: "area", area: "songpa" }, why: "호숫가에서 태어난 얼굴" },
  { id: "vangogh", name: "고흐", work: "자화상 (오르세 미술관)", by: "반 고흐, 1889", unlock: { kind: "area", area: "etc" }, why: "어디든 걸어가 그리는 사람" },

  // 종합 레벨: 올라갈수록 더 유명한 명화 (Lv.2 ~ Lv.10)
  { id: "cavalier", name: "웃는 기사", work: "웃는 기사", by: "프란스 할스, 1624", unlock: { kind: "level", rank: 2 }, why: "아트뉴비가 되면 — 전시장 앞에서 짓는 여유로운 미소" },
  { id: "lebrun", name: "비제 르브룅", work: "밀짚모자를 쓴 자화상", by: "비제 르브룅, 1782년 이후", unlock: { kind: "level", rank: 3 }, why: "아트버디가 되면 — 붓과 팔레트를 들고 함께 나서는 친구" },
  { id: "white", name: "공주", work: "흰 드레스의 마르가리타 공주 (빈 미술사박물관)", by: "벨라스케스, 1656년경", unlock: { kind: "level", rank: 4 }, why: "아트러버가 되면 — 모두의 눈길을 받는 궁정의 주인공" },
  { id: "rembrandt", name: "렘브란트", work: "자화상 (워싱턴 내셔널 갤러리)", by: "렘브란트, 1659", unlock: { kind: "level", rank: 5 }, why: "아트홀릭이 되면 — 빛과 어둠을 읽는 눈" },
  // ⚠ 저작권 보호 중(프리다 칼로, 2054년까지). 개인 확인용 — 공개 전 교체
  { id: "frida", name: "프리다", work: "가시 목걸이와 벌새가 있는 자화상", by: "프리다 칼로, 1940", unlock: { kind: "level", rank: 6 }, why: "아트덕후가 되면 — 좋아하는 것에 흔들림 없는 눈빛" },
  { id: "michelangelo", name: "미켈란젤로", work: "최후의 심판 (살가죽에 그린 자화상, 시스티나 성당)", by: "미켈란젤로, 1536–41", unlock: { kind: "level", rank: 7 }, why: "아트컬렉터가 되면 — 껍데기만 남도록 그린 사람" },
  { id: "scream", name: "절규", work: "절규 (노르웨이 국립미술관)", by: "뭉크, 1893", unlock: { kind: "level", rank: 8 }, why: "아트마스터가 되면 — 너무 좋아서 소리 질러" },
  { id: "pearl", name: "진주 귀고리 소녀", work: "진주 귀고리를 한 소녀", by: "페르메이르, 1665년경", unlock: { kind: "level", rank: 9 }, why: "아트레전드가 되면 — 누구나 돌아보는 얼굴" },
  { id: "monalisa", name: "모나리자", work: "모나리자", by: "다 빈치, 1503–19", unlock: { kind: "level", rank: 10 }, why: "아트신이 되면 — 모두가 보러 오는 단 한 사람" },

  // 본 전시: 전시마다 '봤어요' 눈 표시를 모을수록 (여기도 뒤로 갈수록 더 유명한 얼굴)
  { id: "cassatt", name: "안락의자 소녀", work: "파란 안락의자의 소녀", by: "메리 카사트, 1878", unlock: { kind: "seen", n: 3 }, why: "전시 세 개 — 이제 좀 쉬어 가도 돼요" },
  { id: "parasol", name: "양산 쓴 여인", work: "양산을 쓴 여인 (모네 부인과 아들, 워싱턴 내셔널 갤러리)", by: "모네, 1875", unlock: { kind: "seen", n: 5 }, why: "전시 다섯 개, 바람 부는 언덕으로 나선 산책" },
  { id: "recamier", name: "레카미에 부인", work: "레카미에 부인", by: "다비드, 1800", unlock: { kind: "seen", n: 7 }, why: "전시 일곱 개, 살롱의 주인처럼" },
  { id: "lippi", name: "리피의 성모", work: "성모자와 두 천사 (리피나, 우피치 미술관)", by: "필리포 리피, 1465년경", unlock: { kind: "seen", n: 10 }, why: "전시 열 개, 우피치 입장권 속 그 얼굴" },
  { id: "turban", name: "붉은 터번", work: "붉은 터번을 쓴 남자", by: "얀 반 에이크, 1433", unlock: { kind: "seen", n: 15 }, why: "전시 열다섯 개, 꼼꼼한 관찰자의 눈" },
  { id: "ferronniere", name: "페로니에르", work: "라 벨 페로니에르 (루브르 박물관)", by: "다 빈치, 1490년대", unlock: { kind: "seen", n: 20 }, why: "전시 스무 개, 흔들림 없이 마주 보는 눈" },
  { id: "gauguin", name: "고갱", work: "후광이 있는 자화상", by: "고갱, 1889", unlock: { kind: "seen", n: 25 }, why: "전시 스물다섯 개, 후광이 비치기 시작해요" },
  { id: "julius", name: "율리우스 2세", work: "교황 율리우스 2세의 초상 (런던 내셔널 갤러리)", by: "라파엘로, 1511", unlock: { kind: "seen", n: 30 }, why: "전시 서른 개, 미켈란젤로를 부른 교황의 안목" },
  // ⚠ 저작권 보호 중(피카소, 2043년까지). 개인 확인용 — 공개 전 교체
  { id: "weeping", name: "우는 여인", work: "우는 여인", by: "피카소, 1937", unlock: { kind: "seen", n: 40 }, why: "전시 마흔 개, 눈물 날 만큼 좋은 전시를 만나면" },
  { id: "bacchus", name: "바쿠스", work: "바쿠스", by: "카라바조, 1598년경", unlock: { kind: "seen", n: 60 }, why: "전시 예순 개, 예술에 취한 사람" },
];

export const FACE_BY_ID = Object.fromEntries(FACES.map((f) => [f.id, f]));
