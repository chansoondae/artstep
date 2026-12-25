"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { compose, likelySeen, PAGE, type FeedItem, type FeedRecords } from "@/lib/feed/compose";
import { hash, type Model } from "@/lib/feed/model";
import { toggleSavedFood, useSavedFood } from "@/lib/foodSaved";
import { FOOD_BY_ID } from "@/lib/food";
import { NO_PREFS, memoryPasses, myPasses, setFeedPrefs, useFeedPrefs, useFeedView, type Passes } from "@/lib/feed/prefs";
import { EXHIBITIONS_CHECKED_ON, todayISO } from "@/lib/exhibitions";
import { see, step } from "@/lib/step";
import { computeProgress } from "@/lib/progress";
import { useKept } from "@/lib/useKept";
import { seenKey, useSeen, useVisits } from "@/lib/visits";
import { FeedCard, type FeedActions } from "./FeedCard";
import { FeedProfile } from "./FeedProfile";

type Personas = { three: string[]; many: string[] };

/** counts: 예시 이용자마다 다녀온 갤러리 수 (순위용). ticker: 서버에서 만든 '지금 본 사람들' 띠 */
export function FeedView({ model, personas, counts, ticker }: { model: Model; personas: Personas; counts: number[]; ticker: ReactNode }) {
  const { mode, round } = useFeedView();
  const list = { model, ticker, counts: mode === "me" ? null : counts };

  return (
    <main className="px-4">
      <h1 className="sr-only">전시, 어디까지 가 봤니?</h1>
      {mode === "me" ? <MyFeed key={round} id={`me-${round}`} {...list} /> : <PersonaFeed key={mode} id={mode} start={mode === "new" ? [] : personas[mode]} {...list} />}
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
