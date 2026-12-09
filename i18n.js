/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 표": "01 — Table",
"02 — 점수": "02 — Score",
"03 — 그래프": "03 — Chart",
"04 — 유형": "04 — Types",
"05 — 보고서": "05 — Report",
"06 — 규칙": "06 — Rules",
"0기준": "Zero",
"0에서 시작한다": "Bars start at zero",
"1열": "1 column",
"2개": "2",
"CSV 저장": "Save CSV",
"Chartcheck 홈": "Chartcheck home",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Changgi Song · MIT License · no server, no personal data",
"· 외부 CDN 0 · 정적 페이지": "· 0 external CDN · static page",
"간격": "Gaps",
"값": "Value",
"값이 사실인지, 단위가 올바른지, 색과 글꼴이 좋은지는 이 도구가 알 수 없습니다. 표본은 모두 가상이며, 붙여넣은 표는 전송되지 않고 저장되지도 않습니다. 그래프는 표의 숫자만으로 그리며, 차트 라이브러리를 쓰지 않습니다(외부 CDN 0).": "Whether values are true, whether the unit is right, and whether colours and type look good are beyond this tool. Every sample is fictional; pasted tables are never sent or stored. Charts are drawn from the table's numbers alone, with no chart library and no external CDN.",
"같은 표, 네 가지 그래프": "One table, four charts",
"고칠 자리 6곳": "6 places to fix",
"권장": "Best",
"권장 유형으로 그려 보면": "Drawn as the recommended type",
"규칙": "Rules",
"그래프": "Chart",
"그래프 유형": "chart types",
"그래프 적합 점수": "Chart suitability score",
"낮음": "Low",
"내 표 넣기": "Add my table",
"높음": "High",
"라벨": "Labels",
"막대": "Bar",
"막대 적합": "Bar suitability",
"막대의 길이는 0에서 잰 값입니다. 축을 최솟값에서 자르면 작은 차이가 크게 보입니다. 이 도구는 그 배율을 이 표의 숫자로 계산해 함께 적습니다.": "A bar's length is measured from zero. Trimming the axis at the lowest value makes small differences look large, and the tool computes that factor from this table's numbers.",
"만든 사람": "Made by",
"머리글 없는 표": "Table without a header",
"모양이 유형을 정한다": "Shape picks the type",
"무엇을 판정하고, 무엇은 하지 않는가": "What it judges, and what it does not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(행·열·값의 수·검사 규칙)을 함께 적습니다. 이 보고서는 값이 사실인지, 그래프가 예쁜지는 판정하지 않습니다.": "Every sentence carries the condition it was measured under — rows, columns, value count, rule version. This report does not judge whether the values are true or the chart is beautiful.",
"바닥글 링크": "Footer links",
"바로 진단하기": "Start the check",
"발견한 것": "What it found",
"버전": "Version",
"보고서": "Report",
"보통": "Medium",
"붙여넣은 표는 어디로도 전송되지 않습니다. 첫 줄이 머리글, 마지막의 합계 행은 따로 검산합니다.": "A pasted table is sent nowhere. The first row is the header; a final total row is re-added separately.",
"비우기": "Clear",
"사용 안내": "How to use",
"선": "Line",
"숫자에 조건을 붙여": "Numbers with their conditions",
"시간 열이 있으면 선, 범주와 값 하나면 막대, 수치 두 개면 점, 전체의 조각이면 원형입니다. 유형은 취향이 아니라 표의 모양에서 나옵니다.": "A time column means a line, a category with one value means bars, two numbers mean dots, parts of a whole mean a pie. The type comes from the table's shape, not from taste.",
"신호": "signals",
"심각도 필터": "Severity filter",
"어긋난 자리": "Where it breaks",
"엑셀·구글 시트에서 복사한 표를 붙여넣으면 됩니다. 탭·쉼표·세미콜론·파이프를 읽고, 첫 줄을 머리글로 봅니다. 점검은 브라우저 안에서만 돌고 표는 저장되지 않습니다.": "Copy a table out of Excel or Google Sheets and paste it here. Tabs, commas, semicolons and pipes are read, and the first row is taken as the header. The check runs inside the browser and the table is not stored.",
"여덟 신호": "Eight signals",
"요약": "Totals",
"원형": "Pie",
"유형": "Types",
"유형마다 이 표에 맞는 정도를 따로 채점합니다. 점수가 낮은 유형은 이 표에서 쓰면 안 되는 이유가 그 카드에 적혀 있습니다.": "Each type is scored for this table separately. A low-scoring type says on its card why it should not be used here.",
"음수 값": "Negative values",
"이 도구는 브라우저에서 표를 셉니다. JavaScript를 켜 주세요.": "This tool reads the table in your browser. Please turn JavaScript on.",
"이 표를 그림으로 옮기면 무엇이 위험한가": "What goes wrong when this table becomes a picture",
"이 표에 이 그래프가 맞나": "Does this chart fit this table?",
"이 표의 숫자로 직접 그립니다. 막대는 언제나 0에서 시작하고, 선은 시간 축의 간격을 있는 그대로 두며, 원형은 조각의 합이 전체와 같을 때만 그립니다. 유형을 바꿔 그 위험을 비교할 수 있습니다.": "It draws from this table's own numbers. Bars always start at zero, lines keep the real spacing of the time axis, and a pie is drawn only when its slices add to the whole. Switch the type to compare the risk.",
"인쇄 · PDF": "Print · PDF",
"적합": "Fit",
"전송": "sent",
"전체": "All",
"점": "Dots",
"점수": "Score",
"점수는 여덟 신호의 합입니다. 점수와 별도로, 이 도구가 확인하지 못한 것(값의 사실 여부·그래프의 미적 완성도)을 항상 함께 적습니다.": "The score is the sum of eight signals. Apart from the score, the tool always states what it could not check: whether the values are true and whether the chart looks finished.",
"조각": "Parts",
"주요 섹션": "Main sections",
"진단하기": "Check",
"차트 라이브러리": "chart library",
"축": "Axis",
"파일 선택": "Choose a file",
"판정 규칙": "How it judges",
"표": "Table",
"표 넣기로 바로 가기": "Skip to the table",
"표를 그대로 붙여넣으세요": "Paste the table as it is",
"표를 붙여넣으면 먼저 어떤 그래프가 이 표의 모양에 맞는지 고릅니다. 이어서 사람이 흔히 하는 네 가지 실수 — 0에서 시작하지 않은 축, 합계가 맞지 않는 원형, 간격이 다른 시계열, 확인하지 않은 합계 — 를 이 표의 숫자로 계산해 보여 줍니다.": "Paste a table and Chartcheck first picks the chart its shape calls for. It then computes four common mistakes with this table's own numbers: an axis that does not start at zero, a pie whose parts do not add up, a time series with uneven gaps, and a total nobody re-added.",
"표본 · 지역별 순증감": "Sample · Change by district",
"표본 — 고칠 곳이 많은 표": "Sample — a table with problems",
"표본 — 모양이 맞는 표": "Sample — a table that fits",
"표본 표 진단 요약": "Sample table check summary",
"표에서 그래프로, 왜곡 없이": "From table to chart, without the lie",
"표의 모양에서 그래프 유형을 고르고, 축·조각·간격·합계가 만드는 왜곡을 숫자로 보여 주는 정적 페이지입니다. 표를 고치거나 어디로 보내지 않습니다.": "A static page that picks a chart type from the shape of a table and shows, in numbers, the distortion that axes, slices, gaps and totals create. It does not edit or send your table.",
"합계 행의 값을 원자료에서 다시 더해 확인합니다. 합이 맞지 않으면 원형 그래프는 조각이 전체를 채우지 못합니다.": "The total row is re-added from the source values. When it does not match, a pie cannot fill its whole.",
"합계 행의 주장": "The total row claims",
"합계는 다시 더한다": "Totals are re-added",
"해석": "Reading",
"행": "Rows",
"행 15 · 발견 6건": "15 rows · 6 findings"
};
  var RULES = [];
  var TITLE_EN = "Chartcheck — Does this chart fit this table?";
  var META_EN = {"description": "Paste a table and Chartcheck picks the chart its shape calls for, then shows in numbers what a trimmed axis, a pie that does not add up, uneven time gaps and an unchecked total would distort. The table never leaves the browser.", "og:locale": "en_US", "og:title": "Does this chart fit this table?", "og:description": "Chart type from the table's shape, and the distortion of axes, slices, gaps and totals computed from its own numbers.", "twitter:title": "Chartcheck — Does this chart fit this table?", "twitter:description": "Type choice, zero base, slice sums and time gaps — checked inside the browser.", "og:image:alt": "Chartcheck screen — a chart that fits the table and its warnings"};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
