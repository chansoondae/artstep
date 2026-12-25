"""맛집·카페 사진 보정. Photoshop Camera Raw 의 밝게·색상·효과 슬라이더와 같은 이름과 범위를 씁니다.

  .venv/bin/python -I scripts/food_develop.py auto      # 사진을 측정해 scripts/food_edits.json 에 제안값을 적음 (직접 고친 값은 유지)
  .venv/bin/python -I scripts/food_develop.py preview   # 보정본을 public/food-edit/ 에 만듦 → 개발 서버의 /food/compare 에서 비교

food_edits.json: 사진 이름 → 0 이 아닌 값만. "by": "hand" 는 직접 고친 것, "skip" 은 보정하지 않기로 한 것.
Adobe 의 계산식은 공개되어 있지 않아 비슷하게 만든 것이라, 같은 값이라도 결과가 똑같지는 않습니다.
그레인과 광선은 음식 사진에 어울리지 않아 쓰지 않습니다.
"""
import json
import os
import sys
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "scripts", "raw", "seoul_cafe_restaurant_nearbymuseum", "images")
FOOD = os.path.join(ROOT, "src", "data", "food.json")
EDITS = os.path.join(ROOT, "scripts", "food_edits.json")
OUT = os.path.join(ROOT, "public", "food-edit")
WIDTH = 900
NEED = 45  # 이보다 조금 바뀌는 사진은 보정하지 않음
KEYS = ["exposure", "contrast", "highlights", "shadows", "whites", "blacks", "temp", "tint", "vibrance", "saturation",
        "texture", "clarity", "dehaze", "vignette"]
LUMA = np.array([0.2126, 0.7152, 0.0722], np.float32)


def load(path, width=WIDTH):
    with Image.open(path) as im:
        if im.format == "JPEG":
            im.draft("RGB", (width * 2, width * 2))
        im = ImageOps.exif_transpose(im).convert("RGBA")
        flat = Image.new("RGB", im.size, "white")
        flat.paste(im, mask=im.getchannel("A"))
    if flat.width > width:
        flat = flat.resize((width, round(flat.height * width / flat.width)), Image.LANCZOS)
    return np.asarray(flat, np.float32) / 255


to_linear = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
to_srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - 0.055)
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def guided(y, r, eps):
    """경계는 남기고 부드럽게. 밝기·명료도를 만져도 테두리에 후광이 생기지 않게 함"""
    k = (2 * r + 1, 2 * r + 1)
    m = cv2.blur(y, k)
    v = cv2.blur(y * y, k) - m * m
    a = v / (v + eps)
    return cv2.blur(a, k) * y + cv2.blur(m - a * m, k)


def develop(rgb, p):
    g = {k: float(p.get(k, 0)) for k in KEYS}
    v = lambda k: g[k] / 100
    size = max(rgb.shape[:2])

    # 색상: 화이트 밸런스 + 노출 (선형 빛에서)
    lin = to_linear(rgb).astype(np.float32)
    if g["temp"] or g["tint"]:
        gain = np.array([2 ** (0.55 * v("temp") + 0.15 * v("tint")), 2 ** (-0.40 * v("tint")), 2 ** (-0.85 * v("temp") + 0.15 * v("tint"))], np.float32)
        lin = lin * (gain / float(gain @ LUMA))
    if g["exposure"]:
        lin = lin * 2 ** g["exposure"]
    # 밝은 쪽은 자르지 않고 완만하게 눌러 담음
    peak = lin.max(axis=2, keepdims=True)
    over = np.where(peak > 0.8, 0.8 + 0.2 * (1 - np.exp(-(peak - 0.8) / 0.2)), peak)
    if g["exposure"] > 0 or g["temp"] or g["tint"]:
        lin = lin * (over / np.maximum(peak, 1e-6))
    s = np.clip(to_srgb(lin), 0, 1).astype(np.float32)

    # 디헤이즈: 뿌연 막(어두운 채널)을 걷어 냄
    if g["dehaze"]:
        dark = cv2.erode(s.min(axis=2), np.ones((9, 9), np.uint8))
        dark = np.clip(guided(dark, size // 25, 1e-3), 0, 0.9)
        t = np.clip(1 - 0.75 * v("dehaze") * dark, 0.4, 1.5)[..., None]
        s = np.clip((s - 0.95) / t + 0.95, 0, 1)

    # 밝게: 밝기만 계산해 색 비율을 지키며 되돌림
    y0 = s @ LUMA
    y = y0.copy()
    base = guided(y0, max(8, size // 40), 0.01)
    if g["highlights"]:
        y = y + 0.32 * v("highlights") * smooth(0.45, 0.95, base) * (y if g["highlights"] < 0 else (1 - y))
    if g["shadows"]:
        w = 1 - smooth(0.05, 0.55, base)
        y = y * (1 + 1.1 * v("shadows") * w) if g["shadows"] > 0 else y * (1 + 0.6 * v("shadows") * w)
    lo, hi = -0.14 * v("blacks"), 1 - 0.16 * v("whites")
    if g["whites"] or g["blacks"]:
        y = y + (np.clip((y - lo) / (1 - lo), 0, 1) - y) * (1 - smooth(0.2, 0.9, y))
        y = y + (y / hi - y) * smooth(0.1, 0.9, y)
    if g["contrast"]:
        c = np.clip(y, 0, 1)
        y = y + v("contrast") * 1.2 * c * (1 - c) * (c - 0.46) * 2

    # 효과: 명료도는 중간 크기, 텍스처는 잔결
    if g["clarity"]:
        d = y0 - guided(y0, max(12, size // 30), 0.02)
        y = y + 0.9 * v("clarity") * d * (4 * np.clip(y, 0, 1) * (1 - np.clip(y, 0, 1)))
    if g["texture"]:
        d = cv2.GaussianBlur(y0, (0, 0), 0.8) - cv2.GaussianBlur(y0, (0, 0), 4)
        y = y + 1.1 * v("texture") * np.clip(d, -0.12, 0.12)
    y = np.where(y > 0.9, 0.9 + 0.1 * (1 - np.exp(-(y - 0.9) / 0.1)), y) if y.max() > 1 else y
    y = np.clip(y, 0, 1)
    ratio = (y + 0.004) / (y0 + 0.004)
    s = s * np.clip(ratio, 0, 4)[..., None]
    # 한 채널만 넘치면 밝기를 지키며 색을 조금 뺌
    top = s.max(axis=2)
    k = np.where(top > 1, (1 - y) / np.maximum(top - y, 1e-4), 1)[..., None]
    s = np.clip(y[..., None] + (s - y[..., None]) * np.clip(k, 0, 1), 0, 1)

    # 활기는 옅은 색 위주, 채도는 고르게
    if g["vibrance"] or g["saturation"]:
        mx, mn = s.max(axis=2), s.min(axis=2)
        sat = (mx - mn) / np.maximum(mx, 1e-3)
        yy = (s @ LUMA)[..., None]
        f = (1 + v("saturation")) * (1 + 0.9 * v("vibrance") * (1 - sat) ** 1.2 * smooth(0.04, 0.2, sat))
        room = np.where(mx > yy[..., 0] + 1e-4, (1 - yy[..., 0]) / np.maximum(mx - yy[..., 0], 1e-4), 9)
        s = np.clip(yy + (s - yy) * np.minimum(f, np.maximum(room, 1))[..., None], 0, 1)

    if g["vignette"]:
        h, w = s.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / 2 ** 0.5
        s = np.clip(s * (1 + 0.8 * v("vignette") * smooth(0.45, 1.05, r))[..., None], 0, 1)
    return s.astype(np.float32)


def measure(rgb):
    s = cv2.resize(rgb, (240, max(1, round(240 * rgb.shape[0] / rgb.shape[1]))), interpolation=cv2.INTER_AREA)
    y = s @ LUMA
    p = dict(zip(("p1", "p10", "p50", "p90", "p99"), (float(q) for q in np.percentile(y, (1, 10, 50, 90, 99)))))
    lab = cv2.cvtColor(s, cv2.COLOR_RGB2LAB)
    L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    chroma = np.hypot(a, b)
    # 접시·종이처럼 원래 무채색일 만한 밝은 곳
    n = (L > max(45, np.percentile(L, 60))) & (L < 97) & (chroma < 26)
    share = float(n.mean())
    if share > 0.03:
        # 그중 가장 색이 옅은 쪽 절반
        n &= chroma <= np.median(chroma[n])
    return {**p, "mean": float(y.mean()), "clip": float((s.min(axis=2) > 0.985).mean()), "chroma": float(chroma.mean()),
            "a": float(np.median(a[n])) if share > 0.03 else None, "b": float(np.median(b[n])) if share > 0.03 else None,
            "std": float(y.std())}


def suggest(rgb):
    """작은 사진으로 재고, 보정해 보고, 다시 재서 슬라이더 값을 정함. 손댈 것이 거의 없으면 None"""
    clamp = lambda x, a, b: float(max(a, min(b, x)))
    r5 = lambda x: int(round(x / 5) * 5)
    m = measure(rgb)
    mid = lambda q: 0.5 * q["mean"] + 0.5 * q["p50"]
    p = {}
    # 화이트 밸런스: 접시가 푸르스름하거나 누렇게 뜬 사진만. 살짝 따뜻한 쪽(b=+2~+7)은 그대로 둠
    if m["b"] is not None:
        b, da = m["b"], m["a"] - 1
        db = b - 7 if b > 7 else min(b - 2, 0) if b < 0 else 0
        p["temp"] = -r5(clamp(db * 3.0, -25, 45)) if abs(db) > 1.5 else 0
        p["tint"] = -r5(clamp(da * 2.6, -20, 20)) if abs(da) > 2.5 else 0
    # 노출: 어두운 사진만 밝힘. 흰 접시가 이미 밝으면 덜 올림
    need = clamp(0.54 - mid(m), -0.12, 0.35)
    ev = clamp(need * 4.2, -0.3, 1.2)
    if ev > 0:
        ev *= 1 - 0.6 * float(smooth(0.88, 1.0, m["p90"]))
    p["exposure"] = ev if abs(ev) >= 0.12 else 0
    p["shadows"] = r5(clamp((0.24 - m["p10"]) * 170, 0, 38))
    p["blacks"] = -r5(clamp((m["p1"] - 0.03) * 200, 0, 30))
    p["dehaze"] = r5(clamp((m["p1"] - 0.10) * 140, 0, 20))
    p["contrast"] = r5(clamp((0.27 - m["std"]) * 160, 0, 20))
    p["highlights"] = -r5(clamp(m["clip"] * 300 + (m["p90"] - 0.88) * 150, 0, 35))
    # 결과를 다시 재서 흰색이 회색으로 가라앉지 않게, 전체가 원본보다 어두워지지 않게
    for _ in range(3):
        q = measure(develop(rgb, p))
        goal = max(0.52 if need > 0.02 else 0, min(mid(m), 0.62)) if need > -0.04 else 0.6
        if mid(q) < goal - 0.01 and q["p90"] < 0.93:
            p["exposure"] = clamp(p["exposure"] + (goal - mid(q)) * 2.2, -0.3, 1.3)
        if q["p99"] < 0.95:
            p["whites"] = clamp(p.get("whites", 0) + (0.95 - q["p99"]) * 260, 0, 45)
    # 밝은 곳이 새로 날아가면 노출을 줄이고 밝은 영역을 눌러 줌
    blown = lambda x: float((x.min(axis=2) > 0.965).mean())
    for _ in range(5):
        if blown(develop(rgb, p)) - blown(rgb) < 0.02:
            break
        p["exposure"] = p["exposure"] * 0.75 if p["exposure"] > 0 else p["exposure"]
        p["highlights"] = max(-60, p["highlights"] - 12)
        p["whites"] = p.get("whites", 0) * 0.6
    p["highlights"] = r5(p["highlights"])
    p["exposure"] = round(round(p["exposure"] / 0.05) * 0.05, 2)
    p["whites"] = r5(p.get("whites", 0))
    p["vibrance"] = r5(clamp(8 + (34 - m["chroma"]) * 0.9, 0, 28))
    # 손댈 만큼 달라지는 사진만
    fix = abs(p["exposure"]) * 55 + abs(p.get("temp", 0)) * 1.1 + abs(p.get("tint", 0)) + (p["whites"] + p["dehaze"] + p["contrast"] - p["blacks"]) * 0.5
    if fix < NEED:
        return None
    p["texture"], p["clarity"] = 15, 10
    return {k: p[k] for k in KEYS if p.get(k)}


def sources():
    return {os.path.splitext(f)[0]: os.path.join(d, f) for d, _, fs in os.walk(SRC) for f in fs if not f.startswith(".")}


def used_photos():
    with open(FOOD, encoding="utf-8") as f:
        return list(dict.fromkeys(os.path.basename(x[0])[:-5] for p in json.load(f) for x in p["photos"]))


def read_edits():
    if not os.path.exists(EDITS):
        return {}
    with open(EDITS, encoding="utf-8") as f:
        return json.load(f)


def write_edits(e):
    with open(EDITS, "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join(f" {json.dumps(k)}: {json.dumps(v)}" for k, v in sorted(e.items())) + "\n}\n")


def to_webp(rgb, path):
    Image.fromarray((rgb * 255 + 0.5).astype(np.uint8)).save(path, quality=80, method=4)


def _auto(job):
    stem, path = job
    cv2.setNumThreads(1)
    return stem, suggest(load(path, 360))


def _render(job):
    stem, path, p = job
    cv2.setNumThreads(1)
    to_webp(develop(load(path), p), os.path.join(OUT, stem + ".webp"))


def main(cmd):
    src, stems, edits = sources(), used_photos(), read_edits()
    with ProcessPoolExecutor(5) as pool:
        if cmd == "auto":
            kept = {k: v for k, v in edits.items() if v.get("by") and k in stems}
            new = {s: p for s, p in pool.map(_auto, [(s, src[s]) for s in stems if s not in kept], chunksize=8) if p}
            write_edits({**new, **kept})
            print(f"사진 {len(stems)}장 중 {len(new)}장 제안, 직접 정한 값 {len(kept)}장")
        elif cmd == "preview":
            os.makedirs(OUT, exist_ok=True)
            jobs = {k: v for k, v in edits.items() if k in stems and v.get("by") != "skip"}
            # 값이 그대로인 사진은 다시 만들지 않음
            state = os.path.join(OUT, ".params.json")
            old = json.load(open(state)) if os.path.exists(state) else {}
            todo = [(k, src[k], v) for k, v in jobs.items() if old.get(k) != v or not os.path.exists(os.path.join(OUT, k + ".webp"))]
            list(pool.map(_render, todo, chunksize=4))
            for f in os.listdir(OUT):
                if f.endswith(".webp") and f[:-5] not in jobs:
                    os.remove(os.path.join(OUT, f))
            with open(state, "w") as f:
                json.dump(jobs, f)
            print(f"보정본 {len(jobs)}장 (새로 만든 것 {len(todo)}장)")
        else:
            sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "")
