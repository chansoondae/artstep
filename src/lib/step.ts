"use client";

// 방문 표시/지우기 + 얻은 점수·레벨업 알림 (목록·상세 어디서든 같은 동작)
import { useSyncExternalStore } from "react";
import { computeProgress, type Progress } from "./progress";
import { GALLERY_BY_ID } from "./galleries";
import { getProfile, setProfile } from "./profile";
import { maybeAskTip } from "./tips";
import { getSeen, getVisits, removeSeen, removeVisit, restore, seenKey, setSeen, setVisit, snapshot, todaySeoul, type Records } from "./visits";

export type StepToast = { text: string; undo?: () => void };

let toast: StepToast | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();
const emit = (t: StepToast | null) => {
  toast = t;
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};

export function useStepToast() {
  return useSyncExternalStore(subscribe, () => toast, () => null);
}

function show(text: string, undo?: () => void) {
  clearTimeout(timer);
  emit({ text, undo });
  timer = setTimeout(() => emit(null), undo ? 5000 : 3200);
}

export const showToast = (text: string) => show(text);

const progressOf = (r: Records) => computeProgress(r.visits, r.seen);

/** 기록을 바꾸고 알림을 띄움. 잘못 눌렀을 때 5초 안에 되돌릴 수 있음 */
function change(apply: () => void, message: (before: Progress, after: Progress) => string) {
  const before = snapshot();
  const face = getProfile().face;
  apply();
  const text = message(progressOf(before), progressOf(snapshot()));
  show(text, () => {
    restore(before);
    setProfile({ face });
    show("되돌렸어요");
  });
}

/** 점수 전후를 비교해 알림 문구를 만들고, 새 얼굴이 열리면 바로 내 얼굴로 */
function announce(galleryId: string, before: Progress, after: Progress, lead: string[] = []) {
  const g = GALLERY_BY_ID[galleryId];
  const area = after.areas.find((x) => x.area.id === g.area);
  const areaBefore = before.areas.find((x) => x.area.id === g.area);
  const msgs = [`+${after.score - before.score}점`, ...lead];
  if (area && areaBefore && area.lv > areaBefore.lv) msgs.push(`${area.area.name} ${area.name}!`);
  if (after.level.rank > before.level.rank) msgs.push(`Lv.${after.level.rank} ${after.level.name} 달성`);
  const newFaces = after.faces.filter((f, i) => f.open && !before.faces[i].open);
  if (newFaces.length) {
    const f = newFaces.at(-1)!;
    setProfile({ face: f.id });
    msgs.push(`〈${f.name}〉 얼굴이 열렸어요 — 이제 내 얼굴`);
  }
  return msgs.join(" · ");
}

/** askTip: 맛집·카페 팝업을 띄울지 (피드는 카드로 물어보므로 끔) */
export function step(id: string, askTip = true) {
  if (getVisits()[id]) return change(() => removeVisit(id), () => `${GALLERY_BY_ID[id].name} 방문 표시를 지웠어요`);
  change(() => setVisit(id, todaySeoul()), (b, a) => announce(id, b, a));
  if (askTip) maybeAskTip(id);
}

/**
 * 전시를 봤어요 — 그 갤러리 방문도 함께 표시 (지울 땐 눈 표시만).
 * 이미 끝난 전시라면 오늘이 아니라 전시 마지막 날로 적어 둠 (상세에서 날짜를 고칠 수 있음)
 */
export function see(galleryId: string, title: string, end: string, askTip = true) {
  const key = seenKey(galleryId, title);
  if (getSeen()[key]) return change(() => removeSeen(key), () => `〈${title}〉 눈 표시를 지웠어요`);
  const today = todaySeoul();
  const date = end < today ? end : today;
  const newVisit = !getVisits()[galleryId];
  change(
    () => {
      if (newVisit) setVisit(galleryId, date);
      setSeen(key, date);
    },
    (b, a) => announce(galleryId, b, a, [newVisit ? "봤어요 + 갤러리 방문" : "봤어요"]),
  );
  if (newVisit && askTip) maybeAskTip(galleryId);
}
