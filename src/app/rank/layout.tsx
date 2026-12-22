import type { Metadata } from "next";

// 예시 이용자로 채운 화면이라 검색엔진에는 올리지 않음
export const metadata: Metadata = { title: "전시 랭킹", robots: { index: false } };

export default function Layout({ children }: LayoutProps<"/rank">) {
  return children;
}
