"use client";

import { useEffect, useRef, useState } from "react";
import { List, X } from "lucide-react";
import { AREA_BY_ID } from "@/data/areas";
import { galleriesIn, type Gallery } from "@/lib/galleries";
import { useAsking } from "@/lib/tips";
import { useVisits } from "@/lib/visits";
import { GalleryRow } from "./GalleryRow";
import { StepToast } from "./StepToast";

const GAP = 10; // 버튼과 목록 사이
const TOP = 64; // 위쪽 머리글은 가리지 않게

/** 이전·다음 사이의 목록 버튼: 누르면 같은 동네 갤러리 목록이 버튼 바로 위로 올라옴 */
export function AreaListSheet({ current }: { current: Gallery }) {
  /** 열려 있으면 버튼 윗변의 화면 위치 */
  const [top, setTop] = useState<number | null>(null);
  const close = () => setTop(null);
  // 맛집·카페 질문이 뜨면 목록은 잠시 비켰다가, 답하면 보던 자리로 돌아옴
  const asking = useAsking();
  const [scroll, setScroll] = useState<number | null>(null);
  return (
    <>
      <button
        onClick={(e) => {
          setScroll(null);
          setTop(e.currentTarget.getBoundingClientRect().top);
        }}
        aria-haspopup="dialog"
        aria-expanded={top !== null}
        className="flex items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-3 font-bold text-on-accent transition active:scale-95"
      >
        <List size={18} /> 목록
      </button>
      {top !== null && !asking && <Sheet current={current} top={top} scroll={scroll} onScroll={setScroll} onClose={close} />}
    </>
  );
}

function Sheet({ current, top, scroll, onScroll, onClose }: { current: Gallery; top: number; scroll: number | null; onScroll: (y: number) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const here = useRef<HTMLLIElement>(null);
  const [startAt] = useState(scroll);
  const listRef = useRef<HTMLUListElement>(null);
  const visits = useVisits();
  const area = AREA_BY_ID[current.area];
  const list = galleriesIn(current.area);

  useEffect(() => {
    // 닫기는 화면에서 빠질 때 저절로 됨 (여기서 close() 를 부르면 onClose 가 뒤늦게 불려 바로 닫힘)
    if (!ref.current?.open) ref.current?.showModal();
    // 지금 보는 갤러리가 가운데 오게. scrollIntoView 는 뒤 화면까지 밀 수 있어 목록 안에서만 움직임
    const ul = listRef.current;
    const row = here.current;
    if (ul && row) ul.scrollTop = startAt ?? ul.scrollTop + row.getBoundingClientRect().top - ul.getBoundingClientRect().top - (ul.clientHeight - row.offsetHeight) / 2;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [startAt]);

  // 창 크기가 바뀌면 버튼 자리도 바뀌므로 닫음
  useEffect(() => {
    window.addEventListener("resize", onClose);
    return () => window.removeEventListener("resize", onClose);
  }, [onClose]);

  // 다른 화면으로 가는 링크를 누르면 목록도 닫음
  const closeOnLink = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("a")) onClose();
  };

  const maxHeight = `min(60dvh, ${Math.max(160, top - GAP - TOP)}px)`;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()} // 바깥(어두운 곳)을 누르면 닫기
      aria-labelledby="area-list-title"
      style={{ bottom: `calc(100dvh - ${top - GAP}px)`, maxHeight }}
      className="sheet fixed inset-x-0 top-auto m-0 mx-auto w-[calc(100%-24px)] max-w-[456px] overflow-hidden rounded-3xl bg-paper p-0 text-ink shadow-card backdrop:bg-black/30"
    >
      <div className="flex flex-col" style={{ maxHeight }}>
        <div className="flex shrink-0 items-center justify-between border-b border-line py-3 pl-5 pr-3">
          <h2 id="area-list-title" className="text-lg font-bold">
            {area.name}
            <span className="ml-2 text-sm font-semibold tabular-nums text-ink-2">
              다녀옴 <span className="text-accent">{list.filter((g) => visits[g.id]).length}</span> / {list.length}
            </span>
          </h2>
          <button onClick={onClose} aria-label="닫기" className="grid size-10 place-items-center rounded-full text-ink-3">
            <X size={22} />
          </button>
        </div>
        <ul
          ref={listRef}
          onScrollEnd={(e) => onScroll(e.currentTarget.scrollTop)}
          onClick={closeOnLink}
          className="min-h-0 space-y-2 overflow-y-auto overscroll-contain p-3"
        >
          {list.map((g, i) => {
            const on = g.id === current.id;
            return <GalleryRow key={g.id} ref={on ? here : undefined} g={g} index={i + 1} current={on} />;
          })}
        </ul>
      </div>
      {/* 이 창은 화면 맨 위층이라 바깥 알림(점수·되돌리기)이 가려짐 → 안에도 하나 더 */}
      <div onClick={closeOnLink}>
        <StepToast />
      </div>
    </dialog>
  );
}
