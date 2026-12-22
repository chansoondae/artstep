import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta("내 주변 갤러리", "지금 있는 곳에서 가까운 갤러리를 거리순으로 보여 드려요. 가까운 곳부터 들러 발자국을 남겨 보세요. 운영 중인 곳과 현재 전시도 함께 보여요.", "/nearby");

export default function Layout({ children }: LayoutProps<"/nearby">) {
  return children;
}
