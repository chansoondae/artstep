import type { Metadata } from "next";

export const metadata: Metadata = { title: "관리 · 갤러리·전시 현황", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
