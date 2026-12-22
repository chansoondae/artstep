import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { STATS } from "@/lib/galleries";

export const metadata: Metadata = pageMeta("갤러리 전체 목록", `서울 갤러리 ${STATS.galleries}곳을 동네별로 모아 봤어요. 다녀온 곳에는 발자국이 찍히고, 지금 열리는 전시와 운영 중 여부도 목록에서 바로 보여요.`, "/all");

export default function Layout({ children }: LayoutProps<"/all">) {
  return children;
}
