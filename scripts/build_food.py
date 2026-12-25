"""서울_미술관근처_맛집카페.xlsx → src/data/food.json + public/food/*.webp

사용법 (저장소 루트에서):
  .venv/bin/python -I scripts/build_food.py ["/path/to/seoul_cafe_restaurant_nearbymuseum"]

- 가게 하나가 피드의 게시물 하나. 후기가 여러 개면 최신 글이 앞에 옵니다.
- 원본 사진은 회전을 바로잡고 줄여서 저장합니다 (촬영 정보는 지워짐).
- 한 글에서 여러 가게를 다루면 어느 사진이 어느 가게인지 알 수 없어, 엑셀이 고른 대표 이미지만 씁니다.
- 사진 순서는 scripts/food_photos.json 에서 고칩니다. 가게명 → 보여 줄 순서대로 파일 이름, "-" 를 붙이면 뺍니다.
  대표 메뉴를 맨 앞에, 가게 외관·메뉴판은 뒤에 둡니다. 적지 않은 사진은 그 뒤에 붙습니다.
- 보정본(public/food-edit, food_develop.py preview 가 만듦)이 있으면 피드에는 그것을 씁니다.
  비교 화면(/food/compare)에서 "원본"이나 "다시"로 고른 사진은 원본을 씁니다 (scripts/food_review.json).
"""
import hashlib
import json
import os
import re
import sys

import openpyxl
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
XLSX = "서울_미술관근처_맛집카페.xlsx"
OUT_JSON = os.path.join(ROOT, "src", "data", "food.json")
ORDER = os.path.join(ROOT, "scripts", "food_photos.json")
EDITED = os.path.join(ROOT, "public", "food-edit")
REVIEW = os.path.join(ROOT, "scripts", "food_review.json")
OUT_IMG = os.path.join(ROOT, "public", "food")
MAX_PHOTOS = 8

# 주소 → 동네. 위에서부터 먼저 맞는 것 (src/data/areas.ts 의 id + 여의도·마곡)
ZONES = [
    ("yeouido", r"영등포구|63빌딩|여의나루|더현대"),
    ("magok", r"강서구|마곡|LG아트센터"),
    ("songpa", r"송파구|롯데월드몰|에비뉴엘 잠실|소피텔 앰배서더"),
    ("pyeongchang", r"평창|창의문로|부암동|서울미술관 "),
    ("seongbuk", r"성북구"),
    ("seongsu", r"성동구"),
    ("etc", r"동작구|관악구|장충단로|남산공원길"),
    ("hannam", r"용산구|한남|블루스퀘어|이촌역|서울역|소월로"),
    ("cheongdam", r"도산대로|도산공원|압구정로|언주로1\d\d길|선릉로1\d\d길|논현로176길|삼성로149길|학동로"),
    ("gangnam", r"강남구|서초구|삼성역|파르나스몰"),
    ("samcheong", r"삼청로|북촌로|계동길|창덕궁1길|윤보선길|안국역|율곡로[13]길|율곡로 "),
    ("insadong", r"인사동|우정국로|율곡로10길|서순라길|삼일대로|낙원상가|종각역|종로구 종로 |종로5길|삼봉로"
                 r"|을지로|창경궁로|퇴계로|남대문|소공로|명동|동대문"),
    ("seochon", r"자하문로|효자로|사직로|새문안로|세종대로|경희궁|옥인길|종로3길|서촌|광화문|신문로|서대문"
                r"|영천시장|서소문로|정동|시청"),
]


def zone_of(address):
    for zone, pattern in ZONES:
        if re.search(pattern, address + " "):
            return zone
    sys.exit(f"동네를 알 수 없는 주소: {address} (ZONES 에 추가해 주세요)")


def rows(ws):
    it = ws.iter_rows(values_only=True)
    head = next(it)
    return [dict(zip(head, r)) for r in it if r[0]]


def short_hash(s):
    return hashlib.md5(s.encode()).hexdigest()[:8]


def save(src, name, width, square=False):
    """public/food/<name>.webp 로 저장하고 [주소, 너비, 높이] 를 돌려줌. 이미 만든 사진은 그대로 씀"""
    out = os.path.join(OUT_IMG, name + ".webp")
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
        with Image.open(out) as im:
            return [f"/food/{name}.webp", *im.size]
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im).convert("RGBA")
        flat = Image.new("RGB", im.size, "white")
        flat.paste(im, mask=im.getchannel("A"))
    if square:
        flat = ImageOps.fit(flat, (min(width, *flat.size),) * 2)
    elif flat.width > width:
        flat = flat.resize((width, round(flat.height * width / flat.width)), Image.LANCZOS)
    flat.save(out, quality=72, method=4)
    return [f"/food/{name}.webp", *flat.size]


def main(src):
    wb = openpyxl.load_workbook(os.path.join(src, XLSX), read_only=True)
    shops, quotes = rows(wb["가게 목록"]), rows(wb["회원 한마디"])
    articles = {str(r["글번호"]): r for r in rows(wb["후기 본문"])}
    members = {r["닉네임"]: r for r in rows(wb["회원"])}

    with open(ORDER, encoding="utf-8") as f:
        order = json.load(f)
    unknown = order.keys() - {s["가게명"].strip() for s in shops}
    if unknown:
        sys.exit(f"food_photos.json 에 목록에 없는 가게: {unknown}")
    path_of = {os.path.splitext(f)[0]: f"{a['이미지 폴더']}/{f}" for a in articles.values() for f in a["이미지 파일"].split("\n") if f}

    os.makedirs(OUT_IMG, exist_ok=True)

    avatars = {n: save(os.path.join(src, m["프로필 경로"]), "p-" + short_hash(n), 160, square=True)[0] for n, m in members.items()}

    used_in = {}  # 글번호 → 그 글이 다룬 가게 수
    for s in shops:
        for no in str(s["글번호"]).split(","):
            used_in[no.strip()] = used_in.get(no.strip(), 0) + 1

    done = {}
    out = []
    for s in shops:
        name = s["가게명"].strip()
        reviews = sorted((q for q in quotes if q["가게명"] == s["가게명"]), key=lambda q: -int(q["글번호"]))
        files = [s["대표 이미지"]]
        for q in reviews:
            no = str(q["글번호"])
            if used_in[no] == 1:
                a = articles[no]
                files += [f"{a['이미지 폴더']}/{f}" for f in a["이미지 파일"].split("\n") if f]
        picked = order.get(name, [])
        dropped = {path_of[f[1:]] for f in picked if f.startswith("-")}
        files = [f for f in [path_of[f] for f in picked if not f.startswith("-")] + files if f not in dropped]
        photos = []
        for f in list(dict.fromkeys(files))[:MAX_PHOTOS]:
            if f not in done:
                done[f] = save(os.path.join(src, f), os.path.splitext(os.path.basename(f))[0], 900)
            photos.append(done[f])
        out.append({
            "id": "f-" + short_hash(name),
            "kind": "cafe" if s["구분"] == "카페" else "food",
            "name": name,
            "type": s["종류"].strip(),
            "zone": zone_of(s["주소/위치"]),
            "address": s["주소/위치"].strip(),
            "pitch": s["추천 문구(요약)"].strip(),
            "photos": photos,
            "reviews": [{
                "by": q["작성자"],
                "avatar": avatars[q["작성자"]],
                "text": q["한마디(후기 원문 발췌)"].strip(),
                "date": articles[str(q["글번호"])]["작성일"].strftime("%Y-%m-%d"),
                "url": q["글 주소"],
            } for q in reviews],
        })
    # 확정한 보정본으로 바꿔 끼움 (크기는 원본과 같음)
    review = json.load(open(REVIEW, encoding="utf-8")) if os.path.exists(REVIEW) else {}
    edited = {f for f in os.listdir(EDITED) if f.endswith(".webp")} if os.path.isdir(EDITED) else set()
    edited -= {k + ".webp" for k, v in review.items() if v["pick"] != "edit"}
    for p in out:
        p["photos"] = [[f"/food-edit/{os.path.basename(u)}" if os.path.basename(u) in edited else u, w, h] for u, w, h in p["photos"]]
    print(f"보정본을 쓰는 사진 {len({x[0] for p in out for x in p['photos'] if x[0].startswith('/food-edit/')})}장")
    # 최근 후기부터
    out.sort(key=lambda p: p["reviews"][0]["date"], reverse=True)
    assert len({p["id"] for p in out}) == len(out), "id 가 겹칩니다"

    # 더는 쓰지 않는 사진 정리
    used = {os.path.basename(u) for u in [*avatars.values(), *(p[0] for p in done.values())]}
    for f in set(os.listdir(OUT_IMG)) - used:
        os.remove(os.path.join(OUT_IMG, f))

    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(f"가게 {len(out)}곳, 사진 {len(done)}장, 회원 {len(avatars)}명 → {OUT_JSON}")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "scripts", "raw", "seoul_cafe_restaurant_nearbymuseum"))
