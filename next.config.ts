import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // 공유 링크 색: /?v=morandi, /?v=marquet (그 밖의 값과 빈 값은 기본 = 마르케 블루)
  async rewrites() {
    const look = (value: string, to: string) => ({ source: "/", has: [{ type: "query" as const, key: "v", value }], destination: `/look/${to}` });
    return {
      beforeFiles: [look("[Mm]orandi|모란디", "morandi"), look("[Mm]arquet|마르케", "marquet")],
      afterFiles: [],
      fallback: [],
    };
  },
  // 추천 피드가 홈이 되기 전의 주소
  async redirects() {
    return [{ source: "/feed", destination: "/", permanent: false }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
