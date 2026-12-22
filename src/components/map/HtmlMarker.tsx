"use client";

// Map ID 없이 쓰는 HTML 마커 (OverlayView). Map ID 가 있으면 지도 색(styles)을 코드로 바꿀 수 없어서
// AdvancedMarker 대신 이 방식을 씁니다. 호버 애니메이션은 CSS(.gm-pin)로.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useMap } from "@vis.gl/react-google-maps";

type Props = {
  position: google.maps.LatLngLiteral;
  zIndex?: number;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  children: React.ReactNode;
};

export function HtmlMarker({ position, zIndex = 1, onClick, onMouseEnter, onMouseLeave, children }: Props) {
  const map = useMap();
  const [overlay, setOverlay] = useState<google.maps.OverlayView | null>(null);
  const el = useMemo(() => (typeof document === "undefined" ? null : document.createElement("div")), []);

  useEffect(() => {
    if (!map || !el || typeof google === "undefined") return;
    el.style.position = "absolute";
    el.style.transform = "translate(-50%, -50%)";
    el.style.cursor = "pointer";
    class O extends google.maps.OverlayView {
      pos = position;
      onAdd() {
        this.getPanes()?.overlayMouseTarget.appendChild(el!);
      }
      draw() {
        const p = this.getProjection()?.fromLatLngToDivPixel(new google.maps.LatLng(this.pos));
        if (p) {
          el!.style.left = `${p.x}px`;
          el!.style.top = `${p.y}px`;
        }
      }
      onRemove() {
        el!.remove();
      }
    }
    const o = new O();
    o.setMap(map);
    setOverlay(o);
    return () => o.setMap(null);
    // position 변경은 아래 effect 에서 처리
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, el]);

  useEffect(() => {
    if (!overlay) return;
    (overlay as google.maps.OverlayView & { pos: google.maps.LatLngLiteral }).pos = position;
    overlay.draw();
  }, [overlay, position]);

  useEffect(() => {
    if (!el) return;
    el.style.zIndex = String(zIndex);
  }, [el, zIndex]);

  useEffect(() => {
    if (!el) return;
    const stop = (e: Event) => e.stopPropagation();
    const click = (e: Event) => {
      e.stopPropagation();
      onClick?.();
    };
    const enter = () => onMouseEnter?.();
    const leave = () => onMouseLeave?.();
    el.addEventListener("click", click);
    el.addEventListener("mousedown", stop);
    el.addEventListener("mouseenter", enter);
    el.addEventListener("mouseleave", leave);
    return () => {
      el.removeEventListener("click", click);
      el.removeEventListener("mousedown", stop);
      el.removeEventListener("mouseenter", enter);
      el.removeEventListener("mouseleave", leave);
    };
  }, [el, onClick, onMouseEnter, onMouseLeave]);

  return el && overlay ? createPortal(children, el) : null;
}
