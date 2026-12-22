import Link from "next/link";
import { FaceAvatar } from "@/components/steps/FaceAvatar";
import { tagOf, type Look } from "@/lib/look";

/** 띠에 흐르는 한 칸: 얼굴 + 닉네임 이름표 + 본 전시 */
export function TickerChip({
  nick,
  face,
  shape,
  frame,
  tag,
  title,
  gallery,
  ago,
  href,
  me = false,
}: Look & { nick: string; face: string | null; title: string; gallery: string; ago: string; href?: string; end?: string; me?: boolean }) {
  const t = tagOf(tag);
  const body = (
    <>
      <FaceAvatar face={face} size={30} shape={shape} frame={frame} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="max-w-[9em] truncate rounded-full px-2 py-px text-[11px] font-bold" style={{ background: t.bg, color: t.fg }}>
            {nick}
          </span>
          {me && <span className="text-[10px] font-bold text-accent">나</span>}
          <span className="text-[10px] text-ink-3">{ago}</span>
        </span>
        <span className="mt-0.5 block max-w-[15em] truncate text-[12px] text-ink-2">
          <b className="font-semibold text-ink">「{title}」</b> 봤어요 · {gallery}
        </span>
      </span>
    </>
  );
  const cls = "flex shrink-0 items-center gap-2 rounded-2xl border border-line bg-surface py-1.5 pl-1.5 pr-3";
  return href ? (
    <Link href={href} className={`${cls} active:bg-accent-soft`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
