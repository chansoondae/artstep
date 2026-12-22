import { lookMeta } from "@/lib/seo";

// /?v=marquet 로 들어온 홈 (next.config.ts 의 rewrites). 미리보기 이미지 색만 다름
export const metadata = lookMeta("marquet");
export { default } from "@/app/page";
