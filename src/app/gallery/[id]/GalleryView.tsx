"use client";

import Link from "next/link";
import { useRef } from "react";
import { useRouter } from "next/navigation";
import { Footprints, ChevronLeft, ExternalLink, Globe, Home, MapPin, Navigation, Pencil, Share } from "lucide-react";
import { AREA_BY_ID } from "@/data/areas";
import { directionsUrl, GALLERY_BY_ID, galleriesIn, mapsSearchUrl, storyOf } from "@/lib/galleries";
import { GalleryPhoto } from "@/components/GalleryPhoto";
import { AreaListSheet } from "@/components/AreaListSheet";
import { GalleryMap } from "@/components/GalleryMap";
import { OpeningHours } from "@/components/OpeningHours";
import { setVisit, useVisits } from "@/lib/visits";
import { step } from "@/lib/step";
import { useSeoulToday } from "@/lib/useSeoulToday";
import { CurrentExhibitions } from "@/components/CurrentExhibitions";
import { PastExhibitions } from "@/components/PastExhibitions";

export function GalleryView({ id }: { id: string }) {
  const g = GALLERY_BY_ID[id];
  const a = AREA_BY_ID[g.area];
  const router = useRouter();
  const mapRef = useRef<HTMLDivElement>(null);
  const visits = useVisits();
  const visitedOn = visits[g.id];
  const story = storyOf(g).replace(`${g.name}. `, "");
  const siblings = galleriesIn(g.area);
  const idx = siblings.findIndex((s) => s.id === g.id);

  const share = async () => {
    const data = { title: g.name, text: `${g.name} — 아트프렌즈`, url: location.href };
    if (navigator.share) await navigator.share(data).catch(() => {});
    else {
      await navigator.clipboard?.writeText(location.href);
      alert("링크를 복사했어요");
    }
  };

  return (
    <main className="bg-surface">
      <header className="sticky top-0 z-20 flex items-center justify-between bg-surface/95 px-3 pb-2 pt-[max(env(safe-area-inset-top),10px)] backdrop-blur">
        <button
          onClick={() => (history.length > 1 ? router.back() : router.push(`/area/${g.area}`))}
          aria-label="뒤로"
          className="p-1.5"
        >
          <ChevronLeft size={28} />
        </button>
        <div className="flex items-center gap-1">
          <button onClick={share} aria-label="공유" className="p-2">
            <Share size={22} />
          </button>
          <Link href="/" aria-label="홈" className="p-2">
            <Home size={22} />
          </Link>
        </div>
      </header>

      <div className="relative aspect-[4/3] bg-accent-soft">
        <GalleryPhoto g={g} w={1000} className="absolute inset-0 h-full w-full object-cover" />
        {g.photo && <span className="absolute bottom-2 left-3 text-[10px] text-white/80 drop-shadow">Photo: Google</span>}
        <div className="absolute -bottom-9 right-4 flex gap-3">
          {/* 방문 인증: 이 페이지의 주 버튼 */}
          <button
            onClick={() => step(g.id)}
            aria-pressed={Boolean(visitedOn)}
            aria-label={visitedOn ? `${g.name} 방문 표시 지우기` : `${g.name} 다녀왔어요`}
            className={`flex h-[76px] items-center gap-2.5 rounded-full px-6 font-bold shadow-card transition-[transform,background-color] active:scale-95 ${
              visitedOn ? "bg-surface text-accent ring-2 ring-accent" : "bg-accent text-on-accent"
            }`}
          >
            <Footprints size={28} strokeWidth={visitedOn ? 2.6 : 2} />
            <span className="flex flex-col items-start leading-tight">
              <span className="text-[17px]">{visitedOn ? "다녀왔어요" : "가 봤어요"}</span>
              <span className="text-xs font-semibold opacity-75">{visitedOn ? `${visitedOn.replaceAll("-", ".")}` : "여기 다녀왔다면"}</span>
            </span>
          </button>
          <RoundBtn onClick={() => mapRef.current?.scrollIntoView({ behavior: "smooth" })} label="지도">
            <MapPin size={26} />
          </RoundBtn>
        </div>
      </div>

      <article className="px-5 pb-8 pt-12">
        <p className="text-sm font-semibold text-accent">
          {a.name} · {idx + 1}/{siblings.length}
        </p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight">{g.name}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink-2">
          <span>#{g.neighborhood}</span>
          {g.gu && <span>#{g.gu}</span>}
          {a.tags.slice(0, 2).map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <VisitDate id={g.id} />

        <p className="mt-6 text-[17px] leading-8 text-ink-2">{story}</p>

        <CurrentExhibitions galleryId={g.id} />
        <PastExhibitions galleryId={g.id} />

        <dl className="mt-8 space-y-3 rounded-2xl bg-paper p-4 text-sm">
          <div className="flex gap-3">
            <dt className="w-12 shrink-0 font-bold text-accent">주소</dt>
            <dd className="text-ink-2">{g.address}</dd>
          </div>
          <OpeningHours g={g} />
          {g.status === "CLOSED_TEMPORARILY" && (
            <div className="flex gap-3">
              <dt className="w-12 shrink-0 font-bold text-accent">상태</dt>
              <dd className="text-ink-2">임시 휴관 중 (Google 기준)</dd>
            </div>
          )}
        </dl>

        <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-semibold">
          <ActionLink href={directionsUrl(g)} icon={<Navigation size={18} />}>길찾기</ActionLink>
          <ActionLink href={mapsSearchUrl(g)} icon={<ExternalLink size={18} />}>Google 지도</ActionLink>
          {g.website ? (
            <ActionLink href={g.website} icon={<Globe size={18} />}>웹사이트</ActionLink>
          ) : (
            <ActionLink href={g.naverLink} icon={<Globe size={18} />}>네이버 지도</ActionLink>
          )}
        </div>

        <div ref={mapRef} className="scroll-mt-20 pt-8">
          <h2 className="mb-3 text-lg font-bold">위치</h2>
          <GalleryMap galleries={[g]} center={[g.lat, g.lng]} zoom={g.approx ? 15 : 17} selectedId={g.id} fit={false} className="h-64" />
        </div>

        <nav className="mt-8 grid grid-cols-[1fr_auto_1fr] gap-2 text-sm">
          {idx > 0 ? (
            <Link href={`/gallery/${siblings[idx - 1].id}`} className="truncate rounded-xl bg-accent-soft px-3 py-3 text-accent">
              ‹ {siblings[idx - 1].name}
            </Link>
          ) : (
            <span />
          )}
          <AreaListSheet current={g} />
          {idx < siblings.length - 1 && (
            <Link href={`/gallery/${siblings[idx + 1].id}`} className="truncate rounded-xl bg-accent-soft px-3 py-3 text-right text-accent">
              {siblings[idx + 1].name} ›
            </Link>
          )}
        </nav>
      </article>
    </main>
  );
}

/** 다녀온 날 고치기 (가 봤어요를 누른 뒤에만) */
function VisitDate({ id }: { id: string }) {
  const visitedOn = useVisits()[id];
  const today = useSeoulToday();
  if (!visitedOn) return null;
  return (
    <div className="mt-5 flex text-sm font-semibold">
        <label className="relative flex items-center gap-1.5 rounded-full border border-line px-4 py-2.5 text-ink-2 focus-within:border-accent">
          <Pencil size={15} /> 다녀온 날 고치기
          <input
            type="date"
            value={visitedOn}
            max={today}
            onClick={(e) => e.currentTarget.showPicker?.()}
            onChange={(e) => {
              const d = e.target.value;
              if (d && d <= today) setVisit(id, d);
            }}
            aria-label="다녀온 날"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
    </div>
  );
}

function RoundBtn({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex size-[76px] flex-col items-center justify-center gap-0.5 rounded-full bg-surface text-xs font-semibold shadow-card transition-transform active:scale-95"
    >
      {children}
      {label}
    </button>
  );
}

function ActionLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex flex-col items-center gap-1 rounded-xl border border-line py-3 text-ink-2 active:bg-accent-soft"
    >
      <span className="text-accent">{icon}</span>
      {children}
    </a>
  );
}
