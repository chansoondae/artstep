"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Bookmark, Check, ChevronRight, Coffee, Eye, EyeOff, Footprints } from "lucide-react";
import { GalleryPhoto } from "@/components/GalleryPhoto";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import { closingLabel, fmtRange, onViewNow } from "@/lib/exhibitions";
import { areaProgress, likelySeen, type FeedItem, type FeedRecords, type SeenShow, type Why } from "@/lib/feed/compose";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { TIP_MAX } from "@/lib/tips";
import { seenKey } from "@/lib/visits";

export type FeedActions = {
  visit: (galleryId: string) => void;
  see: (galleryId: string, e: { title: string; end: string }) => void;
  want: (key: string) => void;
  hide: (key: string) => void;
  /** 빈 문자열이면 넘기기 */
  tip: (area: AreaId, text: string) => void;
};
type Props = { item: FeedItem; records: FeedRecords; actions: FeedActions; today: string; debug: boolean; first: boolean };

export function FeedCard(p: Props) {
  if (p.item.kind === "tip") return <TipCard area={p.item.area} records={p.records} actions={p.actions} />;
  if (p.item.kind === "area") return <AreaCard area={p.item.area} records={p.records} />;
  if (p.item.kind === "recap") return <RecapCard item={p.item} records={p.records} actions={p.actions} today={p.today} />;
  return <PlaceCard {...p} item={p.item} />;
}

function PlaceCard({ item, records, actions, today, debug, first }: Props & { item: Extract<FeedItem, { uid: string }> }) {
  const g = GALLERY_BY_ID[item.gid];
  const show = item.kind === "show" ? item.show : null;
  const title = show ? show.title : g.name;
  const area = AREA_BY_ID[g.area];
  const place = g.area === "etc" ? (g.gu ?? g.neighborhood) : area.name;

  if (records.hidden[item.uid])
    return (
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-3 text-sm text-ink-3">
        <span className="truncate">{title} 추천을 숨겼어요</span>
        <button onClick={() => actions.hide(item.uid)} className="shrink-0 py-1 font-semibold text-accent">되돌리기</button>
      </div>
    );

  const done = show ? Boolean(records.seen[seenKey(g.id, show.title)]) : Boolean(records.visits[g.id]);
  const wanted = Boolean(records.want[item.uid]);
  const left = show ? Math.round((Date.parse(show.end) - Date.parse(today)) / 864e5) : null;
  const now = show ? [] : onViewNow(g.id, today);
  const Icon = show ? Eye : Footprints;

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
      {debug && <Score why={item.why} />}
      <div className="flex gap-1 p-4 pt-3.5">
        <button
          onClick={() => (show ? actions.see(g.id, show) : actions.visit(g.id))}
          aria-pressed={done}
          className={`flex min-h-13 flex-1 items-center justify-center gap-1.5 rounded-2xl text-base font-bold transition active:scale-[0.97] ${done ? "feed-pop bg-accent text-on-accent" : "bg-accent-soft text-accent"}`}
        >
          {done ? <Check size={20} strokeWidth={3} /> : <Icon size={20} />} {show ? "전시 봤어요" : "다녀왔어요"}
        </button>
        <button
          onClick={() => actions.want(item.uid)}
          aria-pressed={wanted}
          className={`flex min-h-13 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold active:bg-accent-soft ${wanted ? "text-accent" : "text-ink-2"}`}
        >
          <Bookmark size={20} fill={wanted ? "currentColor" : "none"} /> 가고 싶어요
        </button>
        <button onClick={() => actions.hide(item.uid)} aria-label={`${title} 관심 없어요`} className="flex min-h-13 w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-semibold text-ink-3 active:bg-accent-soft">
          <EyeOff size={20} /> 숨기기
        </button>
      </div>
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

const PARTS = [["taste", "비슷한 사람"], ["near", "거리"], ["show", "전시"], ["pop", "인기"]] as const;

/** 점수 보기: 요소 점수 × 비중 */
function Score({ why }: { why: Why }) {
  return (
    <dl className="mx-4 mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 rounded-xl bg-paper p-3 text-xs tabular-nums text-ink-2">
      {PARTS.map(([k, label]) => (
        <div key={k} className="contents">
          <dt>{label}</dt>
          <dd className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${why.parts[k] * 100}%` }} /></dd>
          <dd className="text-right">{why.parts[k].toFixed(2)} × {Math.round(why.weights[k] * 100)}%</dd>
        </div>
      ))}
      <dt className="font-bold text-ink">합계</dt>
      <dd className="col-span-2 text-right font-bold text-ink">{why.total.toFixed(2)}</dd>
    </dl>
  );
}

function TipCard({ area, records, actions }: { area: AreaId; records: FeedRecords; actions: FeedActions }) {
  const [text, setText] = useState("");
  const { name, n } = areaProgress(area, records.visits);
  const saved = records.tips[area];
  if (saved !== undefined)
    return (
      <div className="rounded-2xl bg-surface px-4 py-3 text-sm text-ink-2">
        {saved ? <><b className="text-ink">{name}에서 남긴 추천</b><br />{saved}</> : `${name} 맛집·카페는 다음에 물어볼게요`}
      </div>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) actions.tip(area, text.trim());
      }}
      className="rounded-3xl bg-accent-soft p-5"
    >
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-accent"><Coffee size={16} /> {name} {n}곳을 다녀오셨네요</p>
      <h2 id={`tip-${area}`} className="mt-1.5 break-keep text-lg font-bold leading-snug">전시 보고 어디서 쉬었어요?</h2>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={TIP_MAX}
        rows={2}
        aria-labelledby={`tip-${area}`}
        placeholder="좋았던 맛집이나 카페, 추천 메뉴"
        className="mt-3 block w-full resize-none rounded-2xl border border-line bg-surface p-3.5 text-base outline-none placeholder:text-ink-3 focus:border-accent"
      />
      <div className="mt-2.5 flex gap-2">
        <button type="submit" disabled={!text.trim()} className="min-h-12 flex-1 rounded-2xl bg-accent font-bold text-on-accent disabled:opacity-40">추천 남기기</button>
        <button type="button" onClick={() => actions.tip(area, "")} className="min-h-12 px-4 text-sm font-semibold text-ink-2">다음에</button>
      </div>
    </form>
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
