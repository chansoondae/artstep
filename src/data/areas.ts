import centers from "./area-centers.json";

export type AreaId =
  | "samcheong" | "seochon" | "insadong" | "pyeongchang" | "seongbuk"
  | "hannam" | "seongsu" | "cheongdam" | "gangnam" | "songpa" | "etc";

export type Area = {
  id: AreaId;
  name: string;
  nameEn: string;
  /** 지도 위 라벨(pill) 위치, seoul-map.json 좌표계 */
  label?: [number, number];
  /** 구글 지도 줌 */
  zoom: number;
  center: [number, number];
  intro: string;
  tags: string[];
};

const c = centers as Record<AreaId, [number, number]>;

// 지역 소개 원고 (TTS로 읽힘). 공모전 제출 전 문구 검수 권장.
export const AREAS: Area[] = [
  {
    id: "samcheong", name: "삼청·북촌", nameEn: "Samcheong · Bukchon", label: [600, 290], zoom: 15, center: c.samcheong,
    tags: ["#경복궁", "#한옥", "#화랑1번지"],
    intro:
      "삼청·북촌에 오신 것을 환영합니다. 경복궁과 창덕궁 사이, 한옥 지붕이 이어지는 이 동네는 서울에서 갤러리가 가장 촘촘하게 모여 있는 곳입니다. 삼청로를 따라 걸으면 오랜 역사를 가진 화랑과 국립현대미술관 서울관, 그리고 새로 문을 연 해외 갤러리까지 한 걸음 간격으로 만날 수 있습니다. 골목 안쪽 북촌의 작은 전시 공간들도 놓치지 마세요.",
  },
  {
    id: "seochon", name: "서촌·광화문", nameEn: "Seochon · Gwanghwamun", label: [250, 280], zoom: 15, center: c.seochon,
    tags: ["#통의동", "#덕수궁", "#골목산책"],
    intro:
      "서촌·광화문 지역입니다. 경복궁 서쪽의 서촌은 오래된 골목과 작은 가게 사이로 개성 있는 갤러리가 숨어 있는 동네입니다. 남쪽으로 내려오면 광화문과 덕수궁 일대에 서울시립미술관, 국립현대미술관 덕수궁관 같은 공공 미술관이 모여 있어, 하루 코스로 작은 화랑과 큰 미술관을 함께 둘러보기 좋습니다.",
  },
  {
    id: "insadong", name: "인사동·을지로", nameEn: "Insadong · Euljiro", label: [270, 345], zoom: 15, center: c.insadong,
    tags: ["#전통공예", "#고미술", "#을지로골목"],
    intro:
      "인사동·을지로 지역입니다. 인사동은 고미술과 전통 공예, 그리고 오랜 화랑들이 자리를 지켜 온 거리입니다. 청계천을 건너 을지로로 가면 인쇄소와 공구상가 사이 오래된 건물 위층에 젊은 작가들의 실험적인 전시 공간이 숨어 있습니다. 옛것과 새것이 한 동네 안에서 만나는 산책길입니다.",
  },
  {
    id: "pyeongchang", name: "평창·부암", nameEn: "Pyeongchang · Buam", label: [330, 185], zoom: 14, center: c.pyeongchang,
    tags: ["#북한산", "#미술관마을", "#조용한전시"],
    intro:
      "평창동과 부암동 일대입니다. 북한산 자락의 언덕을 따라 미술관과 갤러리가 띄엄띄엄 자리한 이 동네는, 도심보다 한결 조용한 분위기에서 작품을 감상할 수 있는 곳입니다. 언덕길이 많으니 편한 신발을 추천합니다.",
  },
  {
    id: "seongbuk", name: "성북동", nameEn: "Seongbuk-dong", label: [560, 215], zoom: 15, center: c.seongbuk,
    tags: ["#간송미술관", "#옛집", "#성곽길"],
    intro:
      "성북동입니다. 한양도성 성곽 아래 자리한 이 동네는 예부터 문인과 예술가들이 머물던 곳으로, 간송미술관과 최순우옛집 같은 공간이 그 이야기를 전합니다. 구립 미술관과 새로운 갤러리도 함께 둘러볼 수 있습니다.",
  },
  {
    id: "hannam", name: "한남·용산", nameEn: "Hannam · Yongsan", label: [330, 430], zoom: 14, center: c.hannam,
    tags: ["#리움", "#글로벌갤러리", "#이태원"],
    intro:
      "한남·용산 지역입니다. 리움미술관을 중심으로 한남동과 이태원 일대에는 세계적인 갤러리의 서울 공간과 젊은 갤러리들이 빠르게 늘어나 지금 서울에서 가장 주목받는 아트 디스트릭트가 되었습니다. 용산 쪽으로는 아모레퍼시픽미술관과 국립중앙박물관도 함께 만날 수 있습니다.",
  },
  {
    id: "seongsu", name: "성수", nameEn: "Seongsu", label: [700, 350], zoom: 15, center: c.seongsu,
    tags: ["#서울숲", "#공장리모델링", "#팝업"],
    intro:
      "성수입니다. 공장과 창고가 모여 있던 이 동네는 이제 서울숲을 끼고 카페와 쇼룸, 갤러리가 어우러진 창작의 거리로 바뀌었습니다. 규모는 작지만 감각적인 전시 공간들을 찾아보세요.",
  },
  {
    id: "cheongdam", name: "청담·신사", nameEn: "Cheongdam · Sinsa", label: [655, 425], zoom: 15, center: c.cheongdam,
    tags: ["#도산대로", "#브랜드미술관", "#경매"],
    intro:
      "청담·신사 지역입니다. 도산대로와 청담동 골목에는 상업 갤러리와 해외 갤러리, 그리고 명품 브랜드가 운영하는 전시 공간이 모여 있습니다. 미술 경매사의 프리뷰 전시도 이 일대에서 자주 열리니 일정을 확인해 보세요.",
  },
  {
    id: "gangnam", name: "강남·서초", nameEn: "Gangnam · Seocho", label: [470, 545], zoom: 14, center: c.gangnam,
    tags: ["#예술의전당", "#기업미술관", "#테헤란로"],
    intro:
      "강남·서초 지역입니다. 예술의전당 한가람미술관과 테헤란로의 기업 미술관, 그리고 오피스 빌딩 사이의 작은 갤러리까지, 일상 속에서 미술을 만나는 공간들이 흩어져 있습니다.",
  },
  {
    id: "songpa", name: "송파·잠실", nameEn: "Songpa · Jamsil", label: [725, 520], zoom: 14, center: c.songpa,
    tags: ["#올림픽공원", "#롯데월드타워", "#조각공원"],
    intro:
      "송파·잠실 지역입니다. 롯데월드타워 안의 미술관과 올림픽공원의 소마미술관, 조각공원까지, 산책과 함께 즐기기 좋은 전시 공간들이 모여 있습니다.",
  },
  {
    id: "etc", name: "서울 곳곳", nameEn: "Around Seoul", zoom: 11, center: c.etc,
    tags: ["#시립미술관", "#동네미술관"],
    intro:
      "서울 곳곳의 미술관입니다. 북서울과 남서울의 시립미술관, 대학 미술관과 동네 문화공간처럼 도심 밖에서도 만날 수 있는 공간들을 모았습니다.",
  },
];

export const AREA_BY_ID = Object.fromEntries(AREAS.map((a) => [a.id, a])) as Record<AreaId, Area>;
