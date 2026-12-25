"use client";

// 저장(want) · 관심 없어요 · 다녀온 맛집 (이 기기 localStorage 에만 저장)
import { createLocalStore } from "@/lib/localStore";
import type { FeedRecords } from "./compose";

export type FeedPrefs = Pick<FeedRecords, "want" | "hidden" | "ate">;
export const NO_PREFS: FeedPrefs = { want: {}, hidden: {}, ate: {} };
const store = createLocalStore<FeedPrefs>("af-feed", NO_PREFS);

// 누르지 않고 지나간 횟수. 2주가 지나면 잊음 (화면을 다시 그릴 필요가 없어 use 는 쓰지 않음)
const FORGET = 14 * 864e5;
const passStore = createLocalStore<Record<string, [n: number, at: number]>>("af-feed-passed", {});
export type Passes = { get: () => Record<string, number>; add: (uid: string) => void };
export const myPasses: Passes = {
  get: () => Object.fromEntries(Object.entries(passStore.get()).flatMap(([k, [n, at]]) => (Date.now() - at < FORGET ? [[k, n]] : []))),
  add: (uid) => passStore.set({ ...passStore.get(), [uid]: [(myPasses.get()[uid] ?? 0) + 1, Date.now()] }),
};
export const clearMyPasses = () => passStore.set({});
/** 체험용 프로필은 메모리에만 */
export function memoryPasses(): Passes {
  const m: Record<string, number> = {};
  return { get: () => m, add: (uid) => void (m[uid] = (m[uid] ?? 0) + 1) };
}

/** 맛집 기록(ate)이 생기기 전에 저장된 값에도 빈 칸을 채워 줌 */
export const useFeedPrefs = (): FeedPrefs => ({ ...NO_PREFS, ...store.use() });
export const setFeedPrefs = (p: Partial<FeedPrefs>) => store.set({ ...store.get(), ...p });
