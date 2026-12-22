"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import type { Gallery } from "@/lib/galleries";
import { ArtCover } from "./ArtCover";

/** Google Places 사진 (서버 키로 /api/photo 에서 프록시). 사진이 없거나 못 불러오면 추상 커버 */
export function GalleryPhoto({ g, className, w = 400 }: { g: Gallery; className?: string; w?: 200 | 400 | 1000 }) {
  const [failed, setFailed] = useState(false);
  if (!g.photo || failed) return <ArtCover seed={g.id} className={className} />;
  return (
    <img
      src={`/api/photo?name=${encodeURIComponent(g.photo)}&w=${w}`}
      alt={g.name}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
      // 화면이 살아나기 전에 이미 실패한 사진도 잡아 줌
      ref={(el) => {
        if (el?.complete && el.naturalWidth === 0 && el.currentSrc) setFailed(true);
      }}
    />
  );
}
