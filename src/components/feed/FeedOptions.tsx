"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronRight } from "lucide-react";
import { clearMyPasses, NO_PREFS, setFeedPrefs, setFeedView, useFeedView, type FeedMode } from "@/lib/feed/prefs";
import { clearSavedFood } from "@/lib/foodSaved";
import { restore } from "@/lib/visits";

const MODES: [FeedMode, string, string][] = [
  ["many", "예시 16곳", "갤러리를 많이 다닌 사람"],
  ["three", "예시 3곳", "이제 막 다니기 시작한 사람"],
  ["new", "처음 온 사람", "아직 기록이 없는 사람"],
  ["me", "내 기록", "이 브라우저에 저장된 기록"],
];
const HEAD = "text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3";
const ROW = "flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left active:bg-accent-soft";

/** 설정 화면의 홈 피드 시험 옵션 (개발 서버에서만) */
export function FeedOptions() {
  const router = useRouter();
  const view = useFeedView();

  const choose = (mode: FeedMode) => {
    setFeedView({ ...view, mode });
    router.push("/");
  };
  /** 이 브라우저의 체크 기록을 모두 지우고 처음부터. 이름표와 테마는 그대로 */
  const reset = () => {
    if (!confirm("이 브라우저에 저장된 다녀온 갤러리, 본 전시, 저장(맛집 피드와 지도에서 저장한 곳 포함), 숨기기, 맛집 기록을 모두 지울까요? 되돌릴 수 없어요.")) return;
    restore({ visits: {}, seen: {} });
    setFeedPrefs(NO_PREFS);
    clearSavedFood();
    clearMyPasses();
    setFeedView({ mode: "me", round: view.round + 1 });
    router.push("/");
  };

  return (
    <section className="mt-8">
      <h2 className={HEAD}>홈 피드 보기</h2>
      <div className="mt-2 divide-y divide-line overflow-hidden rounded-2xl bg-surface">
        {MODES.map(([id, name, desc]) => (
          <button key={id} onClick={() => choose(id)} aria-pressed={view.mode === id} className={ROW}>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{name}</span>
              <span className="block text-xs text-ink-3">{desc}</span>
            </span>
            {view.mode === id && <Check size={18} strokeWidth={3} className="shrink-0 text-accent" />}
          </button>
        ))}
        <button onClick={reset} className={`${ROW} text-sm font-semibold text-[var(--urgent-strong)]`}>내 기록 초기화</button>
      </div>

      <h2 className={`mt-8 ${HEAD}`}>개발 중</h2>
      <div className="mt-2 divide-y divide-line overflow-hidden rounded-2xl bg-surface text-sm font-semibold">
        <Link href="/food" className={ROW}><span className="flex-1">맛집·카페 피드</span><ChevronRight size={18} className="text-ink-3" /></Link>
        <Link href="/docs/feed" className={ROW}><span className="flex-1">피드 설계 문서</span><ChevronRight size={18} className="text-ink-3" /></Link>
        <a href="https://claude.ai/artifact/8mbcU2Y2ph4f4ZoU8E3s6V" target="_blank" rel="noreferrer" className={ROW}><span className="flex-1">추천 피드 기획서</span><ChevronRight size={18} className="text-ink-3" /></a>
      </div>
      <p className="mt-2 text-xs text-ink-3">홈 피드 보기와 개발 중은 개발 서버에서만 보여요.</p>
    </section>
  );
}
