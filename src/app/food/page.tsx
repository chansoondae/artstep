import type { Metadata } from "next";
import { FoodFeed } from "@/components/food/FoodFeed";
import { pageMeta } from "@/lib/seo";

// 회원 닉네임·프로필이 실린 시험 화면이라 정식으로 열기 전까지 검색에 잡히지 않게
export const metadata: Metadata = {
  ...pageMeta("미술관 근처 맛집·카페", "전시 보고 어디 갈까? 아트프렌즈 회원들이 직접 다녀온 서울 미술관 근처 맛집과 카페.", "/food"),
  robots: { index: false },
};

export default function FoodPage() {
  return <FoodFeed />;
}
