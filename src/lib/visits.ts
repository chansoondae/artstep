"use client";

// 내 발자국: 다녀온 갤러리 기록 (이 기기 localStorage 에만 저장)
import { createLocalStore } from "./localStore";

export type Visits = Record<string, string>; // galleryId → 다녀온 날짜(YYYY-MM-DD)
const store = createLocalStore<Visits>("af-visits", {});

export const useVisits = store.use;

export const getVisits = store.get;

export const todaySeoul = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());

/** 발자국 남기기 · 다녀온 날 고치기 */
export const setVisit = (id: string, date: string) => store.set({ ...store.get(), [id]: date });

/** 발자국 지우기 */
export const removeVisit = (id: string) => store.set(without(store.get(), id));

function without<T>(o: Record<string, T>, key: string) {
  const next = { ...o };
  delete next[key];
  return next;
}

// 본 전시: "갤러리id|전시 제목" → 본 날짜. 전시가 바뀌면 같은 갤러리라도 또 기록됨
export type Seen = Record<string, string>;
const seenStore = createLocalStore<Seen>("af-seen", {});
export const useSeen = seenStore.use;
export const getSeen = seenStore.get;
export const seenKey = (galleryId: string, title: string) => `${galleryId}|${title}`;
export const setSeen = (key: string, date: string) => seenStore.set({ ...seenStore.get(), [key]: date });
export const removeSeen = (key: string) => seenStore.set(without(seenStore.get(), key));

export type Records = { visits: Visits; seen: Seen };
export const snapshot = (): Records => ({ visits: store.get(), seen: seenStore.get() });
export function restore(r: Records) {
  store.set(r.visits);
  seenStore.set(r.seen);
}
