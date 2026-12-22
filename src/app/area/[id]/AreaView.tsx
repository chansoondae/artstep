"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, Footprints, List, Map as MapIcon } from "lucide-react";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { galleriesIn } from "@/lib/galleries";
import { useProgress } from "@/lib/useProgress";
import { useKept } from "@/lib/useKept";
import { CourseCard } from "@/components/CourseCard";
import { GalleryRow } from "@/components/GalleryRow";
import { GalleryMap } from "@/components/GalleryMap";
import { ArtCover } from "@/components/ArtCover";

export function AreaView({ id }: { id: AreaId }) {
  const a = AREA_BY_ID[id];
  const list = galleriesIn(id);
  const router = useRouter();
  const [view, setView] = useKept<"list" | "map">(`area-view-${id}`, "list");
  const ap = useProgress().areas.find((x) => x.area.id === id);
  const mine = ap?.n ?? 0;

  return (
    <main>
      <div className="relative h-56 overflow-hidden">
        <ArtCover seed={`area-${id}`} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <button
          onClick={() => (history.length > 1 ? router.back() : router.push("/"))}
          aria-label="뒤로"
          className="absolute left-3 top-[max(env(safe-area-inset-top),12px)] grid size-10 place-items-center rounded-full bg-surface/85 text-ink backdrop-blur"
        >
          <ChevronLeft size={24} />
        </button>
        <div className="absolute inset-x-5 bottom-4 text-white">
          <p className="text-xs font-semibold tracking-widest text-white/70">{a.nameEn.toUpperCase()}</p>
          <h1 className="text-3xl font-bold">{a.name}</h1>
          <p className="mt-1 text-sm text-white/80">{a.tags.join(" ")}</p>
        </div>
      </div>

      <section className="px-4">
        <div className="rounded-b-3xl bg-surface px-4 pb-4 pt-4">
          <p className="text-[15px] leading-7 text-ink-2">{a.intro}</p>
          <Link
            href={`/steps#hive-${id}`}
            className="mt-4 block rounded-2xl bg-accent px-4 py-3 text-on-accent shadow-card active:opacity-90"
          >
            <span className="flex items-center justify-between font-bold">
              <span className="flex items-center gap-2">
                <Footprints size={20} /> 이 동네 어디까지?
              </span>
              <span className="tabular-nums">
                {mine} / {list.length}
              </span>
            </span>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-on-accent/25">
              <span className="block h-full rounded-full bg-on-accent transition-[width] duration-700" style={{ width: `${(mine / list.length) * 100}%` }} />
            </span>
            <span className="mt-1.5 block text-xs opacity-85">
              Lv.{ap?.lv ?? 0} {ap?.name ?? "아직 0곳"}
              {ap?.next ? ` · ${ap.next.name}까지 ${ap.next.need}곳` : " · 올클리어!"}
            </span>
          </Link>
        </div>

        {id !== "etc" && (
          <CourseCard className="mt-4" galleries={list} origin={{ lat: a.center[0], lng: a.center[1], name: a.name }} title={`${a.name} 걷기 코스`} />
        )}

        <div className="mt-5 flex items-center justify-between">
          <h2 className="text-lg font-bold">
            갤러리 <span className="text-accent">{list.length}</span>
          </h2>
          <div className="flex rounded-full bg-surface p-1 text-sm">
            {(["list", "map"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-pressed={view === v}
                className={`flex items-center gap-1 rounded-full px-3 py-1.5 ${view === v ? "bg-accent font-bold text-on-accent" : "text-ink-3"}`}
              >
                {v === "list" ? <List size={14} /> : <MapIcon size={14} />}
                {v === "list" ? "목록" : "지도"}
              </button>
            ))}
          </div>
        </div>

        {view === "map" ? (
          <GalleryMap galleries={list} center={a.center} zoom={a.zoom} className="mt-3 h-[60vh]" />
        ) : (
          <ul className="mt-3 space-y-2">
            {list.map((g, i) => (
              <GalleryRow key={g.id} g={g} index={i + 1} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
