"use client";

import { AREAS, type AreaId } from "@/data/areas";

export function AreaChips({ value, onChange }: { value: AreaId | "all"; onChange: (v: AreaId | "all") => void }) {
  const items: { id: AreaId | "all"; name: string }[] = [{ id: "all", name: "전체" }, ...AREAS];
  return (
    <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1">
      {items.map((a) => (
        <button
          key={a.id}
          onClick={() => onChange(a.id)}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${
            value === a.id ? "border-accent bg-accent font-bold text-on-accent" : "border-line bg-surface text-ink-2"
          }`}
        >
          {a.name}
        </button>
      ))}
    </div>
  );
}
