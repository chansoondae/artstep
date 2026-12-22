"""2026 전시 이력 후보 정리: 수집한 페이지(crawl, crawl-deep, crawl-past) → 갤러리별 전시 목록

  python3 -I scripts/build_history.py            → scripts/out/history-2026-review.txt (검토용)
                                                 → src/data/history-2026.json (확정본: 자동 + history_curated.py 보정)

자동 추출은 날짜 범위 + 그 앞뒤 줄로 제목을 고르고, 교육·행사·다른 도시 지점 등을 걸러 냅니다.
사람이(또는 Claude가) review.txt 를 보고 scripts/history_curated.py 에서 빼거나 고치거나 더합니다.
"""
import datetime as dt
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from build_exhibitions import ranges, title_lines  # noqa: E402

YEAR = 2026
Y0, Y1 = dt.date(YEAR, 1, 1), dt.date(YEAR, 12, 31)

# 전시가 아닌 것: 교육·행사·공지·뉴스 등
NOT_SHOW = re.compile(
    r"교육|강연|강좌|행사|포럼|모집|워크숍|워크샵|세미나|스크리닝|상영|공모|채용|공고|분실물|공지|뉴스|news|press|보도|"
    r"아트페어|art ?fair|frieze|kiaf|art basel|biennale|비엔날레|triennial|트리엔날레|공연|콘서트|투어|도슨트|"
    r"프로그램|program|lecture|talk|workshop|screening|레지던시|residen|오픈스튜디오|open studio|award|prize|"
    r"휴관|임시|이벤트|event|대관|모집|접수|발표|결과|합격|면접|안내",
    re.I,
)
CITY_OTHER = re.compile(
    r"new[- ]?york|london|paris|hong[- ]?kong|los[- ]?angeles|shanghai|beijing|tokyo|geneva|salzburg|milan|taipei|berlin|"
    r"palm beach|east hampton|cheonan|천안|jeju|제주|busan|부산|daegu|대구|gimpo|김포|bangkok|singapore|ginza|karuizawa|"
    r"beirut|monaco|dubai|venice|pantin|marais|bermondsey|jakarta|자카르타|melbourne|ngv|aspen|zurich|basel|vienna|"
    r"project space|캐나다|canada|상하이|홍콩|뉴욕|런던|파리|도쿄|베를린",
    re.I,
)
# 검색 결과 중 전시 소개가 아닌 글: 아트페어·투어·추천 모음 등
SEARCH_JUNK = re.compile(r"화랑미술제|아트페어|art ?fair|키아프|kiaf|프리즈|frieze|투어|추천|모음|가볼만|데이트|코스|후기 모음|일정 정리|총정리|best|top ?\d|이번 주|주말|날씨", re.I)

LABEL = re.compile(
    r"^(solo|group)\s*(exhibition|show)$|^(개인전|단체전|기획전|특별전|전시|exhibition|exhibitions|current|past|upcoming|"
    r"지난\s*전시|현재\s*전시|예정\s*전시|종료|진행중|진행\s*중|전시기간|전시일정|전시장소|기간|장소|이전|다음|more|view more|"
    r"자세히\s*보기|상세보기|seoul|서울|space ?\w?|k\d(, ?k\d)*|hanok|본관|신관|별관|\d+f|b\d|[\d\s.\-–~()/월화수목금토일]+)$",
    re.I,
)


def load_pages():
    merged = {}
    for sub in ("crawl", "crawl-deep", "crawl-insta", "crawl-past"):
        for f in sorted(glob.glob(os.path.join(ROOT, f"scripts/out/{sub}/*.json"))):
            d = json.load(open(f, encoding="utf-8"))
            m = merged.setdefault(d["id"], {"name": d["name"], "website": d.get("website"), "pages": []})
            m["pages"] += [dict(p, _src=sub) for p in d.get("pages", []) if not p.get("error")]
    # 네이버 검색 결과: 결과 하나 = 카드 하나 (그 갤러리 이름이 들어간 것만)
    for f in sorted(glob.glob(os.path.join(ROOT, "scripts/out/search/*.json"))):
        d = json.load(open(f, encoding="utf-8"))
        name = re.sub(r"\s+", "", d["name"]).lower()
        cards = []
        for r in d.get("results", []):
            t = re.sub(r"Keep에 저장|새 창 열림|Keep 바로가기|\n+", "\n", r.get("text") or "")
            if name not in re.sub(r"\s+", "", t).lower() or SEARCH_JUNK.search(r.get("title", "")):
                continue
            cards.append({"text": t, "href": r.get("href")})
        m = merged.setdefault(d["id"], {"name": d["name"], "website": None, "pages": []})
        m["pages"].append({"url": "naver:" + d["name"], "cards": cards, "_src": "search"})
    return merged


def blocks(page):
    """날짜가 든 블록: 카드 + (지난 전시 페이지는) 본문을 날짜 기준으로 자른 조각"""
    out = [(c.get("text") or "", c.get("href")) for c in page.get("cards") or []]
    dated_cards = sum(1 for t, _ in out if ranges(t))
    if str(page.get("via", "")).startswith("past:") and page.get("text") and dated_cards < 2:
        # 카드로 못 잡은 목록: 앞 전시 날짜 뒤부터 이 전시 날짜까지를 한 조각으로
        text = page["text"]
        prev = 0
        for s, e, ds in sorted(ranges(text), key=lambda r: text.find(r[2])):
            i = text.find(ds, prev)
            if i < 0:
                continue
            out.append((text[max(prev, i - 250): i + len(ds)], "#seg"))
            prev = i + len(ds)
    return out


def pick(lines, raw):
    """제목·작가 고르기"""
    ls = [re.sub(r"\s+", " ", l).strip(" ·|/-") for l in lines]
    ls = [l for l in ls if l and not LABEL.match(l) and len(l) >= 2]
    if not ls:
        return None, None
    # 《》·<> 로 묶인 제목이 있으면 그것 (줄바꿈으로 갈라진 제목도 이어 붙여 찾음)
    joined = re.sub(r"(?<=[가-힣])\n(?=[가-힣])", "", "\n".join(ls)).replace("\n", " ")
    m = re.search(r"[《〈<«｢「『]([^》〉>»｣」』]{2,80})[》〉>»｣」』]", joined)
    if m:
        rest = joined.replace(m.group(0), "\n").split("\n")
        other = [x.strip(" ·|/-") for x in rest if 2 <= len(x.strip(" ·|/-")) <= 40 and not LABEL.match(x.strip(" ·|/-"))]
        return m.group(1).strip(), (other[0] if other else None)
    # "ARTIST: TITLE"
    m = re.match(r"^([^:：]{2,40})\s*[:：]\s*(.{2,80})$", ls[0])
    if m and not re.search(r"\d", m.group(1)):
        return m.group(2).strip(), m.group(1).strip()
    # 짧은 이름 다음 줄이 제목 (작가 / 제목) 인 사이트가 많음
    if len(ls) >= 2 and len(ls[0]) <= 30 and len(ls[1]) >= 3 and not re.search(r"\d{4}", ls[1]):
        return ls[1], ls[0]
    return ls[0], None


def main():
    galleries = {g["id"]: g for g in json.load(open(os.path.join(ROOT, "src/data/galleries.json"), encoding="utf-8"))}
    merged = load_pages()
    result, review = {}, []
    for gid, d in merged.items():
        g = galleries.get(gid)
        if not g or g.get("status") == "CLOSED_PERMANENTLY":
            continue
        items = {}
        for page in d["pages"]:
            for text, href in blocks(page):
                for s, e, ds in ranges(text):
                    if s.year == 1900 or not (s <= Y1 and e >= Y0) or (e - s).days < 3 or (e - s).days > 400:
                        continue
                    ctx = text
                    if NOT_SHOW.search(ctx[:400]) and not re.search(r"전시|exhibition", ctx[:120], re.I):
                        continue
                    if CITY_OTHER.search(ctx[:400]) and not re.search(r"seoul|서울", ctx[:400], re.I):
                        continue
                    lines = title_lines(text, ds)
                    # 본문 조각은 날짜 바로 앞 줄들이 제목
                    cand = lines[-3:] if href == "#seg" else lines[:5]
                    title, artist = pick(cand, text)
                    if href == "#seg":
                        href = None
                    if not title or len(title) > 90 or NOT_SHOW.search(title):
                        continue
                    key = (title.lower()[:30], e)
                    if key in items:
                        continue
                    items[key] = {
                        "title": title, "artist": artist if artist and artist != title else None,
                        "start": s.isoformat(), "end": e.isoformat(), "url": href, "source": page.get("url"),
                    }
        lst = sorted(items.values(), key=lambda x: x["end"])
        # 같은 기간에 제목만 다른 중복(작가/제목 뒤바뀜)은 하나만
        out, seen = [], set()
        for x in lst:
            k = (x["start"], x["end"], (x["artist"] or "").lower())
            if k in seen and x["artist"]:
                continue
            seen.add(k)
            out.append(x)
        result[gid] = out
        review.append(f"\n## {gid} {g['name']} ({len(out)})")
        for x in out:
            review.append(f"  {x['start']}~{x['end']} | {x['title'][:60]} | {x['artist'] or ''}")

    # 사람(Claude)이 확인한 보정
    try:
        from history_curated import CURATED  # type: ignore
    except ImportError:
        CURATED = {}
    final = {}
    for gid in (set(result) | set(CURATED)) & set(galleries):  # 목록에서 뺀 곳은 제외
        c = CURATED.get(gid)
        if c is None:
            continue  # 검토 안 한 곳은 싣지 않음
        lst = [] if c.get("drop_auto") else [x for x in result.get(gid, []) if x["title"] not in c.get("drop", [])]
        fix = c.get("fix", {})
        lst = [dict(x, **fix.get(x["title"], {})) for x in lst]
        lst += [dict({"artist": None, "url": None, "source": "manual"}, **x) for x in c.get("add", [])]
        lst = [x for x in lst if x["end"] >= Y0.isoformat() and (x.get("start") or x["end"]) <= Y1.isoformat()]
        if lst:
            final[gid] = sorted(lst, key=lambda x: x["end"])
    # 갤러리 이름 → 추가 전시 (아트맵·서울문화포털·ArtRadar·공식 홈페이지 대조, 2026-12-23). 제목이 같은 전시가 이미 있으면 건너뜀
    # '봤어요'가 제목으로 저장되므로 기존 제목은 바꾸지 않고 더하기만 함
    by_name = {g["name"]: gid for gid, g in galleries.items()}
    norm = lambda t: re.sub(r"[\W_]+", "", t).lower()
    for name, rows in json.load(open(os.path.join(ROOT, "scripts/history_added.json"), encoding="utf-8")).items():
        gid = by_name.get(name)
        if not gid:
            print("⚠ 목록에 없는 갤러리:", name)
            continue
        lst = final.setdefault(gid, [])
        have = {norm(x["title"]) for x in lst}
        lst += [x for x in rows if norm(x["title"]) not in have]
        lst.sort(key=lambda x: x["end"])
    json.dump({"year": YEAR, "checkedOn": dt.date.today().isoformat(), "byGallery": final},
              open(os.path.join(ROOT, "src/data/history-2026.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    open(os.path.join(ROOT, "scripts/out/history-2026-review.txt"), "w", encoding="utf-8").write("\n".join(review))
    print(f"후보: {sum(len(v) for v in result.values())}건 / {sum(1 for v in result.values() if v)}곳 · 확정: {sum(len(v) for v in final.values())}건 / {len(final)}곳")


if __name__ == "__main__":
    main()
