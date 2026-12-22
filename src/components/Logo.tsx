// 아트프렌즈 마크: 벌집 한 칸 위의 발자국. 파비콘(src/app/icon.svg)과 같은 모양
export function Logo({ light = false, eyebrow = false }: { light?: boolean; eyebrow?: boolean }) {
  // 머리글: 페이지 제목 위의 작은 브랜드 줄 (항상 글자까지)
  if (eyebrow)
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.14em] text-accent">
        <Mark size={15} />
        ART FRIENDS
      </span>
    );
  return (
    <span className={`inline-flex items-center gap-1.5 text-[13px] font-bold tracking-tight ${light ? "text-white" : "text-accent"}`}>
      <Mark size={22} />
      {/* 좁은 화면에서는 마크만 (내 얼굴·설정 버튼 자리 확보) */}
      <span className="hidden whitespace-nowrap min-[430px]:inline">ART FRIENDS</span>
      <span className="sr-only min-[430px]:hidden">ART FRIENDS</span>
    </span>
  );
}

function Mark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="6 3 52 58" aria-hidden>
      <path d="M32 4.5 56 18.25v27.5L32 59.5 8 45.75v-27.5Z" fill="currentColor" />
      <g fill="var(--surface)">
        <g transform="translate(25 27) rotate(-12)"><ellipse rx="5.2" ry="8" /><ellipse cx="0.5" cy="12.3" rx="3.7" ry="3.3" /></g>
        <g transform="translate(39.5 22.5) rotate(11)"><ellipse rx="5.2" ry="8" /><ellipse cx="0.5" cy="12.3" rx="3.7" ry="3.3" /></g>
      </g>
    </svg>
  );
}
