"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import map from "@/data/seoul-map.json";
import { AREAS, type AreaId } from "@/data/areas";
import { GALLERIES } from "@/lib/galleries";
import { project } from "@/lib/projection";

const W = map.width;
const H = map.height;

export function SeoulMap({
  selected,
  onSelect,
  onOpen,
  visited = {},
}: {
  selected: AreaId;
  onSelect: (a: AreaId) => void;
  onOpen: (a: AreaId) => void;
  /** 다녀온 갤러리: 꽉 찬 점. 선택한 동네의 안 가 본 곳은 빈 점 */
  visited?: Record<string, string>;
}) {
  const areas = AREAS.filter((a) => a.label);
  const [hover, setHover] = useState<AreaId | null>(null);
  const lit = (id: AreaId) => id === selected || id === hover;
  const tower = project(37.5512, 126.9882);
  const mountain = project(37.66, 126.985);
  const river = project(37.603, 126.775);

  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#000" floodOpacity="0.06" />
          </filter>
        </defs>
        <g filter="url(#soft)">
          {map.gus.map((g) => (
            <path key={g.name} d={g.d} fill="var(--map-land)" stroke="var(--map-stroke)" strokeWidth={1.2} strokeLinejoin="round" />
          ))}
        </g>
        {/* 한강 */}
        <path d={map.river} fill="none" stroke="var(--map-water)" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        
        <text x={river[0]} y={river[1]} fontSize={16} fill="var(--ink-3)" fontStyle="italic" letterSpacing={2}>
          한강
        </text>

        {/* 북한산 */}
        <g transform={`translate(${mountain[0] - 40},${mountain[1] - 20})`}>
          <path d="M0 40 L28 6 L44 24 L56 10 L86 40" fill="none" stroke="var(--ink-3)" strokeWidth={1.6} strokeLinejoin="round" />
          
        </g>
        {/* 남산타워 */}
        <g transform={`translate(${tower[0]},${tower[1]})`}>
          <path d="M-22 16 Q0 -4 22 16" fill="none" stroke="var(--ink-3)" strokeWidth={1.6} />
          <line x1={0} y1={-30} x2={0} y2={6} stroke="var(--ink-3)" strokeWidth={1.6} />
          <rect x={-6} y={-24} width={12} height={6} rx={3} fill="var(--map-land)" stroke="var(--ink-3)" strokeWidth={1.6} />
          <line x1={0} y1={-40} x2={0} y2={-30} stroke="var(--ink-3)" strokeWidth={1.2} />
        </g>

        {/* 갤러리 점 */}
        {GALLERIES.map((g) => {
          const [x, y] = project(g.lat, g.lng);
          const on = lit(g.area);
          const been = Boolean(visited[g.id]);
          return (
            <circle
              key={g.id}
              cx={x}
              cy={y}
              r={2.2}
              className="map-dot"
              style={{
                fill: been ? "var(--accent)" : on ? "var(--surface)" : "var(--ink-3)",
                stroke: been ? "var(--surface)" : on ? "var(--accent)" : "none",
                strokeWidth: been ? 0.6 : 0.9,
                opacity: been || on ? 1 : 0.35,
                transform: on ? "scale(1.8)" : been ? "scale(1.4)" : "scale(1)",
                transitionDelay: on ? `${(Math.abs(x * 7 + y * 3) % 160)}ms` : "0ms",
              }}
            />
          );
        })}

        {/* 라벨 연결선 + 핀 */}
        {areas.map((a) => {
          const [x, y] = project(a.center[0], a.center[1]);
          const [lx, ly] = a.label!;
          const on = lit(a.id);
          return (
            <g key={a.id}>
              <line
                x1={x} y1={y} x2={lx} y2={ly}
                className="map-line"
                style={{ stroke: on ? "var(--accent)" : "var(--map-stroke)", strokeWidth: on ? 2 : 1.2 }}
              />
              {on && <circle cx={x} cy={y} r={7} className="map-pulse" fill="none" stroke="var(--accent)" strokeWidth={2} />}
              <circle
                cx={x} cy={y} r={5}
                className="map-dot"
                style={{
                  fill: on ? "var(--accent)" : "var(--map-land)",
                  stroke: on ? "var(--accent)" : "var(--ink)",
                  strokeWidth: 2,
                  transform: on ? "scale(1.4)" : "scale(1)",
                }}
              />
            </g>
          );
        })}
      </svg>

      {areas.map((a) => {
        const on = a.id === selected;
        return (
          <button
            key={a.id}
            onClick={() => (on ? onOpen(a.id) : onSelect(a.id))}
            onMouseEnter={() => setHover(a.id)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(a.id)}
            onBlur={() => setHover(null)}
            className={`map-pill absolute z-10 flex items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-semibold shadow-pill sm:text-[15px] ${
              on
                ? "z-20 border-accent bg-accent text-on-accent"
                : "border-line bg-surface text-ink hover:z-20 hover:border-accent hover:text-accent active:bg-paper"
            }`}
            style={{ left: `${(a.label![0] / W) * 100}%`, top: `${(a.label![1] / H) * 100}%` }}
          >
            {a.name}
            {on && (
              <span className="grid size-4 place-items-center rounded-full bg-surface text-accent">
                <ChevronRight size={12} strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
