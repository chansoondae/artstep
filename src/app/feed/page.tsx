import type { Metadata } from "next";
import { FeedView } from "@/components/feed/FeedView";
import { SeenTicker } from "@/components/ticker/SeenTicker";
import { demoTicker } from "@/lib/ticker";
import { GALLERIES, galleriesIn } from "@/lib/galleries";
import { DEMO_COUNT, demoVisits } from "@/lib/feed/demo";
import { buildModel, hash, km } from "@/lib/feed/model";
import { SEEDS } from "@/lib/feed/seeds";

// 예시 데이터로 만든 시험 화면이라 검색에 잡히지 않게
export const metadata: Metadata = { title: "추천 피드 (시험판)", robots: { index: false } };

export default function FeedPage() {
  // 유사도는 서버에서 한 번 계산. 실제 기록이 생기면 people 자리에 이용자별 방문 목록을 넣으면 됨
  const all = demoVisits(GALLERIES, SEEDS, hash, DEMO_COUNT + 20);
  const people = all.slice(0, DEMO_COUNT);
  const model = buildModel(GALLERIES, people);

  // 체험용 프로필. 15곳쯤 다닌 사람은 유사도 계산에 넣지 않은 이용자 중에서 (자기 기록으로 맞히지 않게)
  const mmca = GALLERIES.find((g) => g.id === "g-b2546094")!;
  const three = galleriesIn("samcheong").sort((a, b) => km(mmca, a) - km(mmca, b)).slice(0, 3).map((g) => g.id);
  const many = all.slice(DEMO_COUNT).sort((a, b) => Math.abs(a.length - 15) - Math.abs(b.length - 15))[0];

  return <FeedView model={model} personas={{ three, many }} counts={people.map((v) => v.length)} ticker={<SeenTicker items={demoTicker()} />} />;
}
