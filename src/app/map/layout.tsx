import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { STATS } from "@/lib/galleries";

export const metadata: Metadata = pageMeta("서울 갤러리 지도", `서울 갤러리 ${STATS.galleries}곳을 지도에서 찾아보세요. 다녀온 곳과 아직 안 가 본 곳, 길찾기를 한 화면에.`, "/map");

export default function Layout({ children }: LayoutProps<"/map">) {
  return children;
}
