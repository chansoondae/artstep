"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, LayoutDashboard, Monitor, Moon, Sun } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { FeedOptions } from "@/components/feed/FeedOptions";
import { applyAppearance, getAppearance, THEMES, type Mode, type ThemeId } from "@/lib/appearance";

const MODES: { id: Mode; label: string; icon: typeof Sun }[] = [
  { id: "auto", label: "자동", icon: Monitor },
  { id: "light", label: "밝게", icon: Sun },
  { id: "dark", label: "다크", icon: Moon },
];

export default function Settings() {
  const [theme, setTheme] = useState<ThemeId | null>(null);
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    const a = getAppearance();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage 는 마운트 후에만 읽을 수 있음
    setTheme(a.theme);
    setMode(a.mode);
  }, []);

  const choose = (t: ThemeId, m: Mode) => {
    setTheme(t);
    setMode(m);
    applyAppearance(t, m);
  };

  return (
    <main className="px-4">
      <PageHeader title="설정" />

      <section className="mt-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">화면 모드</h2>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-2xl bg-surface p-1">
          {MODES.map((m) => {
            const on = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => theme && choose(theme, m.id)}
                aria-pressed={on}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm transition-colors ${
                  on ? "bg-ink font-semibold text-paper" : "text-ink-2 hover:bg-paper"
                }`}
              >
                <m.icon size={16} /> {m.label}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-3">자동은 휴대폰·컴퓨터의 밝기 설정을 따라가요.</p>
      </section>

      <section className="mt-8">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-3">테마</h2>
        <ul className="mt-2 space-y-2">
          {THEMES.map((t) => {
            const on = theme === t.id;
            return (
              <li key={t.id}>
                <button
                  onClick={() => mode && choose(t.id, mode)}
                  aria-pressed={on}
                  className={`lift flex w-full items-center gap-4 rounded-2xl border bg-surface p-3 text-left ${
                    on ? "border-ink" : "border-transparent"
                  }`}
                >
                  <div className="grid shrink-0 grid-cols-2 overflow-hidden rounded-xl" aria-hidden>
                    {[t.swatch, t.swatchDark].map((sw, i) => (
                      <div key={i} className="flex h-14 w-9 flex-col">
                        {sw.map((c) => (
                          <span key={c} className="flex-1" style={{ background: c }} />
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-sm text-ink-3">{t.desc}</p>
                  </div>
                  <span
                    className={`grid size-6 place-items-center rounded-full border ${
                      on ? "border-ink bg-ink text-paper" : "border-line"
                    }`}
                  >
                    {on && <Check size={14} strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-ink-3">왼쪽은 밝은 화면, 오른쪽은 다크 화면 색이에요.</p>
      </section>

      {process.env.NODE_ENV !== "production" && <FeedOptions />}

      <Link href="/admin" className="mt-8 flex items-center gap-3 rounded-2xl bg-surface px-4 py-3.5 active:bg-accent-soft">
        <LayoutDashboard size={18} className="shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">관리 화면</span>
          <span className="block text-xs text-ink-3">갤러리·전시 데이터 현황</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-ink-3" />
      </Link>
    </main>
  );
}
