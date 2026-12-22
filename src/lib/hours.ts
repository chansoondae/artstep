import type { Gallery } from "./galleries";

/** 서울 시각 기준 요일(0=일)·분 */
export function seoulNow(d = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Seoul",
    weekday: "short",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

export type OpenState = { open: boolean; label: string } | null;

/** 지금 영업 중인지 (정보 없으면 null) */
export function openState(g: Gallery, now = seoulNow()): OpenState {
  const periods = g.hours?.periods;
  if (!periods?.length || g.status === "CLOSED_TEMPORARILY") return null;
  const week = 7 * 1440;
  const t = now.day * 1440 + now.minutes;
  // close 없이 open 만 있으면 24시간
  if (periods.length === 1 && !periods[0].close) return { open: true, label: "24시간" };
  for (const p of periods) {
    if (!p.close) continue;
    const o = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    let c = p.close.day * 1440 + p.close.hour * 60 + p.close.minute;
    if (c <= o) c += week;
    if ((t >= o && t < c) || (t + week >= o && t + week < c)) {
      return { open: true, label: `${p.close.hour}:${String(p.close.minute).padStart(2, "0")}에 종료` };
    }
  }
  // 다음 영업 시작
  let next: { d: number; p: (typeof periods)[number] } | null = null;
  for (const p of periods) {
    const o = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    const d = (o - t + week) % week;
    if (!next || d < next.d) next = { d, p };
  }
  if (!next) return { open: false, label: "운영 종료" };
  const DAYS = "일월화수목금토";
  const when = next.d < 1440 - now.minutes && next.p.open.day === now.day ? "오늘" : `${DAYS[next.p.open.day]}요일`;
  return { open: false, label: `${when} ${next.p.open.hour}:${String(next.p.open.minute).padStart(2, "0")} 오픈` };
}

/** 주어진 시각(일요일 0시부터 센 분)에 도착하면 몇 분 볼 수 있는지. 닫혀 있으면 0, 정보가 없으면 null */
export function minutesOpenFrom(g: Gallery, weekMinute: number): number | null {
  const periods = g.hours?.periods;
  if (!periods?.length) return null;
  if (periods.length === 1 && !periods[0].close) return 1440;
  const week = 7 * 1440;
  const t = ((weekMinute % week) + week) % week;
  for (const p of periods) {
    if (!p.close) continue;
    const o = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    let c = p.close.day * 1440 + p.close.hour * 60 + p.close.minute;
    if (c <= o) c += week;
    if (t >= o && t < c) return c - t;
    if (t + week >= o && t + week < c) return c - t - week;
  }
  return 0;
}
