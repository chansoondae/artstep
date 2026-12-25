"use client";

// 저장한 맛집·카페 (이 기기에만 보관)
import { createLocalStore } from "./localStore";

const saved = createLocalStore<Record<string, boolean>>("af-food", {});
export const useSavedFood = saved.use;
export const clearSavedFood = () => saved.set({});
export function toggleSavedFood(id: string) {
  const next = { ...saved.get() };
  if (next[id]) delete next[id];
  else next[id] = true;
  saved.set(next);
}
