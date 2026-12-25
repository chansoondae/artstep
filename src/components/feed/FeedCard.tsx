"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { Bookmark, Check, ChevronRight, Coffee, Ellipsis, Eye, EyeOff, Footprints, Utensils, type LucideIcon } from "lucide-react";
import { GalleryPhoto } from "@/components/GalleryPhoto";
import { Avatar, Photos } from "@/components/food/FoodPostCard";
import { FaceAvatar } from "@/components/steps/FaceAvatar";
import { AREA_BY_ID, type AreaId } from "@/data/areas";
import ratios from "@/data/exhibition-ratios.json";
import { closingLabel, fmtRange, onViewNow } from "@/lib/exhibitions";
import { areaProgress, likelySeen, type FeedItem, type FeedRecords, type SeenShow, type Why } from "@/lib/feed/compose";
import { peopleCount, sampleComments, SOCIAL_IS_SAMPLE } from "@/lib/feed/social";
import { FOOD_BY_ID, ZONE_NAME } from "@/lib/food";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { seenKey } from "@/lib/visits";

/** 전시 이미지의 가로/세로 (scripts/exhibition-ratios.mjs) */
const RATIO: Record<string, number | undefined> = ratios;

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

/** 아주 좁은 화면에서는 제목 자리를 위해 아이콘을 뺌 */
const PILL = "flex h-11 items-center justify-center gap-1 rounded-full px-3 text-sm max-[359px]:[&>svg]:hidden font-bold tabular-nums transition active:scale-95";
/** 기록은 누른 순서대로 쌓임 */
const nthOf = (records: object, key: string) => Object.keys(records).indexOf(key) + 1;
const clamp = (r: number, min: number, max: number) => Math.min(max, Math.max(min, r));

const Sample = () => <span className="ml-1 rounded-full border border-line px-1.5 text-[11px] text-ink-3">예시</span>;

type PostProps = {
  href: string;
  title: string;
  /** 제목 아래 한 줄: 장소와 지금 볼 이유 */
  sub: string;
  /** 사진. 화면 폭을 꽉 채움 */
  media: ReactNode;
  badge?: ReactNode;
  caption?: ReactNode;
  /** 맨 아래 작은 줄: 사람 수, 추천 이유 */
  meta: ReactNode;
  /** 무엇을 인증하는지 (읽어 주는 말) */
  label: string;
  /** 인증했다면 내 기록에서 몇 번째인지 */
  nth: number;
  Icon: LucideIcon;
  done: boolean;
  wanted: boolean;
  onDone: () => void;
  onWant: () => void;
  onHide: () => void;
  children?: ReactNode;
};

/**
 * 갤러리·전시·맛집 게시물의 공통 틀. 사진이 주인공이고 글은 세 줄까지.
 * 인증과 저장은 같은 모양으로 나란히 두되 가장 자주 누를 '인증'에만 색을 주고, 숨기기는 ⋯ 안에
 */
function Post({ href, title, sub, media, badge, caption, meta, label, nth, Icon, done, wanted, onDone, onWant, onHide, children }: PostProps) {
  const [menu, setMenu] = useState(false);
  return (
    <article className="-mx-4">
      <div className="relative bg-line">
        {media}
        {badge && <span className="pointer-events-none absolute left-3 top-3">{badge}</span>}
      </div>
      <div className="flex items-start gap-2.5 px-4 pt-3">
        <Link href={href} className="min-w-0 flex-1">
          <h2 className="line-clamp-2 break-keep text-[17px] font-bold leading-snug">{title}</h2>
          <p className="mt-0.5 truncate text-sm text-ink-2">{sub}</p>
        </Link>
        <div className="flex shrink-0 gap-1.5">
          <button
            onClick={onDone}
            aria-pressed={done}
            aria-label={`${title} ${label} 인증`}
            className={`${PILL} ${done ? "feed-pop bg-accent text-on-accent" : "bg-accent-soft text-accent"}`}
          >
            {done ? <><Check size={16} strokeWidth={3} /> {nth}번째</> : <><Icon size={16} /> 인증</>}
          </button>
          <button onClick={onWant} aria-pressed={wanted} aria-label={`${title} 저장`} className={`${PILL} bg-surface ${wanted ? "feed-pop text-accent" : "text-ink-2"}`}>
            <Bookmark size={16} fill={wanted ? "currentColor" : "none"} /> 저장
          </button>
        </div>
      </div>
      {caption}
      <div className="relative flex items-center pl-4 pr-1.5 text-[13px] text-ink-3">
        <p className="min-w-0 flex-1 truncate">{meta}</p>
        <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={`${title} 더 보기`} className="grid h-10 w-11 shrink-0 place-items-center rounded-full active:bg-accent-soft">
          <Ellipsis size={20} />
        </button>
        {menu && (
          <>
            <button aria-label="메뉴 닫기" onClick={() => setMenu(false)} className="fixed inset-0 z-10 cursor-default" />
            <button onClick={onHide} className="feed-open absolute bottom-10 right-3 z-20 flex min-h-12 items-center gap-2 rounded-2xl border border-line bg-surface px-4 text-sm font-semibold text-ink shadow-card">
              <EyeOff size={18} /> 관심 없어요
            </button>
          </>
        )}
      </div>
      {children}
    </article>
  );
}

function FoodCard({ item, records, actions, first }: Props & { item: Extract<FeedItem, { kind: "food" }> }) {
  const f = FOOD_BY_ID[item.uid];
  if (!f) return null;
  if (records.hidden[f.id]) return <Hidden title={f.name} onUndo={() => actions.hide(f.id)} />;
  const cafe = f.kind === "cafe";
  const [r] = f.reviews;
  const [, w, h] = f.photos[0];
  return (
    <Post
      href={`/food#${f.id}`}
      title={f.name}
      sub={`${f.type} · ${ZONE_NAME[f.zone]}`}
      media={<Photos post={f} first={first} ratio={clamp(w / h, 0.8, 4 / 3)} counter={false} />}
      caption={
        <p className="mt-2 flex gap-2 px-4 text-sm leading-relaxed">
          <Avatar r={r} className="mt-px size-5" />
          <span className="line-clamp-2 break-keep"><b>{r.by}</b> {f.pitch}</span>
        </p>
      }
      meta={item.reason}
      label="다녀왔어요"
      nth={nthOf(records.ate, f.id)}
      Icon={cafe ? Coffee : Utensils}
      done={Boolean(records.ate[f.id])}
      wanted={Boolean(records.want[f.id])}
      onDone={() => actions.eat(f.id)}
      onWant={() => actions.want(f.id)}
      onHide={() => actions.hide(f.id)}
    />
  );
}

function PlaceCard({ item, records, actions, today, first }: Props & { item: Extract<FeedItem, { why: Why }> }) {
  const g = GALLERY_BY_ID[item.gid];
  const show = item.kind === "show" ? item.show : null;
  const title = show ? show.title : g.name;
  const place = g.area === "etc" ? (g.gu ?? g.neighborhood) : AREA_BY_ID[g.area].name;
  if (records.hidden[item.uid]) return <Hidden title={title} onUndo={() => actions.hide(item.uid)} />;

  const done = show ? Boolean(records.seen[seenKey(g.id, show.title)]) : Boolean(records.visits[g.id]);
  const left = show ? Math.round((Date.parse(show.end) - Date.parse(today)) / 864e5) : null;
  const now = show ? undefined : onViewNow(g.id, today)[0];
  const n = (peopleCount(item) + Number(done)).toLocaleString("ko-KR");

  return (
    <Post
      href={`/gallery/${g.id}`}
      title={title}
      sub={show ? `${g.name} · ${Number(show.end.slice(5, 7))}.${Number(show.end.slice(8))}까지` : now ? `${place} · 지금 ${now.title}` : place}
      media={
        <Link href={`/gallery/${g.id}`} tabIndex={-1} aria-hidden className="relative block overflow-hidden" style={{ aspectRatio: show?.image ? clamp(RATIO[show.image] ?? 4 / 3, 0.8, 1.6) : 4 / 3 }}>
          {show?.image ? (
            <Image src={show.image} alt="" fill loading={first ? "eager" : "lazy"} sizes="(max-width: 480px) 100vw, 480px" className="object-cover" />
          ) : (
            <GalleryPhoto g={g} w={1000} className="size-full object-cover" />
          )}
        </Link>
      }
      badge={left !== null && left <= 7 && <span className="rounded-full bg-[var(--urgent-strong)] px-2.5 py-1 text-xs font-bold text-white">{closingLabel(left)}</span>}
      caption={
        <ul className="mt-2 space-y-1 px-4 text-sm">
          {sampleComments(item).map(({ by, text }) => (
            <li key={by.nick} className="flex items-center gap-2">
              <FaceAvatar face={by.face} size={20} shape={by.shape} />
              <span className="min-w-0 truncate"><b>{by.nick}</b> {text}</span>
              {SOCIAL_IS_SAMPLE && <span className="-ml-1 shrink-0"><Sample /></span>}
            </li>
          ))}
        </ul>
      }
      meta={
        <>
          <b className="tabular-nums text-ink-2">{n}명</b>이 {show ? "봤어요" : "다녀왔어요"}
          {SOCIAL_IS_SAMPLE && <Sample />} · {item.reason}
        </>
      }
      label={show ? "봤어요" : "다녀왔어요"}
      nth={show ? nthOf(records.seen, seenKey(g.id, show.title)) : nthOf(records.visits, g.id)}
      Icon={show ? Eye : Footprints}
      done={done}
      wanted={Boolean(records.want[item.uid])}
      onDone={() => (show ? actions.see(g.id, show) : actions.visit(g.id))}
      onWant={() => actions.want(item.uid)}
      onHide={() => actions.hide(item.uid)}
    >
      {/* 다녀왔다고 누르면 그 자리에서 본 전시까지 */}
      {!show && done && <Follow gid={g.id} records={records} actions={actions} today={today} />}
    </Post>
  );
}

function Follow({ gid, ...rest }: Pick<Props, "records" | "actions" | "today"> & { gid: string }) {
  const { records, today } = rest;
  const shows = likelySeen(gid, today).slice(0, 3);
  const area = GALLERY_BY_ID[gid].area;
  const { name, n } = areaProgress(area, records.visits);
  return (
    <div className="feed-open mx-4 mt-1 rounded-2xl bg-surface px-4 pb-2 pt-3.5">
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
