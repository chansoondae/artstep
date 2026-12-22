"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { TtsPlayer, type TtsState } from "@/lib/tts";

export type Track = {
  id: string;
  title: string;
  subtitle?: string;
  text: string;
  href?: string;
};

type Ctx = {
  queue: Track[];
  index: number;
  current: Track | null;
  state: TtsState;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  /** 대기열을 바꾸고 i 번째부터 재생 */
  playQueue: (tracks: Track[], i?: number) => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  jump: (i: number) => void;
  skip: (sec: number) => void;
  seek: (ratio: number) => void;
  rate: number;
  setRate: (r: number) => void;
  close: () => void;
};

const PlayerCtx = createContext<Ctx | null>(null);

const EMPTY: TtsState = { playing: false, progress: 0, elapsed: 0, duration: 0, voiceName: null, supported: true };

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const ref = useRef<TtsPlayer | null>(null);
  const [state, setState] = useState<TtsState>(EMPTY);
  const [queue, setQueue] = useState<Track[]>([]);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [rate, setRateState] = useState(1);
  const queueRef = useRef(queue);
  const indexRef = useRef(index);
  useEffect(() => {
    queueRef.current = queue;
    indexRef.current = index;
  }, [queue, index]);

  const player = useCallback(() => {
    if (!ref.current) ref.current = new TtsPlayer();
    return ref.current;
  }, []);

  const start = useCallback(
    (tracks: Track[], i: number) => {
      const p = player();
      const t = tracks[i];
      if (!t) return;
      setQueue(tracks);
      setIndex(i);
      p.load(t.text);
      p.play(); // 사용자 탭 핸들러 안에서 바로 호출되어야 iOS 에서 재생됨
    },
    [player],
  );

  useEffect(() => {
    const p = player();
    const unsub = p.subscribe(setState);
    p.onEnd = () => {
      const q = queueRef.current;
      const i = indexRef.current;
      if (i + 1 < q.length) start(q, i + 1);
    };
    return () => {
      unsub();
      p.stop();
    };
  }, [player, start]);

  const value = useMemo<Ctx>(
    () => ({
      queue,
      index,
      current: queue[index] ?? null,
      state,
      expanded,
      setExpanded,
      rate,
      playQueue: (tracks, i = 0) => start(tracks, i),
      toggle: () => player().toggle(),
      next: () => index + 1 < queue.length && start(queue, index + 1),
      prev: () => {
        if (state.elapsed > 3 || index === 0) player().seek(0);
        else start(queue, index - 1);
      },
      jump: (i) => start(queue, i),
      skip: (s) => player().skip(s),
      seek: (r) => player().seek(r),
      setRate: (r) => {
        setRateState(r);
        player().setRate(r);
      },
      close: () => {
        player().stop();
        setQueue([]);
        setIndex(0);
        setExpanded(false);
      },
    }),
    [queue, index, state, expanded, rate, start, player],
  );

  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error("usePlayer must be used inside PlayerProvider");
  return c;
}
