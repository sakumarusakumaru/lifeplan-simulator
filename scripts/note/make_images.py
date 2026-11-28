"""家族の例の画像を仕上げる（Pillow だけで動く）。

使い方: python3 -I scripts/note/make_images.py <70_invention/lifeplan-sns（images と research/data を持つフォルダ）>
  - images/raw/<家族>__<条件>__assets.png（capture.mjs の出力）と data/results.json を読む
  - images/<家族>/compare.gif … 条件ごとの「資産の推移」を、上に条件の名前と結果を添えて切り替える
  - images/<家族>/cover.png  … note の見出し画像（1280×670）
  - images/<家族>/<条件>_assets.png・_cashflow.png・_summary.png … 記事に貼る画像（幅1280に縮小）
"""

import json
import os
import shutil
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = sys.argv[1]
RAW = os.path.join(ROOT, "images", "raw")
RES = json.load(open(os.path.join(ROOT, "research", "data", "results.json"), encoding="utf-8"))

FONT_B = "/System/Library/Fonts/ヒラギノ角ゴシック W6.ttc"
FONT_R = "/System/Library/Fonts/ヒラギノ角ゴシック W3.ttc"
INK = (10, 10, 10)
PRIMARY = (85, 117, 147)  # --lp-primary
SOFT = (231, 238, 244)  # --lp-primary-soft
NG = (207, 122, 74)


def font(path, size):
    return ImageFont.truetype(path, size)


def man(v):
    return f"{v:,}万円"


def verdict(r):
    if r["shortfallAge"] is None:
        return "100歳まで足りる"
    return f"{r['shortfallAge']}歳で足りなくなる"


def fit_width(img, w):
    if img.width == w:
        return img
    h = round(img.height * w / img.width)
    return img.resize((w, h), Image.LANCZOS)


def tokens(text):
    # 数字・英字・「万」「%」などのかたまりは切らない
    import re
    return re.findall(r"[0-9０-９,.%]+[万億円歳%]?|[A-Za-z]+|.", text)


def wrap(draw, text, f, width):
    lines, cur = [], ""
    for tk in tokens(text):
        if draw.textlength(cur + tk, font=f) > width and cur:
            if tk in "、。，．・？！）」』":
                cur += tk  # 句読点は行頭に送らない
                continue
            lines.append(cur)
            cur = tk
        else:
            cur += tk
    if cur:
        lines.append(cur)
    return lines


def caption_frame(chart, label, sub, ok, idx, total):
    W = 1280
    chart = fit_width(chart.convert("RGB"), W)
    band = 196
    img = Image.new("RGB", (W, chart.height + band), "white")
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, band], fill=SOFT)
    d.text((48, 22), f"条件 {idx}/{total}", font=font(FONT_R, 26), fill=(90, 90, 90))
    d.text((48, 58), label, font=font(FONT_B, 42), fill=INK)
    d.text((48, 122), sub, font=font(FONT_B, 40), fill=PRIMARY if ok else NG)
    img.paste(chart, (0, band))
    return img


def cover(title, chart, verdict_text, ok):
    W, H = 1280, 670
    img = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 12], fill=PRIMARY)
    d.text((56, 44), "ライフプランシミュレーター ｜ この家族の場合は？", font=font(FONT_R, 26), fill=(90, 90, 90))
    f = font(FONT_B, 46)
    y = 96
    for line in wrap(d, title, f, W - 112)[:4]:
        d.text((56, y), line, font=f, fill=INK)
        y += 64
    # 右下にグラフの一部
    c = fit_width(chart.convert("RGB"), 720)
    c = c.crop((0, 0, c.width, min(c.height, H - y - 40)))
    img.paste(c, (W - c.width - 24, H - c.height - 24))
    vf = font(FONT_B, 28)
    vy = H - 150
    for line in wrap(d, verdict_text, vf, W - c.width - 100)[:4]:
        d.text((56, vy), line, font=vf, fill=PRIMARY if ok else NG)
        vy += 40
    return img


for fid, fam in RES.items():
    outdir = os.path.join(ROOT, "images", fid)
    os.makedirs(outdir, exist_ok=True)
    variants = [(k, v) for k, v in fam["results"].items() if isinstance(v, dict) and "label" in v]
    frames = []
    for i, (vid, r) in enumerate(variants, 1):
        for kind in ("assets", "cashflow", "summary"):
            src = os.path.join(RAW, f"{fid}__{vid}__{kind}.png")
            if os.path.exists(src):
                fit_width(Image.open(src).convert("RGB"), 1280).save(os.path.join(outdir, f"{vid}_{kind}.png"), optimize=True)
        src = os.path.join(RAW, f"{fid}__{vid}__assets.png")
        if not os.path.exists(src):
            continue
        at65 = next((x for x in r["at"] if x and x["age"] == 65), None)
        sub = verdict(r) + (f"・65歳 {man(at65['fin'])}" if at65 else "")
        frames.append(caption_frame(Image.open(src), r["label"], sub, r["shortfallAge"] is None, i, len(variants)))
    if frames:
        h = max(f.height for f in frames)
        frames = [f if f.height == h else f.crop((0, 0, f.width, h)) for f in frames]
        small = [f.resize((960, round(f.height * 960 / f.width)), Image.LANCZOS) for f in frames]
        small[0].save(os.path.join(outdir, "compare.gif"), save_all=True, append_images=small[1:], duration=2200, loop=0, optimize=True)
        first_vid, first = variants[0]
        last = variants[-1][1]
        line = f"{first['label']}: {verdict(first)}　→　{last['label']}: {verdict(last)}"
        cover(fam["title"], Image.open(os.path.join(RAW, f"{fid}__{first_vid}__assets.png")), line, last["shortfallAge"] is None).save(os.path.join(outdir, "cover.png"), optimize=True)
    print(fid, len(frames), "frames")
