import type { Metadata } from "next";

export const metadata: Metadata = { title: "화면 설정", robots: { index: false } };

export default function Layout({ children }: LayoutProps<"/settings">) {
  return children;
}
