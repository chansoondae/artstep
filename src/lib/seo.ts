// 링크 미리보기·검색 문구를 한곳에서 관리
import type { Metadata } from "next";
import type { Area } from "@/data/areas";
import type { Gallery } from "./galleries";
import { STATS, galleriesIn } from "./galleries";
import { exhibitionsOf, fmtRange, HISTORY_YEAR } from "./exhibitions";

export const SITE_NAME = "아트프렌즈";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://artstep-ten.vercel.app";
export const SITE_TITLE = "전시, 어디까지 가 봤니? · 아트프렌즈";
// 올해 전시 수(홈 화면의 분모)를 50 단위로 내림. 데이터가 크게 늘면 고치고 build-og.mjs 를 다시 실행 (이미지도 이 값을 읽음)
export const YEAR_SHOWS = 1700;
export const SITE_DESC = `${HISTORY_YEAR}년 서울 갤러리 ${STATS.galleries}곳에서 열린 전시 ${YEAR_SHOWS}여 개, 어디까지 가 봤나요? 본 전시를 표시하고 내 기록을 모아 보세요. 동네 레벨을 올려 아트루키에서 아트신까지 — 지금 열리는 전시와 운영 시간도 한눈에.`;

// 기본 미리보기 이미지 (scripts/build-og.mjs 로 생성한 src/app/opengraph-image.png)
const DEFAULT_OG = { url: "/opengraph-image.png", width: 1200, height: 630, alt: "전시, 어디까지 가 봤니? 동네별로 다녀온 갤러리 수를 표시한 서울 지도 — 아트프렌즈" };

const cut = (s: string, n = 150) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** 페이지별 메타데이터 (OG·X 카드 포함). image 가 없으면 사이트 기본 OG 이미지 */
export function pageMeta(title: string, description: string, path: string, image?: string | null): Metadata {
  const d = cut(description);
  return {
    title,
    description: d,
    alternates: { canonical: path },
    // 페이지의 openGraph 는 루트 값을 덮어쓰므로 공통 항목도 함께
    openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME, title: `${title} · 아트프렌즈`, description: d, url: path, images: [image ? { url: image } : DEFAULT_OG] },
    twitter: { card: "summary_large_image", title: `${title} · 아트프렌즈`, description: d, images: [image ?? DEFAULT_OG.url] },
  };
}

/** /?v=… 공유용 홈: 문구는 같고 미리보기 이미지 색만 다름 (public/og, scripts/build-og.mjs 가 만듦) */
export function lookMeta(v: "morandi" | "marquet"): Metadata {
  const image = { ...DEFAULT_OG, url: `/og/${v}.png` };
  return {
    // 검색용 대표 주소는 홈 하나로, og:url 은 색이 유지되도록 v 를 붙인 주소로
    alternates: { canonical: "/" },
    openGraph: { type: "website", locale: "ko_KR", siteName: SITE_NAME, title: SITE_TITLE, description: SITE_DESC, url: `/?v=${v}`, images: [image] },
    twitter: { card: "summary_large_image", title: SITE_TITLE, description: SITE_DESC, images: [image] },
  };
}

export function areaMeta(a: Area): Metadata {
  const n = galleriesIn(a.id).length;
  // 인사말("…에 오신 것을 환영합니다.", "…지역입니다.") 다음 문장부터
  const body = a.intro.split(/(?<=[.다])\s+/).filter((s) => !/환영합니다|지역입니다/.test(s)).join(" ");
  return pageMeta(`${a.name} 갤러리 ${n}곳`, `${a.name} 갤러리 ${n}곳, 몇 곳이나 가 봤나요? 갤러리를 채워 단골·동네 고수·올클리어까지. ${body}`, `/area/${a.id}`);
}

export function galleryMeta(g: Gallery, areaName: string): Metadata {
  const ex = exhibitionsOf(g.id)[0];
  const where = `${areaName} · ${g.address.replace(/^서울\s*/, "")}`;
  const desc = ex
    ? `지금 ${g.name}에서 「${ex.title}」${ex.artist ? ` (${ex.artist.split(",")[0]})` : ""} ${fmtRange(ex)}. ${where}. 다녀왔다면 표시해 보세요.`
    : `${where}. ${g.name}에 다녀왔다면 표시하고, 운영 시간과 길찾기를 확인하세요.`;
  return pageMeta(g.name, desc, `/gallery/${g.id}`, ex?.image ?? null);
}
