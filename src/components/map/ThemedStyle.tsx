"use client";

import { useEffect } from "react";
import { useMap } from "@vis.gl/react-google-maps";
import { themedMapStyles } from "./mapStyle";

/** 앱 테마 색으로 지도 스타일 적용 (테마가 바뀌면 다시 적용) */
export function ThemedStyle() {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const apply = () => map.setOptions({ styles: themedMapStyles(), backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() });
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-mode"] });
    return () => mo.disconnect();
  }, [map]);
  return null;
}
