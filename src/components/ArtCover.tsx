// 사진이 없을 때 쓰는, 갤러리 id 로 결정되는 추상 커버 이미지
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
// 테마 색만 사용 (사진이 없을 때의 차분한 추상 커버)
const PALETTE = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--accent)", "var(--line)", "var(--surface)"];

export function ArtCover({ seed, className = "" }: { seed: string; className?: string }) {
  const r = rng(seed);
  const pick = () => PALETTE[Math.floor(r() * PALETTE.length)];
  const bg = ["var(--paper)", "var(--surface)", "var(--line)"][Math.floor(r() * 3)];
  const shapes = Array.from({ length: 6 }, (_, i) => {
    const t = r();
    const x = r() * 400, y = r() * 300, s = 40 + r() * 140, fill = pick();
    if (t < 0.45) return <circle key={i} cx={x} cy={y} r={s / 2} fill={fill} opacity={0.85} />;
    if (t < 0.75)
      return <rect key={i} x={x - s / 2} y={y - s / 2} width={s} height={s * (0.4 + r())} rx={r() * 30} fill={fill} transform={`rotate(${r() * 90} ${x} ${y})`} opacity={0.85} />;
    return <path key={i} d={`M${x} ${y} q${s} ${-s} ${s * 2} 0`} stroke={fill} strokeWidth={10 + r() * 16} fill="none" strokeLinecap="round" />;
  });
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <rect width="400" height="300" fill={bg} />
      {shapes}
    </svg>
  );
}
