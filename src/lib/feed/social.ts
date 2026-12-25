// 카드에 붙는 사람 수와 한 줄 감상. 지금은 모두 지어낸 것이라 화면에 "예시"를 붙임.
// TODO: DB 가 생기면 이 파일만 실제 집계·댓글로 바꾸고 SOCIAL_IS_SAMPLE 을 false 로.
// 맛집 후기를 쓴 실제 카페 회원의 닉네임·사진은 여기에 쓰지 말 것 (하지 않은 말을 한 것처럼 보임)
import { DEMO_PEOPLE, type DemoPerson } from "@/data/demoPeople";
import { GALLERY_BY_ID } from "@/lib/galleries";
import type { FeedItem } from "./compose";
import { hash } from "./model";

export const SOCIAL_IS_SAMPLE = true;
type PlaceItem = Extract<FeedItem, { kind: "gallery" | "show" }>;

/** 나를 뺀 사람 수. 같은 카드는 늘 같은 숫자, 전시는 그 갤러리에 다녀온 사람보다 적게 */
export function peopleCount(item: PlaceItem) {
  const visited = 12 + Math.round(item.why.parts.pop * 900 + hash(`people/${item.gid}`) * 80);
  return item.kind === "show" ? Math.round(visited * (0.2 + 0.4 * hash(`people/${item.uid}`))) : visited;
}

// 어디에 붙어도 틀리지 않게, 그곳의 시설이나 작품에 대한 사실은 말하지 않음
const SHOW = [
  "한 바퀴 돌고 처음으로 돌아가서 또 봤어요",
  "생각보다 오래 머물렀어요",
  "사진보다 직접 보는 게 훨씬 좋아요",
  "마지막 작품 앞에서 한참 서 있었어요",
  "혼자 조용히 보기 좋았어요",
  "제목을 다시 읽으니 다르게 보였어요",
  "친구에게도 보라고 했어요",
  "끝나기 전에 한 번 더 가려고요",
  "가까이서 봤다가 멀리서도 보세요",
  "기대 없이 갔는데 여운이 길어요",
  "색이 계속 생각나요",
  "설명 없이 먼저 보고, 나중에 읽는 걸 추천해요",
];
const GALLERY = [
  "지나가다 들렀는데 제 취향이었어요",
  "전시가 바뀔 때마다 가게 돼요",
  "작품과 가까이 마주하는 느낌이 좋아요",
  "근처 갤러리랑 묶어서 걷기 좋아요",
  "처음엔 문 여는 게 떨렸는데 또 갈래요",
  "잠깐 보려다 한참 있었어요",
  "다음 전시도 궁금해요",
  "산책하다 들르기 좋아요",
  "조용히 생각하고 싶을 때 떠올라요",
  "여기서 좋아하는 작가가 생겼어요",
];
const MUSEUM = [
  "하루에 다 보려 하지 말고 나눠서 보세요",
  "갈 때마다 다른 작품이 눈에 들어와요",
  "보고 싶은 것 몇 점만 정해 가면 좋아요",
  "부모님과 같이 갔는데 좋아하셨어요",
  "혼자 가도 시간이 금방 가요",
  "편한 신발 신고 가세요",
  "여러 번 가도 질리지 않아요",
  "천천히 걷기만 해도 좋았어요",
  "마음에 든 한 점 앞에 오래 있었어요",
  "다녀오면 하루가 꽉 찬 느낌이에요",
];

export type Comment = { by: DemoPerson; text: string };

/** 한두 개. 같은 카드에는 늘 같은 댓글 */
export function sampleComments(item: PlaceItem): Comment[] {
  const pool = item.kind === "show" ? SHOW : /미술관|박물관|예술의 ?전당/.test(GALLERY_BY_ID[item.gid].name) ? MUSEUM : GALLERY;
  const pick = (n: number, what: string) => Math.floor(hash(`${what}/${item.uid}`) * n);
  const who = pick(DEMO_PEOPLE.length, "who"), text = pick(pool.length, "text");
  return Array.from({ length: 1 + pick(2, "count") }, (_, i) => ({
    by: DEMO_PEOPLE[(who + i * 7) % DEMO_PEOPLE.length],
    text: pool[(text + i * 3) % pool.length],
  }));
}
