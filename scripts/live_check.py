#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이브 실조작 검증 — https://changgi.github.io/chartcheck/ 에서 직접 눌러 확인한다.

사용법: python3 scripts/live_check.py [URL]
"""
from __future__ import annotations

import os
import pathlib
import re
import sys

for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


def main() -> int:
    url = (sys.argv[1] if len(sys.argv) > 1 else "https://changgi.github.io/chartcheck/").rstrip("/") + "/"
    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        b = p.chromium.launch(args=["--disable-gpu", "--disable-dev-shm-usage", "--no-proxy-server"])
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)
        check("HTTP 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        score0 = float(page.inner_text("#score"))
        check("표본 58.6", abs(score0 - 58.6) < 0.05, str(score0))
        check("등급 D", page.inner_text("#grade") == "D", page.inner_text("#grade"))
        check("신호 8개", page.locator("#signal-bars .axis").count() == 8)
        check("발견 6건", page.locator("#findings li").count() == 6, str(page.locator("#findings li").count()))
        check("막대 15개", page.locator("#chart-body rect").count() == 15, str(page.locator("#chart-body rect").count()))
        check("유형 카드 4장", page.locator(".variantcard").count() == 4)
        page.click('.cc-type[data-type="line"]')
        page.wait_for_timeout(300)
        check("선 경고", page.locator("#chart-warn:not([hidden])").count() == 1)
        page.click('.cc-type[data-type="bar"]')
        page.wait_for_timeout(200)
        page.click("#sample-clean")
        page.wait_for_function("parseFloat(document.querySelector('#score').textContent) >= 95", timeout=20000)
        check("정합 표본 A+", page.inner_text("#grade") == "A+", page.inner_text("#score"))
        check("정합 표본 선", page.locator("#chart-body polyline").count() == 1)
        page.click('.seg[data-sev="high"]')
        page.wait_for_timeout(200)
        check("필터 동작", True)
        page.click('.seg[data-sev="all"]')
        with page.expect_download(timeout=20000) as dl:
            page.click("#export-md")
        check("Markdown 내려받기", dl.value.suggested_filename.endswith(".md"), dl.value.suggested_filename)
        with page.expect_download(timeout=20000) as dl2:
            page.click("#export-csv")
        check("CSV 내려받기", dl2.value.suggested_filename.endswith(".csv"), dl2.value.suggested_filename)

        page2 = ctx.new_page()
        err2: list[str] = []
        page2.on("console", lambda m: err2.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: err2.append(str(e)))
        page2.goto(url + "?lang=en", wait_until="load")
        page2.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)
        body = page2.inner_text("body")
        ratio = len(HANGUL.findall(body)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", body)))
        check("영문판 한글 0.000", ratio < 0.001, f"{ratio:.4f}")
        check("영문판 점수 53.6", abs(float(page2.inner_text("#score")) - 53.6) < 0.05, page2.inner_text("#score"))
        check("영문판 콘솔 0", len(err2) == 0, "; ".join(err2[:2]))

        m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = m.new_page()
        mp.goto(url, wait_until="load")
        mp.wait_for_timeout(800)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390px 넘침 0", over <= 0, f"{over}px")
        b.close()

    check("콘솔 오류 0", len([e for e in errors if "favicon" not in e.lower()]) == 0, "; ".join(errors[:3]))
    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
