"use client";

// localStorage 에 저장하고, 바뀌면 화면이 다시 그려지는 작은 저장소
import { useSyncExternalStore } from "react";

export function createLocalStore<T>(key: string, fallback: T) {
  let cache: T | null = null;
  const listeners = new Set<() => void>();
  const get = (): T => {
    if (cache !== null) return cache;
    try {
      const raw = localStorage.getItem(key);
      cache = raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  };
  const set = (next: T) => {
    cache = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // 저장 공간이 없거나 막힌 브라우저: 이번 방문 동안은 메모리에만 유지
    }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        cache = null;
        l();
      }
    };
    window.addEventListener("storage", onStorage); // 다른 탭에서 바뀐 것도 반영
    return () => {
      listeners.delete(l);
      window.removeEventListener("storage", onStorage);
    };
  };
  /** 서버 렌더와 첫 화면에서는 fallback */
  const use = () => useSyncExternalStore(subscribe, get, () => fallback);
  return { get, set, use };
}
