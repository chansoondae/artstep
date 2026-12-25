import raw from "@/data/food.json";
import places from "@/data/food-places.json";
import { AREAS, type AreaId } from "@/data/areas";

export type FoodZone = AreaId | "yeouido" | "magok";
export type FoodReview = { by: string; avatar: string; text: string; date: string; url: string };
/** 가게 하나 = 게시물 하나 (scripts/build_food.py 가 만듦, 최근 후기순) */
export type FoodPost = {
  id: string;
  kind: "food" | "cafe";
  name: string;
  type: string;
  zone: FoodZone;
  address: string;
  pitch: string;
  /** [주소, 너비, 높이] */
  photos: [string, number, number][];
  /** 최근 글부터. 첫 번째가 게시물의 작성자 */
  reviews: FoodReview[];
};

export const FOOD = raw as unknown as FoodPost[];

export type FoodSpot = FoodPost & { lat: number; lng: number };
type Place = { lat?: number; lng?: number; check?: string };
/** 좌표를 찾은 가게만 (scripts/geocode-food.mjs). check 가 적힌 곳은 다른 가게일 수 있어 뺌 */
export const FOOD_SPOTS: FoodSpot[] = FOOD.flatMap((p) => {
  const at = (places as Record<string, Place | undefined>)[p.id];
  return at?.lat && at.lng && !at.check ? [{ ...p, lat: at.lat, lng: at.lng }] : [];
});

export const FOOD_BY_ID: Record<string, FoodPost | undefined> = Object.fromEntries(FOOD.map((p) => [p.id, p]));

/** 앱의 동네 구분으로: 여의도·마곡은 '서울 곳곳' */
export const foodArea = (p: FoodPost): AreaId => (p.zone === "yeouido" || p.zone === "magok" ? "etc" : p.zone);

/** 가게가 있는 동네만. 미술관이 있는 여의도·마곡은 앱의 동네 구분에 없어 따로 둠 */
export const FOOD_ZONES = [
  ...AREAS.filter((a) => a.id !== "etc").map((a) => ({ id: a.id as FoodZone, name: a.name })),
  { id: "yeouido" as const, name: "여의도" },
  { id: "magok" as const, name: "마곡" },
  { id: "etc" as const, name: "서울 곳곳" },
].filter((z) => FOOD.some((p) => p.zone === z.id));

export const ZONE_NAME = Object.fromEntries(FOOD_ZONES.map((z) => [z.id, z.name])) as Record<FoodZone, string>;

/** 네이버 지도 검색. 도로명 주소가 있으면 구까지, 없으면 위치 설명을 붙여 동명 가게를 피함 */
export function foodMapUrl(p: FoodPost) {
  const gu = p.address.match(/^\S+구(?=\s)/)?.[0];
  const where = gu ?? (ZONE_NAME[p.zone].split("·")[0]);
  return `https://map.naver.com/p/search/${encodeURIComponent(`${where} ${p.name}`)}`;
}
