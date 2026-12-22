"use client";

// 내 이름표: 닉네임과 대표 얼굴 (이 기기에만 저장)
import { createLocalStore } from "./localStore";
import { DEFAULT_LOOK, type Look } from "./look";

export type Profile = { nickname: string; face: string | null } & Look;
const store = createLocalStore<Profile>("af-profile", { nickname: "", face: null, ...DEFAULT_LOOK });

export const useProfile = store.use;
export const getProfile = store.get;
export const setProfile = (p: Partial<Profile>) => store.set({ ...store.get(), ...p });

export const NICK_MAX = 12;
export const DEFAULT_NICK = "이름 없는 산책자";
