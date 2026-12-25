"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { Bookmark, ChevronRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { AREA_BY_ID } from "@/data/areas";
import { FOOD, FOOD_ZONES, type FoodZone } from "@/lib/food";
import { useSavedFood } from "@/lib/foodSaved";
import { galleriesIn } from "@/lib/galleries";
import { useKept } from "@/lib/useKept";
import { FoodPostCard } from "./FoodPostCard";

const PAGE = 8;
const KINDS = [
  { id: "all", name: "전체" },
  { id: "food", name: "맛집" },
  { id: "cafe", name: "카페" },
] as const;

export function FoodFeed() {
  const [zone, setZone] = useKept<FoodZone | "all">("food.zone", "all");
  const [kind, setKind] = useKept<(typeof KINDS)[number]["id"]>("food.kind", "all");
  const [onlySaved, setOnlySaved] = useKept("food.onlySaved", false);
  const [count, setCount] = useKept("food.count", PAGE);
  const saved = useSavedFood();
  const end = useRef<HTMLDivElement>(null);

  const posts = FOOD.filter((p) => (zone === "all" || p.zone === zone) && (kind === "all" || p.kind === kind) && (!onlySaved || saved[p.id]));
  const more = count < posts.length;

  // 지도에서 넘어온 경우(/food#가게): 조건을 풀고 그 게시물까지 펼친 뒤 이동
  useEffect(() => {
    const id = location.hash.slice(1);
    const i = FOOD.findIndex((p) => p.id === id);
    if (i < 0) return;
    const go = requestAnimationFrame(() => {
      setZone("all");
      setKind("all");
      setOnlySaved(false);
      setCount(Math.max(PAGE, i + 3));
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    });
    return () => cancelAnimationFrame(go);
    // 들어왔을 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 끝이 가까워지면 이어서 불러옴
  useEffect(() => {
    if (!more || !end.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setCount(count + PAGE), { rootMargin: "1200px" });
    io.observe(end.current);
    return () => io.disconnect();
  });

  /** 조건을 바꾸면 처음부터 */
  const pick = (change: () => void) => {
    change();
    setCount(PAGE);
  };
  const galleries = zone !== "all" && zone in AREA_BY_ID ? galleriesIn(zone as keyof typeof AREA_BY_ID).length : 0;

  return (
    <main>
      <div className="px-4">
        <PageHeader title="미술관 근처 맛집·카페" />
      </div>

      {/* 동네 고르기: 인스타그램 스토리처럼 */}
      <div role="group" aria-label="동네" className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2 pt-1">
        <ZoneButton name="전체" photo={null} on={zone === "all"} onClick={() => pick(() => setZone("all"))} />
        {FOOD_ZONES.map((z) => (
          <ZoneButton
            key={z.id}
            name={z.name}
            photo={FOOD.find((p) => p.zone === z.id)!.photos[0][0]}
            on={zone === z.id}
            onClick={() => pick(() => setZone(zone === z.id ? "all" : z.id))}
          />
        ))}
      </div>

      <div className="flex items-center gap-1.5 border-b border-line px-4 pb-3 pt-1">
        {KINDS.map((k) => (
          <button
            key={k.id}
            onClick={() => pick(() => setKind(k.id))}
            aria-pressed={kind === k.id}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${kind === k.id ? "bg-ink text-paper" : "bg-surface text-ink-2"}`}
          >
            {k.name}
          </button>
        ))}
        <button
          onClick={() => pick(() => setOnlySaved(!onlySaved))}
          aria-pressed={onlySaved}
          className={`ml-auto flex min-h-10 items-center gap-1 rounded-full px-3.5 text-sm font-semibold ${onlySaved ? "bg-accent text-on-accent" : "text-ink-2"}`}
        >
          <Bookmark size={16} fill={onlySaved ? "currentColor" : "none"} /> 저장한 곳
        </button>
      </div>

      {galleries > 0 && (
        <Link href={`/area/${zone}`} className="flex min-h-12 items-center justify-between border-b border-line px-4 text-sm font-semibold text-accent active:bg-accent-soft">
          {AREA_BY_ID[zone as keyof typeof AREA_BY_ID].name} 갤러리 {galleries}곳 보기 <ChevronRight size={18} />
        </Link>
      )}

      {posts.length === 0 ? (
        <p className="break-keep px-8 py-20 text-center text-ink-2">
          {onlySaved ? "여기에 저장한 곳이 아직 없어요. 마음에 드는 곳의 책갈피를 눌러 보세요." : "이 동네에는 아직 소개된 곳이 없어요."}
        </p>
      ) : (
        posts.slice(0, count).map((p, i) => <FoodPostCard key={p.id} post={p} saved={Boolean(saved[p.id])} first={i === 0} />)
      )}
      {more && <div ref={end} className="h-24" aria-hidden />}
    </main>
  );
}

function ZoneButton({ name, photo, on, onClick }: { name: string; photo: string | null; on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={on} className="flex w-[76px] shrink-0 flex-col items-center gap-1.5 py-1">
      <span className={`rounded-full border-2 p-[3px] ${on ? "border-accent" : "border-line"}`}>
        {photo ? (
          <Image src={photo} alt="" width={56} height={56} className="size-14 rounded-full object-cover" />
        ) : (
          <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-sm font-bold text-accent">서울</span>
        )}
      </span>
      <span className={`w-full truncate text-center text-xs ${on ? "font-bold text-accent" : "text-ink-2"}`}>{name}</span>
    </button>
  );
}
