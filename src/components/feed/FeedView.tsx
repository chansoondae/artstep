"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { FlaskConical, X } from "lucide-react";
import { compose, likelySeen, PAGE, type FeedItem, type FeedRecords } from "@/lib/feed/compose";
import { hash, type Model } from "@/lib/feed/model";
import { clearSavedFood, toggleSavedFood, useSavedFood } from "@/lib/foodSaved";
import { FOOD_BY_ID } from "@/lib/food";
import { NO_PREFS, clearMyPasses, memoryPasses, myPasses, setFeedPrefs, useFeedPrefs, type Passes } from "@/lib/feed/prefs";
import { EXHIBITIONS_CHECKED_ON, todayISO } from "@/lib/exhibitions";
import { see, step } from "@/lib/step";
import { computeProgress } from "@/lib/progress";
import { useKept } from "@/lib/useKept";
import { restore, seenKey, useSeen, useVisits } from "@/lib/visits";
import { FeedCard, type FeedActions } from "./FeedCard";
import { FeedProfile } from "./FeedProfile";

type Personas = { three: string[]; many: string[] };
const DEV = process.env.NODE_ENV !== "production";
type Mode = "me" | "new" | "three" | "many";

/** 이 브라우저의 체크 기록을 모두 지우고 처음부터. 이름표와 테마는 그대로 */
function resetMine(done: () => void) {
  if (!confirm("이 브라우저에 저장된 다녀온 갤러리, 본 전시, 저장(맛집 피드와 지도에서 저장한 곳 포함), 숨기기, 맛집 기록을 모두 지울까요? 되돌릴 수 없어요.")) return;
  restore({ visits: {}, seen: {} });
  setFeedPrefs(NO_PREFS);
  clearSavedFood();
  clearMyPasses();
  done();
}

/** counts: 예시 이용자마다 다녀온 갤러리 수 (순위용). ticker: 서버에서 만든 '지금 본 사람들' 띠 */
export function FeedView({ model, personas, counts, ticker }: { model: Model; personas: Personas; counts: number[]; ticker: ReactNode }) {
  // 개발 서버는 예시 16곳이 먼저. 배포된 사이트는 누른 기록이 저장되도록 늘 본인 기록
  const [mode, setMode] = useKept<Mode>("feed-mode", DEV ? "many" : "me");
  const [round, setRound] = useKept("feed-round", 0); // 초기화할 때마다 내 피드를 새로
  const [open, setOpen] = useState(false);
  const modes: [Mode, string][] = [["many", `예시 ${personas.many.length}곳`], ["three", `예시 ${personas.three.length}곳`], ["new", "처음 온 사람"], ["me", "내 기록"]];
  // 개발 서버에서만 보이는 시험 메뉴. 화면을 가리지 않게 오른쪽 아래 작은 버튼으로. 누르면 위로 펼쳐짐
  const tools = (
    <div className="pointer-events-none fixed inset-x-0 z-30" style={{ bottom: "calc(var(--nav-h) + var(--safe-b) + 12px)" }}>
      <div className="app-col flex flex-col items-end gap-2 px-3">
        {open && (
          <section id="feed-tools" aria-label="체험 도구" className="feed-open pointer-events-auto w-52 rounded-2xl border border-line bg-surface p-2 shadow-card">
            {modes.map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  setMode(id);
                  setOpen(false);
                  window.scrollTo({ top: 0 });
                }}
                aria-pressed={mode === id}
                className={`block min-h-11 w-full rounded-xl px-3 text-left text-sm ${mode === id ? "bg-accent-soft font-bold text-accent" : "text-ink-2"}`}
              >
                {label}
              </button>
            ))}
            {mode === "me" && (
              <button onClick={() => resetMine(() => setRound(round + 1))} className="block min-h-11 w-full rounded-xl px-3 text-left text-sm text-ink-2">
                내 기록 초기화
              </button>
            )}
            <nav aria-label="개발 중" className="mt-1 border-t border-line pt-1 text-sm text-ink-2">
              <Link href="/food" className="flex min-h-11 items-center px-3">맛집·카페 피드</Link>
              <Link href="/docs/feed" className="flex min-h-11 items-center px-3">피드 설계 문서</Link>
              <a href="https://claude.ai/artifact/8mbcU2Y2ph4f4ZoU8E3s6V" target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-3">추천 피드 기획서</a>
            </nav>
            <p className="mt-1 border-t border-line px-3 pb-1 pt-2 text-xs text-ink-3">{mode === "me" ? "이 브라우저에 저장된 기록이에요" : "지어낸 예시 기록이에요"}</p>
          </section>
        )}
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="feed-tools"
          aria-label={`체험 도구 · ${modes.find(([id]) => id === mode)![1]}`}
          className="pointer-events-auto grid size-11 place-items-center rounded-full border border-line bg-surface text-ink-2 shadow-card"
        >
          {open ? <X size={20} /> : <FlaskConical size={20} />}
        </button>
      </div>
    </div>
  );
  const list = { model, ticker, counts: mode === "me" ? null : counts };

  return (
    <main className="px-4">
      <h1 className="sr-only">전시, 어디까지 가 봤니?</h1>
      {mode === "me" ? <MyFeed key={round} id={`me-${round}`} {...list} /> : <PersonaFeed key={mode} id={mode} start={mode === "new" ? [] : personas[mode]} {...list} />}
      {DEV && tools}
    </main>
  );
}

type ListProps = { model: Model; ticker: ReactNode; counts: number[] | null };

const toggled = <T,>(o: Record<string, T>, key: string, value: T) => {
  const next = { ...o };
  if (key in next) delete next[key];
  else next[key] = value;
  return next;
};

/** 이 기기의 실제 기록으로 */
function MyFeed(props: ListProps & { id: string }) {
  const visits = useVisits();
  const seen = useSeen();
  const prefs = useFeedPrefs();
  const savedFood = useSavedFood(); // 맛집 저장은 /food·지도의 저장과 같은 곳에 둠
  const want: FeedRecords["want"] = { ...prefs.want, ...Object.fromEntries(Object.keys(savedFood).map((id) => [id, true as const])) };
  const actions: FeedActions = {
    visit: (id) => step(id, false),
    see: (id, e) => see(id, e.title, e.end, false),
    want: (key) => (FOOD_BY_ID[key] ? toggleSavedFood(key) : setFeedPrefs({ want: toggled(prefs.want, key, true) })),
    hide: (key) => setFeedPrefs({ hidden: toggled(prefs.hidden, key, true) }),
    eat: (id) => setFeedPrefs({ ate: toggled(prefs.ate, id, true) }),
  };
  return <FeedList passes={myPasses} records={{ visits, seen, ...prefs, want }} actions={actions} {...props} />;
}

/** 체험용 프로필이 본 전시: 다녀온 갤러리마다 봤을 만한 전시 셋 중 절반쯤을 임의로 */
const demoSeen = (visited: string[]) =>
  Object.fromEntries(
    visited
      .flatMap((g) => likelySeen(g, EXHIBITIONS_CHECKED_ON).slice(0, 3).map((e) => seenKey(g, e.title)))
      .filter((k) => hash(`seen/${k}`) < 0.5)
      .map((k) => [k, "예시"]),
  );

/** 체험용 프로필: 메모리에만 두어 실제 기록은 건드리지 않음 */
function PersonaFeed({ id, start, ...props }: ListProps & { id: string; start: string[] }) {
  const [r, set] = useKept<FeedRecords>(`feed-records-${id}`, { visits: Object.fromEntries(start.map((g) => [g, "예시"])), seen: demoSeen(start), ...NO_PREFS });
  const [passes] = useState(memoryPasses);
  const actions: FeedActions = {
    visit: (g) => set({ ...r, visits: toggled(r.visits, g, "예시") }),
    see: (g, e) => set({ ...r, visits: { ...r.visits, [g]: "예시" }, seen: toggled(r.seen, seenKey(g, e.title), "예시") }),
    want: (key) => set({ ...r, want: toggled(r.want, key, true) }),
    hide: (key) => set({ ...r, hidden: toggled(r.hidden, key, true) }),
    eat: (id) => set({ ...r, ate: toggled(r.ate, id, true) }),
  };
  return <FeedList id={id} passes={passes} records={r} actions={actions} {...props} />;
}

type State = { items: FeedItem[]; sig: string; seed: number; today: string; end: boolean; /** 피드를 열 때의 기록 수 */ start: number };
const EMPTY: State = { items: [], sig: "", seed: 0, today: "", end: false, start: 0 };

function FeedList({ id, records, actions, passes, model, ticker, counts }: ListProps & { id: string; passes: Passes; records: FeedRecords; actions: FeedActions }) {
  const [state, setState] = useKept<State>(`feed-items-${id}`, EMPTY);
  const [boxes] = useState(() => new Map<number, number>()); // 지금 화면에 보이는 카드 → 보이기 시작한 때
  const bottom = useRef(-1); // 화면 맨 아래에 보이는 카드
  const list = useRef<HTMLOListElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const sig = [records.visits, records.seen, records.want, records.hidden, records.ate].map((o) => Object.keys(o).join()).join("/");

  const checks = Object.keys(records.visits).length + Object.keys(records.seen).length;

  // 기록이 바뀌면 보이는 카드와 그다음 한 장은 그대로 두고 그 아래만 다시 계산
  // (체크하면 카드가 펼쳐져 다음 카드가 화면 밖으로 밀리므로, 방금 본 카드가 바뀌지 않게)
  useEffect(() => {
    if (state.items.length && state.sig === sig) return;
    if (state.end && !state.items.length) return;
    const seed = state.seed || Math.random();
    const today = state.today || todayISO();
    const base = bottom.current < 0 ? [] : state.items.slice(0, bottom.current + 2);
    const items = compose({ base, count: PAGE, records, model, today, seed, passed: passes.get() });
    setState({ items, sig, seed, today, end: items.length < base.length + PAGE, start: state.seed ? state.start : checks });
  });

  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const i = Number((e.target as HTMLElement).dataset.i);
        const since = boxes.get(i);
        if (e.isIntersecting) boxes.set(i, since ?? e.time);
        else {
          boxes.delete(i);
          // 잠깐이라도 읽고 위로 넘긴 카드만 '지나감'으로 (휙 넘긴 것은 세지 않음)
          const item = state.items[i];
          if (since !== undefined && e.time - since > 600 && e.boundingClientRect.bottom <= 0 && item && "uid" in item) passes.add(item.uid);
        }
      }
      if (boxes.size) bottom.current = Math.max(...boxes.keys());
    });
    list.current?.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      boxes.clear();
    };
  }, [state.items, boxes, passes]);

  // 끝에 가까워지면 이어 붙임
  useEffect(() => {
    if (!more.current || !state.items.length || state.end || state.sig !== sig) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        const items = compose({ base: state.items, count: PAGE, records, model, today: state.today, seed: state.seed, passed: passes.get() });
        setState({ ...state, items, end: items.length < state.items.length + PAGE });
      },
      { rootMargin: "0px 0px 900px" },
    );
    io.observe(more.current);
    return () => io.disconnect();
  });

  const pr = computeProgress(records.visits, records.seen);
  const fresh = state.seed ? checks - state.start : 0;

  const shuffle = () => {
    bottom.current = -1;
    window.scrollTo({ top: 0 });
    setState(EMPTY);
  };

  return (
    <>
      <FeedProfile pr={pr} fresh={fresh} rank={counts && pr.visited ? counts.filter((n) => n > pr.visited).length + 1 : null} onShuffle={shuffle}>
        {ticker}
      </FeedProfile>
      <ol ref={list} className="mt-4 space-y-5">
        {state.items.map((item, i) => (
          <li key={item.key} data-i={i}>
            <FeedCard item={item} records={records} actions={actions} today={state.today} first={i < 2} />
          </li>
        ))}
      </ol>
      <div ref={more} className="py-8 text-center text-sm text-ink-3">{state.end ? "모두 보셨어요" : "불러오는 중이에요"}</div>
    </>
  );
}
