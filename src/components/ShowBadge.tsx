import { closingLabel } from "@/lib/exhibitions";

/** 전시 상태 배지: 7일 안에 끝나면 붉은 '마감 D-n', 아니면 전시중 / 예정 */
export function ShowBadge({ closing, onView = true }: { closing: number | null; onView?: boolean }) {
  const tone = closing !== null ? "bg-[var(--urgent-strong)] text-white" : onView ? "bg-accent text-on-accent" : "bg-accent-soft text-accent";
  return (
    <span className={`shrink-0 rounded-full px-1.5 py-px text-[11px] font-bold tabular-nums ${tone}`}>
      {closing !== null ? closingLabel(closing) : onView ? "전시중" : "예정"}
    </span>
  );
}
