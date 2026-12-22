import type { Metadata } from "next";

export const metadata: Metadata = { title: "내 발자국", robots: { index: false } };

export default function Layout({ children }: LayoutProps<"/steps">) {
  return children;
}
