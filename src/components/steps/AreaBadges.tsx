import Link from "next/link";
import type { AreaProgress } from "@/lib/progress";

/** 동네 레벨 배지: 육각형 안에 레벨, 아래 이름과 다음 단계 */
export function AreaBadges({ areas }: { areas: AreaProgress[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">동네 레벨</h2>
      <ul className="mt-3 grid grid-cols-3 gap-x-2 gap-y-4 min-[400px]:grid-cols-4">
        {areas.map((a) => (
          <li key={a.area.id}>
            <a href={`#hive-${a.area.id}`} className="lift flex flex-col items-center text-center">
              <span className="badge-hex" data-lv={a.lv}>
                <span className="text-[10px] font-semibold opacity-80">Lv</span>
                <span className="-mt-1 text-xl font-bold leading-none tabular-nums">{a.lv}</span>
              </span>
              <span className="mt-1.5 text-[13px] font-bold leading-tight">{a.area.name}</span>
              <span className={`text-xs ${a.lv ? "text-accent" : "text-ink-3"}`}>{a.name}</span>
              <span className="text-[11px] text-ink-3 tabular-nums">
                {a.next ? `${a.next.name}까지 ${a.next.need}곳` : "올클리어!"}
              </span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-ink-3">
        첫 발자국 → <b>단골</b>(3곳 또는 4분의 1) → <b>동네 고수</b>(절반) → <b>올클리어</b>(전부). 단골이 되면 그 동네의 작가 얼굴이 열려요.
      </p>
      <Link href="/all" className="sr-only">
        갤러리 목록
      </Link>
    </section>
  );
}
