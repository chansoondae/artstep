"use client";

import { StepToast } from "./StepToast";
import { TipPrompt } from "./TipPrompt";
import Link from "next/link";
import { useAppPath } from "@/lib/useAppPath";
import { createContext, useContext, useState } from "react";
import { Footprints, Home, Map, MapPin, Search } from "lucide-react";
import type { AreaId } from "@/data/areas";
import { GALLERIES } from "@/lib/galleries";
import { useVisits } from "@/lib/visits";

const AreaCtx = createContext<{ area: AreaId; setArea: (a: AreaId) => void }>({
  area: "samcheong",
  setArea: () => {},
});
export const useSelectedArea = () => useContext(AreaCtx);

export function AppShell({ children }: { children: React.ReactNode }) {
  const [area, setArea] = useState<AreaId>("samcheong");
  return (
    <AreaCtx.Provider value={{ area, setArea }}>
      <Frame>{children}</Frame>
      <TipPrompt />
      <StepToast />
    </AreaCtx.Provider>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const path = useAppPath();
  // 관리 화면과 문서, 사진 보정 비교는 넓게, 내비 없이
  if (path.startsWith("/admin") || path.startsWith("/docs") || path === "/food/compare") return <div className="min-h-dvh bg-paper">{children}</div>;
  return (
    <>
      <div
        className="app-col min-h-dvh bg-paper"
        style={{
          // 가운데 발자국 버튼이 내비 위로 솟아 있어 그만큼 더 띄움
          paddingBottom: "calc(var(--nav-h) + var(--safe-b) + 44px)",
        }}
      >
        {children}
      </div>
      <BottomNav path={path} />
    </>
  );
}

const TABS = [
  { href: "/", label: "홈", icon: Home },
  { href: "/nearby", label: "주변", icon: MapPin },
  null,
  { href: "/map", label: "지도", icon: Map },
  { href: "/all", label: "검색", icon: Search },
] as const;

function BottomNav({ path }: { path: string }) {
  const visits = useVisits();
  const done = GALLERIES.filter((g) => visits[g.id]).length;
  const ratio = done / GALLERIES.length;
  const on = path.startsWith("/steps") || path.startsWith("/rank");
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface"
      style={{ paddingBottom: "var(--safe-b)" }}
    >
      <ul className="app-col grid h-[var(--nav-h)] grid-cols-5 items-center">
        {TABS.map((t, i) =>
          t ? (
            <li key={t.href} className="h-full">
              <Link
                href={t.href}
                aria-current={(t.href === "/" ? path === "/" : path.startsWith(t.href)) ? "page" : undefined}
                className={`flex h-full flex-col justify-center items-center gap-0.5 text-[11px] ${
                  (t.href === "/" ? path === "/" : path.startsWith(t.href)) ? "font-bold text-accent" : "text-ink-3"
                }`}
              >
                <t.icon size={24} strokeWidth={path === t.href ? 2.4 : 1.8} />
                {t.label}
              </Link>
            </li>
          ) : (
            <li key={i} className="flex justify-center">
              <Link
                href="/steps"
                aria-label={`내 전시 기록 · ${GALLERIES.length}곳 중 ${done}곳`}
                className={`relative -mt-9 grid size-[72px] place-items-center rounded-full border-[5px] border-surface shadow-card transition-transform active:scale-95 ${
                  on ? "bg-ink text-paper" : "bg-accent text-on-accent"
                }`}
              >
                {/* 다녀온 비율 링 */}
                <svg viewBox="0 0 62 62" className="absolute inset-0 size-full -rotate-90" aria-hidden>
                  <circle cx="31" cy="31" r="28" fill="none" stroke="currentColor" strokeOpacity="0.22" strokeWidth="3" />
                  <circle
                    cx="31" cy="31" r="28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
                    strokeDasharray={`${(2 * Math.PI * 28 * ratio).toFixed(1)} 999`}
                    className="transition-[stroke-dasharray] duration-700"
                  />
                </svg>
                <Footprints size={28} />
                {done > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-6 rounded-full border-2 border-surface bg-ink px-1.5 text-center text-[11px] font-bold leading-5 text-paper tabular-nums">
                    {done}
                  </span>
                )}
              </Link>
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}
