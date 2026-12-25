"use client";

import Link from "next/link";
import { Footprints } from "lucide-react";
import { useAppPath } from "@/lib/useAppPath";
import { useStepToast } from "@/lib/step";

export function StepToast() {
  const t = useStepToast();
  const feed = useAppPath().startsWith("/feed"); // 피드는 맨 위 요약을 가리지 않게 그 아래에
  return (
    <div role="status" className={`pointer-events-none fixed inset-x-0 z-[60] flex justify-center px-4 ${feed ? "top-[calc(env(safe-area-inset-top)+64px)]" : "top-[max(env(safe-area-inset-top),16px)]"}`}>
      {t && (
        <div className="toast pointer-events-auto flex max-w-[448px] items-center gap-1 rounded-2xl bg-ink pl-4 text-sm font-semibold text-paper shadow-card">
          <Link href="/steps" className="flex min-w-0 items-center gap-2 py-3">
            <Footprints size={16} className="shrink-0" /> <span className="text-balance leading-snug">{t.text}</span>
          </Link>
          {t.undo ? (
            <button onClick={t.undo} className="shrink-0 px-4 py-3 text-paper/75 underline underline-offset-4">
              되돌리기
            </button>
          ) : (
            <span className="w-3" />
          )}
        </div>
      )}
    </div>
  );
}
