import type { MetadataRoute } from "next";

/** 홈 화면에 추가했을 때의 이름·색 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "아트프렌즈 발자국",
    short_name: "발자국",
    description: "전시, 어디까지 가 봤니?",
    lang: "ko",
    start_url: "/",
    display: "standalone",
    background_color: "#e4e9eb",
    theme_color: "#e4e9eb",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
