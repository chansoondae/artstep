// 이름표 꾸미기: 얼굴 모양 · 테두리 색 · 이름표 색 (서버·클라이언트 공용, 상태 없음)

export type Shape = "circle" | "squircle" | "arch";
export type Look = { shape: Shape; frame: string; tag: string };
export const DEFAULT_LOOK: Look = { shape: "circle", frame: "level", tag: "paper" };

export const SHAPES: { id: Shape; name: string; cls: string }[] = [
  { id: "circle", name: "동그라미", cls: "rounded-full" },
  { id: "squircle", name: "둥근 네모", cls: "rounded-[30%]" },
  { id: "arch", name: "아치", cls: "rounded-t-full rounded-b-[22%]" },
];
export const shapeCls = (s?: Shape) => SHAPES.find((x) => x.id === s)?.cls ?? SHAPES[0].cls;

/** 테두리: level 은 종합 레벨 테두리(은·금)를 그대로 */
export const FRAMES: { id: string; name: string; color: string | null }[] = [
  { id: "level", name: "레벨", color: null },
  { id: "accent", name: "아트프렌즈", color: "var(--accent)" },
  { id: "ink", name: "먹", color: "#2f2b28" },
  { id: "gold", name: "금박", color: "#c9a227" },
  { id: "silver", name: "은박", color: "#a8adb4" },
  { id: "indigo", name: "쪽빛", color: "#2f4f8f" },
  { id: "olive", name: "올리브", color: "#6b7d3a" },
  { id: "terracotta", name: "테라코타", color: "#c0603f" },
  { id: "lilac", name: "라일락", color: "#9b84c9" },
];
export const frameColor = (id?: string) => FRAMES.find((f) => f.id === id)?.color ?? null;

/** 이름표 바탕색 + 글자색 */
export const TAGS: { id: string; name: string; bg: string; fg: string }[] = [
  { id: "paper", name: "종이", bg: "var(--surface)", fg: "var(--ink)" },
  { id: "ink", name: "먹", bg: "#2f2b28", fg: "#f7f4ef" },
  { id: "accent", name: "아트프렌즈", bg: "var(--accent)", fg: "var(--on-accent)" },
  { id: "butter", name: "버터", bg: "#f3e3a6", fg: "#3d3424" },
  { id: "mint", name: "민트", bg: "#cfe6da", fg: "#1f3b2e" },
  { id: "sky", name: "하늘", bg: "#cfdcf0", fg: "#1f2c45" },
  { id: "rose", name: "장미", bg: "#f2cfd6", fg: "#4a1f2a" },
];
export const tagOf = (id?: string) => TAGS.find((t) => t.id === id) ?? TAGS[0];
