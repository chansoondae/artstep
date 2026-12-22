// Google Places 사진 프록시 — 서버 키가 브라우저에 노출되지 않도록 함
import type { NextRequest } from "next/server";
import { GALLERIES } from "@/lib/galleries";

// 우리 갤러리 사진과 정해 둔 크기만 허용 (남이 이 주소로 Places 사용량을 쓰지 못하게)
const PHOTOS = new Set(GALLERIES.map((g) => g.photo).filter(Boolean));
const WIDTHS = [200, 400, 1000];

export async function GET(req: NextRequest) {
  const key = process.env.GOOGLE_MAPS_SERVER_KEY;
  const name = req.nextUrl.searchParams.get("name") ?? "";
  const w = Number(req.nextUrl.searchParams.get("w"));
  if (!key || !PHOTOS.has(name) || !WIDTHS.includes(w)) return new Response("Not found", { status: 404 });

  const res = await fetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&key=${key}`);
  if (!res.ok || !res.body) return new Response("Upstream error", { status: 502 });
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("Content-Type") ?? "image/jpeg",
      "Cache-Control": "public, max-age=86400, s-maxage=604800",
    },
  });
}
