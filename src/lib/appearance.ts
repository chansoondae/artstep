// 테마 · 화면 모드 설정 (localStorage 에 저장)
export const THEMES = [
  { id: "morandi", name: "모란디", desc: "분필 베이지와 테라코타", swatch: ["#ece7df", "#c4a49a", "#a3a88f", "#8c5a4b"], swatchDark: ["#1e1b19", "#8a6f68", "#6f735f", "#d09a87"] },
  { id: "marquet", name: "마르케 블루", desc: "항구의 청회색 바다", swatch: ["#e4e9eb", "#b7c8cf", "#7fa2b3", "#3b6a80"], swatchDark: ["#121a1f", "#4c6470", "#3f6577", "#86b6cb"] },
  { id: "marquet-grey", name: "마르케 그레이", desc: "비 오는 파리의 은회색", swatch: ["#e6e7e3", "#9aa7ac", "#7f8a78", "#4d6370"], swatchDark: ["#17181a", "#5b666b", "#59614f", "#a9bcc6"] },
] as const;
export type ThemeId = (typeof THEMES)[number]["id"];
export type Mode = "auto" | "light" | "dark";

/** 처음 온 사람의 테마 (기본 미리보기 이미지와 같은 색) */
const DEFAULT_THEME: ThemeId = "marquet";

const KT = "af-theme";
const KM = "af-mode";
/** 설정 화면에서 직접 고른 적이 있으면 "1" — 공유 링크의 ?v= 가 덮어쓰지 않게 */
const KP = "af-picked";

export function getAppearance(): { theme: ThemeId; mode: Mode } {
  if (typeof window === "undefined") return { theme: DEFAULT_THEME, mode: "auto" };
  const t = localStorage.getItem(KT) as ThemeId | null;
  const m = localStorage.getItem(KM) as Mode | null;
  return {
    theme: THEMES.some((x) => x.id === t) ? (t as ThemeId) : DEFAULT_THEME,
    mode: m === "light" || m === "dark" ? m : "auto",
  };
}

export function applyAppearance(theme: ThemeId, mode: Mode) {
  localStorage.setItem(KT, theme);
  localStorage.setItem(KM, mode);
  localStorage.setItem(KP, "1");
  const dark = mode === "dark" || (mode === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
  const el = document.documentElement;
  el.dataset.theme = theme;
  el.dataset.mode = dark ? "dark" : "light";
  // 브라우저 상단 바 색
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(el).getPropertyValue("--paper").trim());
}

/** <head> 에서 첫 화면 그리기 전에 실행 (깜빡임 방지). 공유 링크 ?v= 는 미리보기 이미지와 같은 테마로 (next.config.ts 의 rewrites 와 같은 값). 자동 모드는 기기 설정 변경도 따라감 */
export const APPEARANCE_SCRIPT = `(function(){try{
var q=new URLSearchParams(location.search),v=q.get('v')||'',l=localStorage.getItem('${KP}')?'':/^([Mm]orandi|모란디)$/.test(v)?'morandi':/^([Mm]arquet|마르케)$/.test(v)?'marquet-grey':'',t=q.get('theme')||l||localStorage.getItem('${KT}')||'${DEFAULT_THEME}',m=q.get('mode')||localStorage.getItem('${KM}')||'auto';
if(${JSON.stringify(THEMES.map((x) => x.id))}.indexOf(t)<0)t='${DEFAULT_THEME}';if(['auto','light','dark'].indexOf(m)<0)m='auto';
localStorage.setItem('${KT}',t);localStorage.setItem('${KM}',m);
var mq=matchMedia('(prefers-color-scheme: dark)'),el=document.documentElement;
function set(){var mm=localStorage.getItem('${KM}')||'auto';el.dataset.theme=localStorage.getItem('${KT}')||'${DEFAULT_THEME}';el.dataset.mode=(mm==='dark'||(mm==='auto'&&mq.matches))?'dark':'light';}
set();mq.addEventListener&&mq.addEventListener('change',set);
}catch(e){}})();`;
