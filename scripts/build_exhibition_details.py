"""전시 상세(소개 글·작품 이미지)를 src/data/exhibition-details.json 으로.

입력: src/data/exhibitions.json (큐레이션된 현재 전시) + scripts/out/detail/<md5(url)[:12]>.json
      (crawl-exhibition-detail.mjs 결과) + scripts/exhibition_details_overrides.py (손으로 고친 것)
출력: { url: { intro: [문단...], lang: "ko"|"en", works: [{ src, cap }] } }
이미지는 public/exhibitions/<gid>/w-<md5>.jpg 로 내려받음 (긴 변 1200px).

실행: python3 scripts/build_exhibition_details.py
"""
import hashlib, json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from exhibition_details_overrides import OVERRIDES  # noqa: E402

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"
HANGUL = re.compile(r"[가-힣]")

# 소개 글이 아닌 문단: 저작권·메뉴·예매·가격·슬라이드 캡션·서지·주소
JUNK = re.compile(
    r"copyright|all rights? reserved|©|previous slide|next slide|exhibition view:|installation view|photo ?©|photo by"
    r"|예매|할인|입장료|관람료|티켓|\d{1,3},\d{3}\s*원|무료 관람|주소\s*[:：]|대표번호|팩스|이메일|개인정보|이용약관"
    r"|지은이|주최\s*[;:]|편\s+\d{4}$|^\s*[-▶•※*]|^\s*도\d+\.|큐레이터와의 대화|연계 (특별)?강연|^전시명 |오시는 ?길|운영시간|관람시간|휴관"
    r"|newsletter|subscribe|cookie|instagram|facebook|^tel[ .:]|^e-?mail"
    r"|전시명|전시기간 ?\d|^← |작가명 |주차|개월 미만|유모차|^이전 달|관람객.{0,40}(바랍니다|주시기)|관람 시간|https?://|학력|졸업|^\[무료|^[A-Za-z ]+ : "
    r"|^[A-Z][\w .'-]+, [^,]+, (19|20)\d\d, ",
    re.I,
)


def ko_ratio(s):
    letters = [c for c in s if c.isalpha()]
    return sum(1 for c in letters if HANGUL.match(c)) / max(1, len(letters))


def menu_like(s):
    # 대문자 단어만 줄줄이 (내비게이션)
    words = s.split()
    return len(words) >= 4 and sum(w.isupper() for w in words) / len(words) > 0.6


def clean(s):
    s = re.sub(r"\s+", " ", s).strip()
    s = re.sub(r"^\(.{0,60}에 대한 대체 텍스트입니다\.\)\s*", "", s)
    s = re.sub(r'^[\d,.]+[KM]? likes?, [\d,]+ comments? - \S+ - [^:]{3,30}: "\s*', "", s)
    s = re.sub(r'"\.?$', "", s) if s.count('"') % 2 else s
    s = re.sub(r"\s+([,.])", r"\1", s)
    return s


# 전시 한 건의 페이지가 아닌 링크: 홈페이지·목록·예매·위치 페이지 → 엉뚱한 글·이미지가 섞임
NOT_EXHIBIT_PAGE = re.compile(
    r"^javascript:|\.(jpe?g|png)$|mmca\.go\.kr/?#?$|gallerysimon\.com/?$|booking\.naver|NR_index|/null$|exlist\.action"
    r"|sejongpac\.or\.kr/.*performTicket|kf\.or\.kr/kf/ru/cnts", re.I)


def relevant(d, ex):
    """페이지(제목·h1·본문)에 전시 제목이나 작가가 보이는지. 같은 링크를 두 전시가 나눠 쓰는 경우 거르기"""
    head = " ".join([d.get("title") or ""] + (d.get("h1") or []) + (d.get("paras") or [])[:12] + [d.get("ogd") or ""]).lower()
    toks = [t for t in re.split(r"[\s:·—\-《》〈〉()]+", ex["title"].lower()) if len(t) >= 3 and t not in ("solo", "show", "exhibition", "개인전", "그룹전")]
    if ex.get("artist"):
        toks += [t for t in re.split(r"[\s,()]+", ex["artist"].lower()) if len(t) >= 2 and t not in ("외",)][:2]
    return not toks or any(t in head for t in toks)


def cut(p, n=650):
    """긴 문단은 문장 끝에서 자름"""
    if len(p) <= n:
        return p
    m = list(re.finditer(r"(다\.|요\.|\.)\s", p[: n + 1]))
    return (p[: m[-1].end()].strip() if m else p[:n].rstrip()) + " …"


def pick_intro(d, ex):
    paras = [clean(p) for p in d.get("paras", [])]
    paras = [p for p in paras if len(p) >= 60 and not JUNK.search(p) and not menu_like(p)]
    seen, uniq = set(), []
    for p in paras:
        k = p[:80]
        if k not in seen:
            seen.add(k)
            uniq.append(p)
    ko = [p for p in uniq if ko_ratio(p) > 0.4]
    en = [p for p in uniq if ko_ratio(p) <= 0.05]
    chosen, lang = (ko, "ko") if ko else (en, "en")
    if not chosen:
        ogd = clean(d.get("ogd") or "")
        if len(ogd) >= 60 and not JUNK.search(ogd):
            chosen, lang = [ogd], ("ko" if ko_ratio(ogd) > 0.4 else "en")
    # 너무 길면 앞쪽 문단 위주로 (약 1400자)
    out, n = [], 0
    for p in chosen:
        if n > 1400:
            break
        p = cut(p)
        out.append(p)
        n += len(p)
    return out, lang


BAD_CAP = re.compile(r"notice|더보기|book|패턴북|지은이|로고|logo|banner|배너|poster|포스터|^\.$|ins-poster", re.I)


def tidy_cap(c, ex):
    c = clean(c or "")
    c = re.sub(r"\.(jpe?g|png|webp)$", "", c, flags=re.I)
    if re.fullmatch(r"[\w\-() ]*\d[\w\-() ]*", c) and not HANGUL.search(c) and " " not in c.strip():
        return ""  # 파일 이름처럼 보이는 것
    if re.fullmatch(r"(exhibition|installation view) image", c, re.I):
        return "전시 전경" if "installation" in c.lower() else ""
    if re.search(r"이미지 ?\d+$|사진 ?\d+$|^(photo|video) by|^\d{3,4}_|종료|페이지로 이동|^-$", c, re.I):
        return ""
    c = re.sub(r"\s*\d+ ?/ ?\d+$", "", c)
    if re.search(r"복사|적립|지도|홈페이지|서울특별시 .*[로길] \d", c):
        return ""
    norm = lambda x: re.sub(r"[\W_]+", "", x).lower()
    if c == ex["title"] or norm(ex["title"]) and norm(c).startswith(norm(ex["title"])) and len(norm(c)) < len(norm(ex["title"])) + 25 or len(c) > 120:
        return ""
    return c


def pick_works(d, ex):
    out, seen = [], set()
    for im in d.get("imgs", []):
        w, h = im.get("w") or 0, im.get("h") or 0
        src = im["src"]
        if src in seen or src == ex.get("imageSource"):
            continue
        if w and h and (h / w > 2.0 or w / h > 3.2):
            continue  # 긴 안내 그림, 띠 배너
        if "/book/" in src or BAD_CAP.search(im.get("cap") or ""):
            continue
        seen.add(src)
        cap = tidy_cap(im.get("cap"), ex)
        if cap and any(o["cap"] == cap for o in out):
            cap = ""
        out.append({"src": src, "cap": cap})
        if len(out) >= 8:
            break
    return out


def download(url, dest_dir, referer):
    os.makedirs(dest_dir, exist_ok=True)
    name = "w-" + hashlib.md5(url.encode()).hexdigest()[:10] + ".jpg"
    dest = os.path.join(dest_dir, name)
    if os.path.exists(dest):
        return name
    tmp = dest + ".src"
    subprocess.run(["curl", "-sSL", "--max-time", "25", "-A", UA, "-e", referer, "-o", tmp, "--", url], check=True, capture_output=True)
    if os.path.getsize(tmp) < 3000:
        os.remove(tmp)
        raise ValueError("too small")
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "78", "-Z", "1200", tmp, "--out", dest], check=True, capture_output=True)
    os.remove(tmp)
    if not os.path.exists(dest):
        raise ValueError("not an image")
    return name


def main():
    ex_all = json.load(open(os.path.join(ROOT, "src/data/exhibitions.json")))["byGallery"]
    result, report = {}, []
    from collections import Counter
    shared = Counter(e["url"] for lst in ex_all.values() for e in lst)
    for gid, lst in ex_all.items():
        for ex in lst:
            url = ex["url"]
            p = os.path.join(ROOT, "scripts/out/detail", hashlib.md5(url.encode()).hexdigest()[:12] + ".json")
            d = json.load(open(p)) if os.path.exists(p) else {}
            if NOT_EXHIBIT_PAGE.search(url) or (d and not relevant(d, ex)):
                d = {}
            if d and shared[url] > 1 and not relevant({"title": d.get("title"), "h1": d.get("h1")}, ex):
                d = {}  # 다른 전시의 페이지
            ov = OVERRIDES.get(url, {})
            intro, lang = pick_intro(d, ex)
            if "intro" in ov:
                intro, lang = ov["intro"], ov.get("lang", "ko")
            works = ov["works"] if "works" in ov else ([] if "instagram.com" in url else pick_works(d, ex))
            if ov.get("skip_works"):
                works = []
            got = []
            for wk in works:
                try:
                    name = download(wk["src"], os.path.join(ROOT, "public/exhibitions", gid), url)
                    got.append({"src": f"/exhibitions/{gid}/{name}", "cap": wk.get("cap", "")})
                except Exception as e:  # noqa: BLE001
                    report.append(f"  이미지 실패 {ex['title'][:20]}: {e}")
            if intro or got:
                result[url + "#" + ex["title"] if shared[url] > 1 else url] = {"intro": intro, "lang": lang, "works": got}
            report.append(f"{gid} {ex['title'][:28]:30} 소개 {sum(map(len, intro)):5}자 {lang}  작품 {len(got)}")
    out = os.path.join(ROOT, "src/data/exhibition-details.json")
    json.dump(result, open(out, "w"), ensure_ascii=False, indent=1)
    print("\n".join(report))
    print(f"\n{len(result)}개 전시 상세 → {out}")


if __name__ == "__main__":
    main()
