import type { Track } from "@/components/player/PlayerProvider";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { galleriesIn, storyOf, type Gallery } from "@/lib/galleries";

export const galleryTrack = (g: Gallery): Track => ({
  id: g.id,
  title: g.name,
  subtitle: AREA_BY_ID[g.area].name,
  text: storyOf(g),
  href: `/gallery/${g.id}`,
});

/** 해당 지역 갤러리 전체 (지역 소개 트랙 없음) */
export const areaQueue = (id: AreaId): Track[] => galleriesIn(id).map(galleryTrack);
