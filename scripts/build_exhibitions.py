"""scripts/out/crawl/*.json → 진행 중 전시 후보 (scripts/out/exhibition-candidates.json)

날짜 블록에서 전시 기간을 읽어 기준일에 진행 중인 것만 남깁니다.
사람이(또는 Claude가) 검토해 src/data/exhibitions.json 으로 확정합니다.

  .venv/bin/python -I scripts/build_exhibitions.py [YYYY-MM-DD]
"""
import datetime as dt
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# --year 2026 → 그 해에 열렸던 전시 전부 (지난 전시 포함) 를 history-candidates.json 으로
YEAR = int(sys.argv[sys.argv.index("--year") + 1]) if "--year" in sys.argv else None
_args = [x for i, x in enumerate(sys.argv[1:], 1) if x != "--year" and sys.argv[i - 1] != "--year"]
TODAY = dt.date.fromisoformat(_args[0]) if _args else dt.date.today()

MON = {m: i + 1 for i, m in enumerate(["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"])}
SEP = r"\s*[.\-/]\s*"
# 날짜 토큰들 (위치와 함께)
PATTERNS = [
    # 2026.11.20 / 2026-11-20 / 2026/11/20 / 2026. 11. 20(목)
    (re.compile(r"(?<!\d)(20\d\d)" + SEP + r"(\d{1,2})" + SEP + r"(\d{1,2})(?!\d)"), "ymd"),
    # 2026년 11월 20일
    (re.compile(r"(20\d\d)\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일"), "ymd"),
    # Nov 20, 2026 / November 20 2026
    (re.compile(r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d\d)", re.I), "mdy"),
    # 20 Nov 2026
    (re.compile(r"\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(20\d\d)", re.I), "dmy"),
    # 일 월 (연도 없음): 4 NOV
    (re.compile(r"\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\b(?!,?\s*20\d\d)", re.I), "dM"),
    # 끝 날짜에 연도 없는 경우: 11월 20일 / 12.31 / Dec 31
    (re.compile(r"(?<![\d.])(\d{1,2})\s*월\s*(\d{1,2})\s*일"), "md"),
    (re.compile(r"(?<![\d.])(\d{1,2})\.\s?(\d{1,2})(?![\d.])"), "md"),
    (re.compile(r"\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?\s+(\d{1,2})\b(?!,?\s*20\d\d)", re.I), "Md"),
]


def tokens(text):
    out = []
    for rx, kind in PATTERNS:
        for m in rx.finditer(text):
            g = m.groups()
            try:
                if kind == "ymd":
                    y, mo, d = int(g[0]), int(g[1]), int(g[2])
                elif kind == "mdy":
                    y, mo, d = int(g[2]), MON[g[0][:3].lower()], int(g[1])
                elif kind == "dmy":
                    y, mo, d = int(g[2]), MON[g[1][:3].lower()], int(g[0])
                elif kind == "md":
                    y, mo, d = None, int(g[0]), int(g[1])
                elif kind == "dM":
                    y, mo, d = None, MON[g[1][:3].lower()], int(g[0])
                else:  # Md
                    y, mo, d = None, MON[g[0][:3].lower()], int(g[1])
                if not (1 <= mo <= 12 and 1 <= d <= 31):
                    continue
                out.append((m.start(), m.end(), y, mo, d, kind))
            except (ValueError, KeyError):
                pass
    # 겹치는 토큰은 연도 있는 것을 우선
    out.sort(key=lambda t: (t[0], t[2] is None))
    res, last_end = [], -1
    for t in out:
        if t[0] >= last_end:
            res.append(t)
            last_end = t[1]
    return res


DAYS_MON = re.compile(r"\b(\d{1,2})\s*[-–—]\s*(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,?\s+(20\d\d)", re.I)


def ranges(text):
    """(start, end, 날짜문자열) 목록"""
    toks = tokens(text)
    found = []

    def add(s, e, raw):
        if s <= e and (e - s).days < 800:
            found.append((s, e, raw))

    for i in range(len(toks) - 1):
        a, b = toks[i], toks[i + 1]
        between = text[a[1]:b[0]]
        if len(between) > 20 or not re.search(r"[-–—~〜]|\bto\b|부터", between):
            continue
        if a[2] is None and b[2] is None:
            continue
        try:
            if a[2] is not None and b[2] is not None:
                s, e = dt.date(a[2], a[3], a[4]), dt.date(b[2], b[3], b[4])
            elif a[2] is not None:  # 2026.11.20 – 1.31
                y2 = a[2] if (b[3], b[4]) >= (a[3], a[4]) else a[2] + 1
                s, e = dt.date(a[2], a[3], a[4]), dt.date(y2, b[3], b[4])
            else:  # November 13 – December 30, 2026 / 23 DEC – 30 JAN 2027
                y1 = b[2] if (a[3], a[4]) <= (b[3], b[4]) else b[2] - 1
                s, e = dt.date(y1, a[3], a[4]), dt.date(b[2], b[3], b[4])
        except ValueError:
            continue
        add(s, e, text[a[0]:b[1]])
    # 1 – 25 Jul 2026
    for m in DAYS_MON.finditer(text):
        try:
            mo, y = MON[m.group(3)[:3].lower()], int(m.group(4))
            add(dt.date(y, mo, int(m.group(1))), dt.date(y, mo, int(m.group(2))), m.group(0))
        except ValueError:
            pass
    ends = {e for _, e, _ in found}
    # UNTIL JANUARY 8, 2027 / ~2027.1.31 까지 (시작일 모름 → 오늘로 간주하지 않고 start=None 표시용 1900)
    for t in toks:
        if t[2] is None:
            continue
        pre = text[max(0, t[0] - 8):t[0]]
        post = text[t[1]:t[1] + 4]
        if re.search(r"until\s*$|through\s*$|~\s*$", pre, re.I) or post.strip().startswith("까지"):
            try:
                e = dt.date(t[2], t[3], t[4])
                if e not in ends:
                    found.append((dt.date(1900, 1, 1), e, text[max(0, t[0] - 8):t[1]]))
            except ValueError:
                pass
    return found


NOISE = re.compile(
    r"^(current|now|on view|ongoing|exhibitions?|전시|현재\s*전시|진행\s*중.*|예정\s*전시|지난\s*전시|upcoming|past|more|view|자세히.*|read more|"
    r"seoul|서울|space\s*\d*|k\d|[\d\s.\-–~()/월화수목금토일]+)$",
    re.I,
)


def title_lines(text, date_str):
    lines = [l.strip(" ·|") for l in text.replace(date_str, "\n").split("\n")]
    return [l for l in lines if l and len(l) <= 120 and not NOISE.match(l)]


def main():
    out = {}
    galleries = {g["id"]: g for g in json.load(open(os.path.join(ROOT, "src/data/galleries.json"), encoding="utf-8"))}
    merged = {}
    for sub in ("crawl", "crawl-deep", "crawl-insta", "crawl-past"):
        for f in sorted(glob.glob(os.path.join(ROOT, f"scripts/out/{sub}/*.json"))):
            d = json.load(open(f, encoding="utf-8"))
            if d["id"] in merged:
                merged[d["id"]]["pages"] += d.get("pages", [])
            else:
                merged[d["id"]] = d
    for d in merged.values():
        items, seen = [], set()
        for page in d.get("pages", []):
            cards = list(page.get("cards", []) or [])
            # 상세 페이지(깊이 수집)는 본문 앞부분도 하나의 카드로 본다: 제목(h1) + 본문
            if page.get("via") in ("card", "current", "sub") and page.get("text"):
                head = "\n".join((page.get("h1") or [])[:3])
                cards.append({"text": (head + "\n" + page["text"][:1500]), "images": ([{"src": page["og"]}] if page.get("og") else []), "href": page.get("url")})
            for c in cards:
                for s, e, ds in ranges(c["text"]):
                    if YEAR:
                        if s.year == 1900 or not (s <= dt.date(YEAR, 12, 31) and e >= dt.date(YEAR, 1, 1)):
                            continue
                    elif not (s <= TODAY <= e):
                        continue
                    lines = title_lines(c["text"], ds)
                    key = (s, e, lines[0] if lines else "")
                    if key in seen:
                        continue
                    seen.add(key)
                    imgs = [i["src"] for i in c.get("images", []) if i.get("src")]
                    items.append({
                        "start": None if s.year == 1900 else s.isoformat(), "end": e.isoformat(), "lines": lines[:4],
                        "images": imgs[:3], "href": c.get("href"), "page": page.get("url"),
                    })
        out[d["id"]] = {
            "name": d["name"], "website": d["website"], "items": items,
            "og": next((p.get("og") for p in d.get("pages", []) if p.get("og")), None),
            "pages": [p.get("url") for p in d.get("pages", [])],
        }
    path = os.path.join(ROOT, f"scripts/out/history-{YEAR}-candidates.json" if YEAR else "scripts/out/exhibition-candidates.json")
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    have = sum(1 for v in out.values() if v["items"])
    print(f"기준일 {TODAY} · 사이트 {len(out)}곳 중 진행 중 전시 후보가 있는 곳 {have}곳 → {path}")


if __name__ == "__main__":
    main()
