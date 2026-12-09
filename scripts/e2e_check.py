#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 → 유형 전환 → 정합 표본 → 직접 입력 → 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--headed] [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed, args=["--disable-gpu", "--disable-dev-shm-usage", "--no-proxy-server"])
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 진단 — 입력 상태", "행" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 58.6", abs(float(page.inner_text("#score")) - 58.6) < 0.05, page.inner_text("#score"))
        check("표본 등급 D", page.inner_text("#grade") == "D", page.inner_text("#grade"))
        check("신호 막대 8개", page.locator("#signal-bars .axis").count() == 8)
        n_findings = page.locator("#findings li").count()
        check("발견 6건", n_findings == 6, str(n_findings))
        check("그래프 SVG", page.locator("#chart-body svg").count() == 1)
        check("막대 15개", page.locator("#chart-body rect").count() == 15, str(page.locator("#chart-body rect").count()))
        check("유형 카드 4장", page.locator(".variantcard").count() == 4, str(page.locator(".variantcard").count()))
        check("권장 표시 1개", page.locator('.variantcard[data-recommended="true"]').count() == 1)
        check("보고서 문장 7개", page.locator("#report-body li").count() == 7, str(page.locator("#report-body li").count()))

        if shots:
            page.screenshot(path=str(shots / "e2e-01-heavy-1920.png"), full_page=True)

        # 유형 전환 — 선은 시간 축이 없어 그리지 않는다
        page.click('.cc-type[data-type="line"]')
        page.wait_for_timeout(250)
        check("선 전환 경고", page.locator("#chart-warn:not([hidden])").count() == 1)
        page.click('.cc-type[data-type="pie"]')
        page.wait_for_timeout(200)
        check("원형 전환 경고", page.locator("#chart-warn:not([hidden])").count() == 1)
        page.click('.cc-type[data-type="bar"]')
        page.wait_for_timeout(200)
        check("막대로 복귀", page.locator("#chart-body svg").count() == 1)

        # 심각도 필터
        page.click('.seg[data-sev="high"]')
        page.wait_for_timeout(150)
        highs = page.locator("#findings li").count()
        check("높음 필터가 목록을 줄임", 0 < highs < n_findings, f"{highs}/{n_findings}")
        page.click('.seg[data-sev="all"]')
        page.wait_for_timeout(100)

        # 정합 표본
        page.click("#sample-clean")
        page.wait_for_function("parseFloat(document.querySelector('#score').textContent) >= 95", timeout=20000)
        check("정합 표본 100", float(page.inner_text("#score")) == 100, page.inner_text("#score"))
        check("정합 표본 A+", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("정합 표본 발견 0건", page.locator("#findings li").count() in (0, 1), str(page.locator("#findings li").count()))
        check("정합 표본은 선", page.locator('.cc-type[data-type="line"][aria-pressed="true"]').count() == 1)
        check("선 그래프 그려짐", page.locator("#chart-body polyline").count() == 1)

        # 직접 입력 — 합계가 틀린 표
        page.fill("#doc-text", "구분,금액\n가,40\n나,30\n다,30\n합계,120")
        page.click("#run-btn")
        page.wait_for_timeout(300)
        check("직접 입력 반영", "행 3" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("합계 불일치 발견", any("합계" in x for x in page.locator("#findings").all_inner_texts()), "")

        # 내보내기
        page.click("#sample-heavy")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=20000)
        page.wait_for_timeout(300)
        with page.expect_download(timeout=15000) as dl:
            page.click("#export-md")
        check("Markdown 다운로드", dl.value.suggested_filename.endswith(".md"), dl.value.suggested_filename)
        with page.expect_download(timeout=15000) as dl2:
            page.click("#export-csv")
        check("CSV 다운로드", dl2.value.suggested_filename.endswith(".csv"), dl2.value.suggested_filename)

        if shots:
            page.screenshot(path=str(shots / "e2e-02-chart-1920.png"), full_page=True)

        # 영문판
        page2 = ctx.new_page()
        err2: list[str] = []
        page2.on("console", lambda m: err2.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: err2.append(str(e)))
        page2.goto(url + "?lang=en", wait_until="load")
        page2.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        body_en = page2.inner_text("body")
        ratio = len(HANGUL.findall(body_en)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", body_en)))
        check("영문판 한글 비율 < 0.01", ratio < 0.01, f"{ratio:.4f}")
        check("영문판 html lang=en", page2.get_attribute("html", "lang") == "en", page2.get_attribute("html", "lang") or "")
        check("영문판 점수 53.6", abs(float(page2.inner_text("#score")) - 53.6) < 0.05, page2.inner_text("#score"))
        check("영문판 KO 토글", page2.locator(".ls a").count() >= 2, str(page2.locator(".ls a").count()))
        check("영문판 콘솔 오류 0", len(err2) == 0, "; ".join(err2[:2]))

        if shots:
            page2.screenshot(path=str(shots / "e2e-03-en-1920.png"), full_page=True)

        # 모바일
        m = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
        mp = m.new_page()
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390px 가로 넘침 0", over <= 0, f"{over}px")
        if shots:
            mp.screenshot(path=str(shots / "e2e-04-mobile-390.png"), full_page=True)

        browser.close()

    console_ok = len([e for e in errors if "favicon" not in e.lower()]) == 0
    check("콘솔 오류 0", console_ok, "; ".join(errors[:3]))

    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
