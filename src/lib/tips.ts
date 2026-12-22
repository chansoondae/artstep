"use client";

// 동네 맛집·카페 추천 묻기: 한 동네에서 갤러리를 몇 곳 다녀오면 팝업으로 물어봄
// 임시: 아직 묻기만 하고 입력한 글은 어디에도 저장하지 않음. 모으기 시작할 때 answerTip 에서 보낼 것
import { useSyncExternalStore } from "react";
import { GALLERY_BY_ID } from "./galleries";
import type { AreaId } from "@/data/areas";
import { createLocalStore } from "./localStore";
import { getVisits, useVisits } from "./visits";

/** galleryId: 묻기 직전에 체크한 갤러리 (어디 근처인지는 이걸로 앎) */
export type Tip = { galleryId: string; text: string };
export const TIP_MAX = 200;

/** 같은 동네에서 새로 이만큼 체크할 때마다 물어봄 (예전에 다녀온 곳은 세지 않음) */
const ASK_EVERY = 3;
/** 점수 알림을 먼저 읽을 시간. 이어서 체크하는 중이면 멈춘 뒤에 */
const ASK_DELAY = 1200;

// 지난번에 물은 뒤로 새로 체크한 갤러리 (며칠에 나눠 다녀와도 이어서 세도록 기기에 저장. 입력한 글은 아님)
const freshStore = createLocalStore<Partial<Record<AreaId, string[]>>>("af-tip-fresh", {});
const freshIn = (area: AreaId) => (freshStore.get()[area] ?? []).filter((id) => getVisits()[id]);

// 지금 떠 있는 질문 (방금 다녀온 갤러리 id)
let asking: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const setAsking = (id: string | null) => {
  asking = id;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
/** 떠 있어야 할 질문. 그 방문을 되돌리면 같이 사라짐 */
export function useAsking() {
  const id = useSyncExternalStore(subscribe, () => asking, () => null);
  const visits = useVisits();
  return id && visits[id] ? id : null;
}

/** 새로 방문 표시를 한 뒤에 부름: 물어볼 때가 됐으면 잠시 뒤 팝업 */
export function maybeAskTip(galleryId: string) {
  const { area } = GALLERY_BY_ID[galleryId];
  freshStore.set({ ...freshStore.get(), [area]: [...freshIn(area).filter((id) => id !== galleryId), galleryId] });
  clearTimeout(timer);
  timer = setTimeout(() => {
    const fresh = freshIn(area); // 그사이 되돌린 곳은 빠짐
    if (fresh.length >= ASK_EVERY) setAsking(fresh[fresh.length - 1]);
  }, ASK_DELAY);
}

/** 넘겼든 답했든 그 동네는 다시 0곳부터 셈 */
export function closeTip() {
  if (asking) freshStore.set({ ...freshStore.get(), [GALLERY_BY_ID[asking].area]: [] });
  setAsking(null);
}

export function answerTip(tip: Tip) {
  void tip; // 아직 보내는 곳 없음
  closeTip();
}
