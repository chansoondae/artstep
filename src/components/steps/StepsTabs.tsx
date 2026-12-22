"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/steps", label: "내 기록" },
  { href: "/rank", label: "랭킹" },
] as const;

/** 내 전시 기록 안의 두 화면 */
export function StepsTabs() {
  const path = usePathname();
  return (
    <nav aria-label="내 전시 기록" className="mt-2 grid grid-cols-2 gap-1 rounded-2xl bg-surface p-1">
      {TABS.map((t) => {
        const on = path === t.href;
        return (
          <Link key={t.href} href={t.href} replace aria-current={on ? "page" : undefined} className={`rounded-xl py-2.5 text-center text-sm ${on ? "bg-ink font-bold text-paper" : "text-ink-2"}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
