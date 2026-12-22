"""갤러리 목록.xlsx → src/data/galleries.json

사용법:
  .venv/bin/python -I scripts/import_xlsx.py "/path/to/갤러리 목록.xlsx"

- '시트1의 사본'을 기준으로 서울 갤러리만 가져오고, '시트3'에만 있는 서울 갤러리를 보충합니다.
- 좌표는 아직 없으므로 구(區) 중심 + 작은 오프셋으로 '근사 좌표'를 넣고 approx=true 로 표시합니다.
  → scripts/geocode.mjs (Google Places API) 를 돌리면 실제 좌표/영업상태로 덮어씁니다.
- geocode 결과(src/data/places-cache.json)가 있으면 그 값을 우선 사용합니다.
"""
import hashlib
import json
import math
import os
import re
import sys

import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "src", "data", "galleries.json")
CACHE = os.path.join(ROOT, "src", "data", "places-cache.json")
GU = os.path.join(ROOT, "src", "data", "seoul-gu-centroids.json")
OVERRIDES = os.path.join(ROOT, "src", "data", "places-overrides.json")
REVIEW = os.path.join(ROOT, "scripts", "out", "review.csv")

# 엑셀의 동네 라벨 → 앱의 아트 디스트릭트(지도 위 핀)
AREA_OF = {
    "삼청동": "samcheong",
    "북촌": "samcheong",
    "서촌": "seochon",
    "광화문 서소문": "seochon",
    "인사동": "insadong",
    "을지로": "insadong",
    "평창동": "pyeongchang",
    "성북동": "seongbuk",
    "한남동 경리단": "hannam",
    "한남동": "hannam",
    "용산 서울역": "hannam",
    "성수": "seongsu",
    "청담 신사": "cheongdam",
    "청담동": "cheongdam",
    "강남": "gangnam",
    "서초": "gangnam",
    "송파": "songpa",
    "서울 기타": "etc",
}
SKIP = {"지방 기타", "부산", "대구", "제주"}


def slugify(name, used):
    base = "g-" + hashlib.md5(name.encode()).hexdigest()[:8]
    s = base
    i = 2
    while s in used:
        s = f"{base}-{i}"
        i += 1
    used.add(s)
    return s


def gu_of(address):
    m = re.search(r"서울\S*\s+(\S+구)", address or "")
    return m.group(1) if m else None


def jitter(name, radius=0.004):
    h = hashlib.md5(name.encode()).digest()
    a = h[0] / 255 * 2 * math.pi
    r = (0.35 + 0.65 * h[1] / 255) * radius
    return r * math.sin(a), r * math.cos(a)


def read_sheet(ws):
    rows, region = [], None
    for r in ws.iter_rows(min_row=2, values_only=True):
        r = tuple(r) + (None,) * (4 - len(r))
        if r[0]:
            region = str(r[0]).strip()
        if r[1]:
            rows.append(
                {
                    "label": region,
                    "name": str(r[1]).strip(),
                    "link": (r[2] or "").strip() if isinstance(r[2], str) else "",
                    "address": (r[3] or "").strip() if isinstance(r[3], str) else "",
                }
            )
    return rows


def main(path):
    wb = openpyxl.load_workbook(path, read_only=True)
    main_rows = read_sheet(wb["시트1의 사본"])
    names = {r["name"] for r in main_rows}
    addrs = {r["address"] for r in main_rows}
    # 시트3에만 있는 항목 (이름 또는 주소가 같은 것은 중복으로 보고 제외)
    extra = [
        r for r in read_sheet(wb["시트3"])
        if r["name"] not in names and r["address"] not in addrs
        and not any(n.startswith(r["name"]) for n in names)
    ]

    # 엑셀에 없는 곳 (places-overrides.json 의 add)
    _ov = json.load(open(OVERRIDES, encoding="utf-8")) if os.path.exists(OVERRIDES) else {}
    extra += [{"name": k, "label": v["label"], "address": v["address"], "link": v.get("link", "")}
              for k, v in _ov.get("add", {}).items() if not k.startswith("_")]

    gu_centroids = json.load(open(GU, encoding="utf-8"))
    cache = json.load(open(CACHE, encoding="utf-8")) if os.path.exists(CACHE) else {}
    area_centers = json.load(open(os.path.join(ROOT, "src", "data", "area-centers.json"), encoding="utf-8"))

    ov = json.load(open(OVERRIDES, encoding="utf-8")) if os.path.exists(OVERRIDES) else {}
    ignore = ov.get("ignore", {})
    site_ov = {k: v for k, v in ov.get("website", {}).items() if not k.startswith("_")}
    # 이전한 곳(moved: Google 매칭 인정) · 엑셀 주소가 틀린 곳(fix): 주소와 동네를 바꿔 씀
    relocate = {k: v for k, v in {**ov.get("fix", {}), **ov.get("moved", {})}.items() if not k.startswith("_")}
    moved = {k for k in ov.get("moved", {}) if not k.startswith("_")}
    review = []
    used, out, seen = set(), [], set()
    for r in main_rows + extra:
        if r["label"] in SKIP or r["name"] in seen:
            continue
        if r["name"] in ov.get("remove", {}):
            continue
        if r["name"] in relocate:
            r = {**r, "address": relocate[r["name"]]["address"], "label": relocate[r["name"]].get("label", r["label"])}
        if not r["address"].startswith("서울"):
            continue
        area = AREA_OF.get(r["label"])
        if not area:
            print("알 수 없는 지역 라벨:", r["label"], r["name"], file=sys.stderr)
            continue
        seen.add(r["name"])
        gid = slugify(r["name"], used)
        gu = gu_of(r["address"])
        c = cache.get(r["name"])
        if c and r["name"] in ignore:
            review.append((r["name"], r["address"], c.get("googleName"), c.get("googleAddress"), c.get("status"), "무시: " + ignore[r["name"]]))
            c = None
        elif c and c.get("lat"):
            ggu = re.search(r"(\S+구)(?:\s|$)", c.get("googleAddress") or "")
            if ggu and gu and ggu.group(1) != gu and r["name"] not in moved:
                review.append((r["name"], r["address"], c.get("googleName"), c.get("googleAddress"), c.get("status"), "구가 다름: 이전했거나 다른 곳 매칭"))
                c = None
        elif c and c.get("status") == "NOT_FOUND":
            review.append((r["name"], r["address"], "", "", "NOT_FOUND", "Google에서 못 찾음"))
            c = None
        pin = {k: v for k, v in ov.get("pin", {}).items() if not k.startswith("_")}.get(r["name"])
        if pin:
            c = {**(c or {}), "lat": pin["lat"], "lng": pin["lng"], "status": "OPERATIONAL", "placeId": None, "googleMapsUri": None,
                 "website": pin.get("website") or (c or {}).get("website")}
        if c and c.get("lat"):
            lat, lng, approx = c["lat"], c["lng"], False
        else:
            # 같은 디스트릭트면 디스트릭트 중심, 아니면(서울 기타) 구 중심
            base = area_centers[area] if area != "etc" else gu_centroids.get(gu, area_centers["etc"])
            dy, dx = jitter(r["name"], 0.006 if area == "etc" else 0.004)
            lat, lng, approx = round(base[0] + dy, 6), round(base[1] + dx, 6), True
        out.append(
            {
                "id": gid,
                "name": r["name"],
                "area": area,
                "neighborhood": r["label"].strip(),
                "gu": gu,
                "address": r["address"],
                "naverLink": r["link"],
                "lat": lat,
                "lng": lng,
                "approx": approx,
                "placeId": (c or {}).get("placeId"),
                "status": "OPERATIONAL" if r["name"] in ov.get("open", {}) else (c or {}).get("status", "UNVERIFIED"),
                "googleMapsUri": (c or {}).get("googleMapsUri"),
                "website": site_ov.get(r["name"]) or (c or {}).get("website"),
                "photo": (c or {}).get("photo"),
                "hours": (c or {}).get("hours"),
            }
        )

    os.makedirs(os.path.dirname(REVIEW), exist_ok=True)
    with open(REVIEW, "w", encoding="utf-8-sig", newline="") as f:
        import csv
        w = csv.writer(f)
        w.writerow(["엑셀 이름", "엑셀 주소", "Google 이름", "Google 주소", "Google 상태", "사유"])
        w.writerows(review)
    if review:
        print(f"검토 필요 {len(review)}곳 → {REVIEW}")

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(f"{len(out)}개 서울 갤러리 → {OUT}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/Downloads/갤러리 목록.xlsx"))
