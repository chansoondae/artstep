"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ArrowLeft, ChevronDown, ExternalLink, Globe, Search, Smartphone } from "lucide-react";
import { Logo } from "@/components/Logo";
import { AREAS } from "@/data/areas";
import { GALLERIES, hasStory, type Gallery } from "@/lib/galleries";
import {
  allExhibitionsOf, closingIn, sameShow, detailOf, EXHIBITIONS_CHECKED_ON, fmtRange, HISTORY_CHECKED_ON, historyOf, type Exhibition,
} from "@/lib/exhibitions";
import { useSeoulToday } from "@/lib/useSeoulToday";

// 관리 화면: 갤러리·미술관과 전시 정보를 한눈에 (읽기 전용, 검색엔진 제외. 수정 기능을 넣을 때는 로그인부터 붙일 것)

const AREA_NAME = Object.fromEntries(AREAS.map((a) => [a.id, a.name]));
const STATUS: Record<Gallery["status"], string> = {
  OPERATIONAL: "운영", CLOSED_TEMPORARILY: "임시휴관", CLOSED_PERMANENTLY: "폐업", NOT_FOUND: "못 찾음", UNKNOWN: "미확인", UNVERIFIED: "미검증",
};

type Row = {
  g: Gallery;
  ex: Exhibition[];
  now: Exhibition[];
  soon: Exhibition[];
  hist: ReturnType<typeof historyOf>;
  details: number;
  closing: number | null;
};

const FILTERS = [
  { id: "all", label: "전체" },
  { id: "now", label: "전시 진행중" },
  { id: "noex", label: "전시 정보 없음" },
  { id: "nohist", label: "2026 이력 없음" },
  { id: "noweb", label: "홈페이지 없음" },
  { id: "nophoto", label: "사진 없음" },
  { id: "approx", label: "좌표 근사치" },
  { id: "closed", label: "휴관·미확인" },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

function exStatus(e: { start: string | null; end: string }, today: string) {
  if (e.end < today) return { t: "종료", c: "bg-line text-ink-3" };
  if (e.start && e.start > today) return { t: "예정", c: "bg-surface text-ink-2 border border-line" };
  const left = Math.round((Date.parse(e.end) - Date.parse(today)) / 864e5);
  if (left <= 7) return { t: left === 0 ? "오늘 마감" : `D-${left}`, c: "bg-[var(--urgent)] text-white" };
  return { t: "진행중", c: "bg-accent text-on-accent" };
}

export default function AdminPage() {
  const today = useSeoulToday();
  const [tab, setTab] = useState<"galleries" | "exhibitions">("galleries");
  const [q, setQ] = useState("");
  const [area, setArea] = useState<string>("all");
  const [filter, setFilter] = useState<FilterId>("all");
  const [open, setOpen] = useState<string | null>(null);

  const rows: Row[] = useMemo(
    () =>
      GALLERIES.map((g) => {
        const ex = allExhibitionsOf(g.id);
        return {
          g, ex,
          now: ex.filter((e) => e.end >= today && (!e.start || e.start <= today)),
          soon: ex.filter((e) => e.start && e.start > today),
          hist: historyOf(g.id),
          details: ex.filter((e) => detailOf(e)).length,
          closing: closingIn(g.id, today),
        };
      }),
    [today],
  );

  const stats = [
    { label: "갤러리·미술관", n: rows.length },
    { label: "운영 중", n: rows.filter((r) => r.g.status === "OPERATIONAL").length },
    { label: "홈페이지 있음", n: rows.filter((r) => r.g.website).length },
    { label: "사진 있음", n: rows.filter((r) => r.g.photo).length },
    { label: "전시 진행중", n: rows.filter((r) => r.now.length).length },
    { label: "전시 상세 있음", n: rows.filter((r) => r.details).length },
    { label: "2026 이력 있음", n: rows.filter((r) => r.hist.length).length },
    { label: "마감 임박", n: rows.filter((r) => r.closing !== null).length },
    { label: "좌표 근사치", n: rows.filter((r) => r.g.approx).length },
  ];

  const qq = q.trim().toLowerCase();
  const match = (r: Row) =>
    (area === "all" || r.g.area === area) &&
    (!qq || [r.g.name, r.g.address, r.g.neighborhood, ...r.ex.map((e) => e.title + " " + (e.artist ?? "")), ...r.hist.map((e) => e.title)].join(" ").toLowerCase().includes(qq)) &&
    (filter === "all" ||
      (filter === "now" && r.now.length > 0) ||
      (filter === "noex" && r.ex.length === 0) ||
      (filter === "nohist" && r.hist.length === 0) ||
      (filter === "noweb" && !r.g.website) ||
      (filter === "nophoto" && !r.g.photo) ||
      (filter === "approx" && r.g.approx) ||
      (filter === "closed" && r.g.status !== "OPERATIONAL"));
  const list = rows.filter(match);

  const allEx = useMemo(
    () =>
      rows
        .flatMap((r) => [
          ...r.ex.map((e) => ({ g: r.g, title: e.title, artist: e.artist, start: e.start, end: e.end, url: e.url, src: "현재 목록", detail: Boolean(detailOf(e)) })),
          ...r.hist.filter((h) => !r.ex.some((e) => e.title === h.title || (h.end >= EXHIBITIONS_CHECKED_ON && sameShow(e, h)))).map((h) => ({ g: r.g, title: h.title, artist: h.artist, start: h.start, end: h.end, url: h.url, src: "2026 이력", detail: false })),
        ])
        .sort((a, b) => b.end.localeCompare(a.end)),
    [rows],
  );
  const exList = allEx.filter(
    (e) => (area === "all" || e.g.area === area) && (!qq || [e.title, e.artist ?? "", e.g.name].join(" ").toLowerCase().includes(qq)),
  );

  return (
    <>
    {/* 상단 바: 스크롤해도 늘 보이는 '앱으로 돌아가기' */}
    <nav className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="아트프렌즈 홈">
          <Logo />
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[10px] font-bold tracking-[0.12em] text-paper">ADMIN</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-bold text-on-accent shadow-sm transition hover:brightness-110 active:scale-95"
          >
            <ArrowLeft size={16} /> 앱으로 돌아가기
          </Link>
        </div>
      </div>
    </nav>
    <main className="mx-auto max-w-[1400px] px-6 py-8 text-ink">
      <header>
        <h1 className="text-3xl font-bold">갤러리·전시 현황</h1>
        <p className="mt-1 text-sm text-ink-3">
          오늘 {today} · 현재 전시 확인 {EXHIBITIONS_CHECKED_ON} · 2026 이력 확인 {HISTORY_CHECKED_ON}
        </p>
      </header>

      <section className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-surface px-3 py-2.5">
            <p className="text-2xl font-bold tabular-nums">{s.n}</p>
            <p className="text-[11px] text-ink-3">{s.label}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-surface p-1">
          {(["galleries", "exhibitions"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t ? "bg-accent text-on-accent" : "text-ink-2"}`}>
              {t === "galleries" ? `갤러리 ${list.length}` : `전시 ${exList.length}`}
            </button>
          ))}
        </div>
        <label className="flex min-w-60 flex-1 items-center gap-2 rounded-full bg-surface px-4 py-2">
          <Search size={16} className="text-ink-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="이름·주소·전시·작가 검색" className="w-full bg-transparent text-sm outline-none" />
        </label>
        <select value={area} onChange={(e) => setArea(e.target.value)} className="rounded-full bg-surface px-4 py-2 text-sm">
          <option value="all">모든 동네</option>
          {AREAS.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
      </div>

      {tab === "galleries" ? (
        <>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button key={f.id} onClick={() => setFilter(f.id)} className={`rounded-full px-3 py-1 text-xs font-semibold ${filter === f.id ? "bg-ink text-paper" : "bg-surface text-ink-2"}`}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="mt-3 overflow-x-auto rounded-2xl bg-surface">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="text-[11px] uppercase tracking-wider text-ink-3">
                <tr className="border-b border-line">
                  <th className="px-3 py-2.5">이름</th>
                  <th className="px-3">동네</th>
                  <th className="px-3">상태</th>
                  <th className="px-3">현재 전시</th>
                  <th className="px-3 text-center">예정</th>
                  <th className="px-3 text-center">상세</th>
                  <th className="px-3 text-center">2026 이력</th>
                  <th className="px-3 text-center">사진</th>
                  <th className="px-3 text-center">좌표</th>
                  <th className="px-3">링크</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const isOpen = open === r.g.id;
                  return (
                    <Fragment key={r.g.id}>
                      <tr onClick={() => setOpen(isOpen ? null : r.g.id)} className={`cursor-pointer border-b border-line/60 hover:bg-paper ${isOpen ? "bg-paper" : ""}`}>
                        <td className="px-3 py-2.5">
                          <span className="flex items-center gap-1.5 font-semibold">
                            <ChevronDown size={14} className={`shrink-0 text-ink-3 transition ${isOpen ? "rotate-180" : "-rotate-90"}`} />
                            {r.g.name}
                            {hasStory(r.g) && <span className="text-[10px] font-normal text-ink-3">해설</span>}
                          </span>
                        </td>
                        <td className="px-3 text-ink-2">{AREA_NAME[r.g.area]}<span className="text-ink-3"> · {r.g.neighborhood}</span></td>
                        <td className="px-3">
                          <span className={r.g.status === "OPERATIONAL" ? "text-ink-2" : "font-semibold text-[var(--urgent)]"}>{STATUS[r.g.status]}</span>
                        </td>
                        <td className="max-w-[320px] px-3">
                          {r.now.length ? (
                            <span className="flex items-center gap-1.5">
                              {r.closing !== null && <span className="shrink-0 rounded bg-[var(--urgent)] px-1.5 text-[10px] font-bold text-white">D-{r.closing}</span>}
                              <span className="truncate">{r.now.map((e) => e.title).join(" · ")}</span>
                            </span>
                          ) : (
                            <span className="text-ink-3">—</span>
                          )}
                        </td>
                        <td className="px-3 text-center tabular-nums">{r.soon.length || <span className="text-ink-3">·</span>}</td>
                        <td className="px-3 text-center tabular-nums">{r.ex.length ? `${r.details}/${r.ex.length}` : <span className="text-ink-3">·</span>}</td>
                        <td className="px-3 text-center tabular-nums">{r.hist.length || <span className="text-ink-3">·</span>}</td>
                        <td className="px-3 text-center">{r.g.photo ? "✓" : <span className="text-ink-3">✗</span>}</td>
                        <td className="px-3 text-center">{r.g.approx ? <span className="text-[var(--urgent)]">근사</span> : "✓"}</td>
                        <td className="px-3" onClick={(e) => e.stopPropagation()}>
                          <LinkBadges g={r.g} />
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="border-b border-line bg-paper">
                          <td colSpan={10} className="px-6 py-4">
                            <GalleryDetail r={r} today={today} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
            {!list.length && <p className="p-6 text-center text-sm text-ink-3">조건에 맞는 곳이 없어요</p>}
          </div>
        </>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl bg-surface">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-ink-3">
              <tr className="border-b border-line">
                <th className="px-3 py-2.5">상태</th>
                <th className="px-3">기간</th>
                <th className="px-3">전시</th>
                <th className="px-3">작가</th>
                <th className="px-3">갤러리</th>
                <th className="px-3">출처</th>
                <th className="px-3 text-center">상세</th>
              </tr>
            </thead>
            <tbody>
              {exList.map((e, i) => {
                const st = exStatus(e, today);
                return (
                  <tr key={e.g.id + e.title + i} className="border-b border-line/60 hover:bg-paper">
                    <td className="px-3 py-2"><span className={`rounded px-1.5 py-0.5 text-[11px] font-bold ${st.c}`}>{st.t}</span></td>
                    <td className="whitespace-nowrap px-3 tabular-nums text-ink-2">{fmtRange(e)}</td>
                    <td className="max-w-[380px] px-3">
                      {e.url ? <a href={e.url} target="_blank" rel="noreferrer" className="font-semibold hover:text-accent">{e.title}</a> : <span className="font-semibold">{e.title}</span>}
                    </td>
                    <td className="max-w-[200px] truncate px-3 text-ink-2">{e.artist ?? ""}</td>
                    <td className="px-3"><Link href={`/gallery/${e.g.id}`} className="text-ink-2 hover:text-accent">{e.g.name}</Link></td>
                    <td className="px-3 text-xs text-ink-3">{e.src}</td>
                    <td className="px-3 text-center">{e.detail ? "✓" : <span className="text-ink-3">·</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
    </>
  );
}

/** 링크 뱃지: 앱 화면 · 공식 홈페이지 · 네이버 지도 — 색과 아이콘으로 구분 */
function LinkBadges({ g }: { g: Gallery }) {
  const base = "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none transition hover:brightness-110";
  return (
    <span className="flex items-center gap-1">
      <Link href={`/gallery/${g.id}`} title="앱의 갤러리 화면" className={`${base} bg-accent text-on-accent`}>
        <Smartphone size={11} strokeWidth={2.5} /> 앱
      </Link>
      {g.website ? (
        <a href={g.website} target="_blank" rel="noreferrer" title={g.website} className={`${base} border border-ink-3/40 bg-surface text-ink-2`}>
          <Globe size={11} strokeWidth={2.5} /> 공식
        </a>
      ) : (
        <span className={`${base} border border-dashed border-line text-ink-3`} title="홈페이지 없음">
          <Globe size={11} /> 없음
        </span>
      )}
      <a href={g.naverLink} target="_blank" rel="noreferrer" title="네이버 지도" className={`${base} bg-[#03c75a] text-white`}>
        <span className="font-black">N</span> 네이버
      </a>
    </span>
  );
}

function GalleryDetail({ r, today }: { r: Row; today: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr_280px]">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-3">전시 목록 ({r.ex.length})</h3>
        <ul className="mt-2 space-y-2">
          {r.ex.map((e) => {
            const st = exStatus(e, today);
            const d = detailOf(e);
            return (
              <li key={e.title} className="flex gap-3 rounded-xl bg-surface p-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element -- 관리용 썸네일 */}
                {e.image ? <img src={e.image} alt="" className="size-16 shrink-0 rounded-lg object-cover" /> : <div className="size-16 shrink-0 rounded-lg bg-line" />}
                <div className="min-w-0 text-sm">
                  <p className="flex items-center gap-1.5">
                    <span className={`rounded px-1.5 text-[10px] font-bold ${st.c}`}>{st.t}</span>
                    <span className="text-xs tabular-nums text-ink-3">{fmtRange(e)}</span>
                  </p>
                  <a href={e.url} target="_blank" rel="noreferrer" className="mt-0.5 flex items-center gap-1 font-semibold hover:text-accent">
                    {e.title} <ExternalLink size={12} className="shrink-0" />
                  </a>
                  {e.artist && <p className="text-xs text-ink-2">{e.artist}</p>}
                  <p className="mt-0.5 text-[11px] text-ink-3">
                    {d ? `소개 ${d.intro.join("").length}자 (${d.lang}) · 작품 ${d.works.length}장` : "상세 없음"}
                  </p>
                </div>
              </li>
            );
          })}
          {!r.ex.length && <li className="text-sm text-ink-3">수집된 전시 없음</li>}
        </ul>
      </div>
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-ink-3">2026 이력 ({r.hist.length})</h3>
        <ul className="mt-2 divide-y divide-line rounded-xl bg-surface text-sm">
          {r.hist.map((h) => (
            <li key={h.title + h.end} className="flex gap-3 px-3 py-2">
              <span className="w-44 shrink-0 text-xs tabular-nums text-ink-3">{fmtRange(h)}</span>
              <span className="min-w-0">
                <span className="font-semibold">{h.title}</span>
                {h.artist && <span className="text-ink-2"> · {h.artist}</span>}
              </span>
            </li>
          ))}
          {!r.hist.length && <li className="px-3 py-2 text-ink-3">아직 없음</li>}
        </ul>
      </div>
      <dl className="space-y-1.5 text-xs text-ink-2">
        <div><dt className="inline font-bold text-ink-3">주소 </dt><dd className="inline">{r.g.address}</dd></div>
        <div><dt className="inline font-bold text-ink-3">좌표 </dt><dd className="inline tabular-nums">{r.g.lat.toFixed(5)}, {r.g.lng.toFixed(5)}{r.g.approx ? " (근사)" : ""}</dd></div>
        <div><dt className="inline font-bold text-ink-3">홈페이지 </dt><dd className="inline break-all">{r.g.website ?? "없음"}</dd></div>
        <div><dt className="inline font-bold text-ink-3">ID </dt><dd className="inline">{r.g.id}</dd></div>
        {r.g.hours?.text && (
          <div>
            <dt className="font-bold text-ink-3">운영 시간</dt>
            {r.g.hours.text.map((t) => <dd key={t}>{t}</dd>)}
          </div>
        )}
      </dl>
    </div>
  );
}
