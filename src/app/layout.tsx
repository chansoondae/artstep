import type { Metadata, Viewport } from "next";
import { AppShell } from "@/components/AppShell";
import { APPEARANCE_SCRIPT } from "@/lib/appearance";
import { SITE_DESC, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: "%s · 아트프렌즈" },
  description: SITE_DESC,
  applicationName: SITE_NAME,
  keywords: ["서울 갤러리", "갤러리 투어", "갤러리 인증", "스탬프 투어", "발자국", "전시", "삼청동 갤러리", "한남동 갤러리", "성수 갤러리", "청담 갤러리", "아트프렌즈", "Art Friends"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESC, url: "/" },
  twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESC },
  appleWebApp: { capable: true, title: "아트프렌즈 발자국", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ece7df" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1b19" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* 테마·다크 모드: 첫 화면 전에 적용 (설정 페이지에서 변경) */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_SCRIPT }} />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-full">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
