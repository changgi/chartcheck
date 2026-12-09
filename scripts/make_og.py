#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Proofmark 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용.

실행: python3 scripts/make_og.py
"""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (245, 242, 233)
CARD = (255, 253, 247)
INK = (22, 29, 47)
INK2 = (42, 51, 71)
MUT = (74, 83, 102)
FAINT = (95, 89, 76)
RULE = (215, 210, 196)
NAVY = (34, 48, 77)
OK = (28, 92, 70)
SIGNAL = (161, 63, 38)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


def sans(size): return _font(FONT_SANS, size)
def sans_b(size): return _font(FONT_SANS_B, size)
def serif_b(size): return _font(FONT_SERIF_B, size)
def mono(size): return _font(FONT_MONO, size)


def icons() -> None:
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Chartcheck">
<rect width="64" height="64" rx="13" fill="#22304d"/>
<path d="M13 49h38" stroke="#f6f3e9" stroke-width="2.6" stroke-linecap="round" stroke-opacity="0.7"/>
<rect x="16" y="31" width="7" height="14" rx="1.6" fill="#f6f3e9"/>
<rect x="27" y="22" width="7" height="23" rx="1.6" fill="#f6f3e9"/>
<rect x="38" y="35" width="7" height="10" rx="1.6" fill="#c45c3a"/>
<path d="M20 20l9-6 9 14 10-12" fill="none" stroke="#c45c3a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="48" cy="16" r="3" fill="#c45c3a"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    def draw(d, s):
        d.line([(13 * s, 49 * s), (51 * s, 49 * s)], fill=(246, 243, 233, 180), width=int(2.6 * s))
        for x, y, w, h, c in [(16, 31, 7, 14, CARD), (27, 22, 7, 23, CARD), (38, 35, 7, 10, SIGNAL)]:
            d.rounded_rectangle([x * s, y * s, (x + w) * s, (y + h) * s], radius=1.6 * s, fill=c)
        d.line([(20 * s, 20 * s), (29 * s, 14 * s), (38 * s, 28 * s), (48 * s, 16 * s)], fill=SIGNAL, width=int(2.6 * s), joint="curve")
        d.ellipse([45 * s, 13 * s, 51 * s, 19 * s], fill=SIGNAL)

    for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 13 / 64), fill=NAVY)
        draw(d, size / 64)
        img.save(ASSETS / name)


def og_card() -> None:
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 40):
        d.line([x, 0, x, H], fill=(238, 234, 224), width=1)
    for y in range(0, H, 40):
        d.line([0, y, W, y], fill=(238, 234, 224), width=1)
    d.rectangle([0, 0, W, 10], fill=NAVY)

    d.rounded_rectangle([64, 54, 118, 108], radius=12, fill=NAVY)
    d.text((73, 70), "PM", font=mono(24), fill=(243, 244, 248))
    d.text((136, 58), "Proofmark", font=serif_b(40), fill=INK)
    d.text((138, 104), "원고 정합성 교정대 · manuscript consistency", font=sans(19), fill=MUT)

    d.text((64, 168), "같은 값이 두 번 다르게", font=serif_b(58), fill=INK)
    d.text((64, 240), "적히지 않았나", font=serif_b(58), fill=INK)
    d.text((64, 330), "표 합계 · 수치 대조 · 용어 변이 · 상호참조 · 되풀이 문장을 세고,", font=sans(24), fill=INK2)
    d.text((64, 368), "빨간 표시가 붙은 수정본을 만듭니다. 원고는 브라우저를 떠나지 않습니다.", font=sans(24), fill=INK2)

    # 점수 카드
    d.rounded_rectangle([792, 150, 1136, 470], radius=18, fill=CARD, outline=RULE, width=2)
    d.text((824, 176), "표본 · 연구 노트", font=sans_b(20), fill=INK)
    d.rounded_rectangle([824, 214, 900, 292], radius=12, fill=(247, 230, 224), outline=(168, 52, 31), width=2)
    d.text((840, 232), "F", font=serif_b(40), fill=SIGNAL)
    d.text((920, 222), "42.0", font=serif_b(56), fill=NAVY)
    d.text((1036, 252), "/ 100", font=mono(22), fill=FAINT)
    rows = [("표 합계 검산", "2건 틀림"), ("같은 항목 다른 값", "2쌍"), ("정의 없는 참조", "3건")] 
    y = 318
    for k, v in rows:
        d.text((824, y), k, font=sans(20), fill=INK2)
        d.text((1040, y), v, font=sans_b(20), fill=SIGNAL)
        d.line([824, y + 34, 1106, y + 34], fill=RULE, width=1)
        y += 48
    d.text((64, 536), "changgi.github.io/proofmark · MIT · no server", font=mono(19), fill=MUT)
    img.save(ROOT / "og.png")


if __name__ == "__main__":
    icons()
    og_card()
    print("icons + og.png written")
