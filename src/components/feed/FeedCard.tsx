"use client";

import Image from "next/image";
import Link from "next/link";
import { Bookmark, Check, ChevronRight, Coffee, Eye, EyeOff, Footprints, Utensils, type LucideIcon } from "lucide-react";
import { GalleryPhoto } from "@/components/GalleryPhoto";
import { Avatar, Photos } from "@/components/food/FoodPostCard";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { closingLabel, fmtRange, onViewNow } from "@/lib/exhibitions";
import { areaProgress, likelySeen, type FeedItem, type FeedRecords, type SeenShow, type Why } from "@/lib/feed/compose";
import { FOOD_BY_ID, ZONE_NAME } from "@/lib/food";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { seenKey } from "@/lib/visits";

export type FeedActions = {
  visit: (galleryId: string) => void;
  see: (galleryId: string, e: { title: string; end: string }) => void;
  want: (key: string) => void;
  hide: (key: string) => void;
  /** 맛집·카페에 다녀왔어요 */
  eat: (foodId: string) => void;
};
type Props = { item: FeedItem; records: FeedRecords; actions: FeedActions; today: string; first: boolean };

export function FeedCard(p: Props) {
  if (p.item.kind === "area") return <AreaCard area={p.item.area} records={p.records} />;
  if (p.item.kind === "recap") return <RecapCard item={p.item} records={p.records} actions={p.actions} today={p.today} />;
  if (p.item.kind === "food") return <FoodCard {...p} item={p.item} />;
  return <PlaceCard {...p} item={p.item} />;
}

const Hidden = ({ title, onUndo }: { title: string; onUndo: () => void }) => (
  <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-sm text-ink-3">
    <span className="truncate">{title} 추천을 숨겼어요</span>
    <button onClick={onUndo} className="shrink-0 py-1 font-semibold text-accent">되돌리기</button>
  </div>
);

/** 갤러리·전시·맛집 카드가 함께 쓰는 아래쪽 버튼 줄 */
function Buttons({ title, label, Icon, done, wanted, onDone, onWant, onHide }: { title: string; label: string; Icon: LucideIcon; done: boolean; wanted: boolean; onDone: () => void; onWant: () => void; onHide: () => void }) {
  return (
    <div className="flex gap-1 p-4 pt-3.5">
      <button
        onClick={onDone}
        aria-pressed={done}
        className={`flex min-h-13 flex-1 items-center justify-center gap-1.5 rounded-2xl text-base font-bold transition active:scale-[0.97] ${done ? "feed-pop bg-accent text-on-accent" : "bg-accent-soft text-accent"}`}
      >
        {done ? <Check size={20} strokeWidth={3} /> : <Icon size={20} />} {label}
      </button>
      <button
        onClick={onWant}
        aria-pressed={wanted}
        className={`flex min-h-13 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold active:bg-accent-soft ${wanted ? "text-accent" : "text-ink-2"}`}
      >
        <Bookmark size={20} fill={wanted ? "currentColor" : "none"} /> 가고 싶어요
      </button>
      <button onClick={onHide} aria-label={`${title} 관심 없어요`} className="flex min-h-13 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-ink-3 active:bg-accent-soft">
        <EyeOff size={20} /> 숨기기
      </button>
    </div>
  );
}

function FoodCard({ item, records, actions, first }: Props & { item: Extract<FeedItem, { kind: "food" }> }) {
  const f = FOOD_BY_ID[item.uid];
  if (!f) return null;
  if (records.hidden[f.id]) return <Hidden title={f.name} onUndo={() => actions.hide(f.id)} />;
  const cafe = f.kind === "cafe";
  const [r, ...others] = f.reviews;
  return (
    <article className="overflow-hidden rounded-3xl bg-surface shadow-pill">
      <div className="relative">
        <Photos post={f} first={first} aspect="aspect-[16/10]" />
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white">{cafe ? "카페" : "맛집"}</span>
      </div>
      <Link href={`/food#${f.id}`} className="block px-4 pt-3.5">
        <p className="break-keep text-[13px] font-semibold text-accent">{item.reason}</p>
        <h2 className="mt-1 line-clamp-2 break-keep text-lg font-bold leading-snug">{f.name}</h2>
        <p className="mt-1 truncate text-sm text-ink-2">{f.type} · {ZONE_NAME[f.zone]}</p>
        <p className="mt-1.5 line-clamp-2 break-keep text-sm leading-relaxed">{f.pitch}</p>
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-3">
          <Avatar r={r} className="size-5" />
          <span className="truncate">{r.by}님{others.length > 0 && ` 외 ${others.length}명`}이 다녀왔어요</span>
        </p>
      </Link>
      <Buttons
        title={f.name}
        label="다녀왔어요"
        Icon={cafe ? Coffee : Utensils}
        done={Boolean(records.ate[f.id])}
        wanted={Boolean(records.want[f.id])}
        onDone={() => actions.eat(f.id)}
        onWant={() => actions.want(f.id)}
        onHide={() => actions.hide(f.id)}
      />
    </article>
  );
}

function PlaceCard({ item, records, actions, today, first }: Props & { item: Extract<FeedItem, { why: Why }> }) {
  const g = GALLERY_BY_ID[item.gid];
  const show = item.kind === "show" ? item.show : null;
  const title = show ? show.title : g.name;
  const area = AREA_BY_ID[g.area];
  const place = g.area === "etc" ? (g.gu ?? g.neighborhood) : area.name;

  if (records.hidden[item.uid]) return <Hidden title={title} onUndo={() => actions.hide(item.uid)} />;

  const done = show ? Boolean(records.seen[seenKey(g.id, show.title)]) : Boolean(records.visits[g.id]);
  const wanted = Boolean(records.want[item.uid]);
  const left = show ? Math.round((Date.parse(show.end) - Date.parse(today)) / 864e5) : null;
  const now = show ? [] : onViewNow(g.id, today);

  return (
    <article className="overflow-hidden rounded-3xl bg-surface shadow-pill">
      <Link href={`/gallery/${g.id}`} className="block">
        <div className="relative aspect-[16/10] overflow-hidden bg-line">
          {show?.image ? (
            <Image src={show.image} alt={`${show.title} 전시 이미지`} fill priority={first} sizes="(max-width: 480px) 100vw, 480px" className="object-cover" />
          ) : (
            <GalleryPhoto g={g} w={1000} className="size-full object-cover" />
          )}
          <span className="absolute left-3 top-3 flex gap-1.5 text-xs font-bold">
            <span className="rounded-full bg-black/60 px-2.5 py-1 text-white">{show ? "전시" : "갤러리·미술관"}</span>
            {left !== null && left <= 7 && <span className="rounded-full bg-[var(--urgent-strong)] px-2.5 py-1 text-white">{closingLabel(left)}</span>}
          </span>
        </div>
        <div className="px-4 pt-3.5">
          <p className="break-keep text-[13px] font-semibold text-accent">{item.reason}</p>
          <h2 className="mt-1 line-clamp-2 break-keep text-lg font-bold leading-snug">{title}</h2>
          <p className="mt-1 truncate text-sm text-ink-2">{show ? `${g.name} · ${place}` : place}</p>
          {show && <p className="mt-0.5 truncate text-[13px] text-ink-3">{[fmtRange(show), show.artist].filter(Boolean).join(" · ")}</p>}
          {now.length > 0 && <p className="mt-0.5 truncate text-[13px] text-ink-3">지금 전시: {now[0].title}{now.length > 1 && ` 외 ${now.length - 1}개`}</p>}
        </div>
      </Link>
      <Buttons
        title={title}
        label={show ? "전시 봤어요" : "다녀왔어요"}
        Icon={show ? Eye : Footprints}
        done={done}
        wanted={wanted}
        onDone={() => (show ? actions.see(g.id, show) : actions.visit(g.id))}
        onWant={() => actions.want(item.uid)}
        onHide={() => actions.hide(item.uid)}
      />
      {/* 다녀왔다고 누르면 그 자리에서 본 전시까지 */}
      {!show && done && <Follow gid={g.id} records={records} actions={actions} today={today} />}
    </article>
  );
}

function Follow({ gid, ...rest }: Pick<Props, "records" | "actions" | "today"> & { gid: string }) {
  const { records, today } = rest;
  const shows = likelySeen(gid, today).slice(0, 3);
  const area = GALLERY_BY_ID[gid].area;
  const { name, n } = areaProgress(area, records.visits);
  return (
    <div className="feed-open border-t border-line px-4 pb-3 pt-3.5">
      <p className="text-sm font-bold">
        {shows.length ? "여기서 본 전시도 있나요?" : "체크했어요"} {area !== "etc" && <span className="font-semibold text-accent">{name} {n}곳째</span>}
      </p>
      <ShowList gid={gid} shows={shows} {...rest} />
    </div>
  );
}

function RecapCard({ item, ...rest }: Pick<Props, "records" | "actions" | "today"> & { item: Extract<FeedItem, { kind: "recap" }> }) {
  const g = GALLERY_BY_ID[item.gid];
  return (
    <article className="rounded-3xl bg-surface p-4 pb-2.5 shadow-pill">
      <Link href={`/gallery/${g.id}`} className="flex items-center gap-3">
        <span className="size-12 shrink-0 overflow-hidden rounded-xl"><GalleryPhoto g={g} w={200} className="size-full object-cover" /></span>
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-accent">{g.name}에 다녀오셨죠</span>
          <h2 className="text-lg font-bold leading-snug">어떤 전시 보셨어요?</h2>
        </span>
      </Link>
      <ShowList gid={g.id} shows={item.shows} {...rest} />
    </article>
  );
}

/** 한 줄 전체가 버튼인 전시 체크 목록 */
function ShowList({ gid, shows, records, actions, today }: Pick<Props, "records" | "actions" | "today"> & { gid: string; shows: SeenShow[] }) {
  return (
    <ul className="mt-1.5 divide-y divide-line">
      {shows.map((s) => {
        const on = Boolean(records.seen[seenKey(gid, s.title)]);
        return (
          <li key={s.title}>
            <button onClick={() => actions.see(gid, s)} aria-pressed={on} className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[15px] font-semibold leading-snug">{s.title}</span>
                <span className="mt-0.5 block text-xs tabular-nums text-ink-3">{s.end >= today && <b className="text-accent">전시중 </b>}{fmtRange(s)}</span>
              </span>
              <span className={`flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] font-bold ${on ? "feed-pop bg-accent text-on-accent" : "bg-accent-soft text-accent"}`}>
                {on ? <Check size={15} strokeWidth={3} /> : <Eye size={15} />} 봤어요
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function AreaCard({ area, records }: { area: AreaId; records: FeedRecords }) {
  const { name, n, total } = areaProgress(area, records.visits);
  return (
    <Link href={`/area/${area}`} className="block rounded-3xl bg-feature p-5 text-white">
      <span className="flex items-center justify-between text-lg font-bold">{name} 더 둘러보기 <ChevronRight size={20} /></span>
      <span className="mt-1 block text-sm text-white/80">갤러리 {total}곳 중 {n}곳을 다녀왔어요</span>
      <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-white/20"><span className="block h-full rounded-full bg-white" style={{ width: `${(n / total) * 100}%` }} /></span>
    </Link>
  );
}
