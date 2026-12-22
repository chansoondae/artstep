"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { AREA_BY_ID } from "@/data/areas";
import { GALLERY_BY_ID } from "@/lib/galleries";
import { showToast } from "@/lib/step";
import { answerTip, closeTip, TIP_MAX, useAsking } from "@/lib/tips";

/** 한 동네에서 갤러리를 몇 곳 다녀오면 뜨는 '근처 맛집·카페 추천' 팝업 */
export function TipPrompt() {
  const id = useAsking();
  return id ? <Dialog key={id} id={id} /> : null;
}

function Dialog({ id }: { id: string }) {
  const box = useRef<HTMLFormElement>(null);
  const [text, setText] = useState("");
  const area = AREA_BY_ID[GALLERY_BY_ID[id].area];

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector("textarea")?.focus(); // 바로 쓸 수 있게
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing) closeTip();
      if (e.key !== "Tab" || !box.current) return;
      // 팝업 안에서만 탭 이동
      const f = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled), textarea")];
      const [first, last] = [f[0], f[f.length - 1]];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && at === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      before?.focus({ preventScroll: true });
    };
  }, []);

  return (
    // 알림(z-60)의 '되돌리기'는 계속 누를 수 있게 그 아래에 둠
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
      <form
        ref={box}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tip-title"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          answerTip({ galleryId: id, text: text.trim() });
          showToast("추천 고마워요!");
        }}
        className="relative my-auto w-full max-w-[420px] rounded-3xl bg-surface p-5 shadow-card outline-none"
      >
        <button type="button" onClick={closeTip} aria-label="닫기" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-ink-3">
          <X size={22} />
        </button>
        <h2 id="tip-title" className="break-keep pr-10 text-xl font-bold leading-snug">
          {area.name}에서 좋았던 맛집이나 카페 있나요?
        </h2>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={TIP_MAX}
          rows={3}
          aria-labelledby="tip-title"
          placeholder="가게 이름과 추천 메뉴를 적어 주세요"
          className="mt-4 block w-full resize-none rounded-2xl border border-line bg-paper p-3.5 text-base leading-relaxed outline-none placeholder:text-ink-3 focus:border-accent"
        />

        <button type="submit" disabled={!text.trim()} className="mt-3 w-full rounded-2xl bg-accent py-3.5 font-bold text-on-accent transition active:scale-[0.98] disabled:opacity-40">
          추천하기
        </button>
      </form>
    </div>
  );
}
