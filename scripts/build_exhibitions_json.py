"""검토된 전시 목록(exhibitions_curated.py) + 크롤링 이미지 → public/exhibitions/<id>/, src/data/exhibitions.json

  .venv/bin/python -I scripts/build_exhibitions_json.py
"""
import hashlib
import json
import os
import subprocess
import sys
from urllib.parse import urljoin

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from exhibitions_curated import CHECKED_ON, CURATED, MANUAL  # noqa: E402

cand = json.load(open(os.path.join(ROOT, "scripts/out/exhibition-candidates.json"), encoding="utf-8"))
by_name = {v["name"]: (gid, v) for gid, v in cand.items()}
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36"


def find_item(v, hint):
    for it in v["items"]:
        blob = " ".join(it["lines"])
        if hint and hint.lower() in blob.lower() and it["images"]:
            return it
    for it in v["items"]:
        if hint and hint.lower() in " ".join(it["lines"]).lower():
            return it
    return None


def download(url, dest_dir):
    os.makedirs(dest_dir, exist_ok=True)
    name = hashlib.md5(url.encode()).hexdigest()[:10] + ".jpg"
    dest = os.path.join(dest_dir, name)
    if os.path.exists(dest):
        return name
    tmp = dest + ".src"
    # 시스템 인증서를 쓰는 curl 로 받기 (python 인증서 번들 문제 회피)
    subprocess.run(["curl", "-sSL", "--max-time", "25", "-A", UA, "-e", url, "-o", tmp, "--", url], check=True, capture_output=True)
    if os.path.getsize(tmp) < 3000:
        os.remove(tmp)
        raise ValueError("too small")
    # JPEG 로 변환 + 긴 변 1200px
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "78", "-Z", "1200", tmp, "--out", dest],
                   check=True, capture_output=True)
    os.remove(tmp)
    if not os.path.exists(dest):
        raise ValueError("not an image")
    return name


out, miss_img = {}, []
for gname, title, artist, start, end, hint in CURATED:
    if gname not in by_name:
        print("갤러리 없음:", gname)
        continue
    gid, v = by_name[gname]
    it = find_item(v, hint)
    page = (it and (it.get("href") or it.get("page"))) or v["website"]
    image, image_src = None, None
    if it:
        for src in it["images"]:
            url = urljoin(it.get("page") or v["website"], src)
            if url.startswith("data:"):
                continue
            try:
                fn = download(url, os.path.join(ROOT, "public/exhibitions", gid))
                image, image_src = f"/exhibitions/{gid}/{fn}", url
                break
            except Exception as e:  # noqa: BLE001
                print("  이미지 실패", gname, url[:80], e)
    if not image:
        miss_img.append(f"{gname} · {title}")
    out.setdefault(gid, []).append({
        "title": title, "artist": artist, "start": start, "end": end,
        "image": image, "imageSource": image_src, "url": page,
    })

for gid, lst in MANUAL.items():
    out.setdefault(gid, []).extend(lst)

json.dump({"checkedOn": CHECKED_ON, "byGallery": out},
          open(os.path.join(ROOT, "src/data/exhibitions.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n = sum(len(x) for x in out.values())
print(f"갤러리 {len(out)}곳 · 전시 {n}건 · 이미지 없음 {len(miss_img)}건")
for m in miss_img:
    print("  -", m)
