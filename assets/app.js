/*!
 * app.js — Chartcheck 화면. 판정은 chartcheck.js, 이 파일은 입력·그리기·내보내기만 한다.
 */
import { analyze, SIGNALS, VERSION, RULE_DATE, escapeHtml, parsePeriod } from "./chartcheck.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");
const SVGNS = "http://www.w3.org/2000/svg";

let state = null;
let filter = "all";
let chartType = "bar";

const COLORS = ["#22304d", "#a13f26", "#7d6208", "#1c5c46", "#4d6f74", "#6b5b8f", "#8a5a2b", "#2f6b8f"];
const colName = (c) => (c && c.name) || (EN ? `Column ${c.index + 1}` : `열 ${c.index + 1}`);

const T = {
  ko: {
    ready: (s) => `행 ${NF.format(s.rows)} · 열 ${s.cols} · 숫자 ${NF.format(s.numbers)}개 · 글자 ${NF.format(s.chars)}자`,
    empty: "표를 기다리는 중입니다.",
    noDoc: "진단할 표가 없습니다.",
    band: {
      ready: "그래프 적합 — 표시된 곳만 확인하면 됩니다",
      partial: "부분 적합 — 유형을 바꾸거나 표를 고쳐야 합니다",
      poor: "적합하지 않음 — 권장 유형부터 보세요",
    },
    scoreNote: (v) => `규칙 ${v}`,
    signalsNote: (n) => `${n} / 8 신호 충족`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "왜곡을 찾지 못했습니다. 남은 것은 사람이 확인할 몫입니다.",
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 브라우저 권한을 확인해 주세요.",
    savedMd: "Markdown 파일을 저장했습니다.",
    savedCsv: "CSV 파일을 저장했습니다.",
    reportStatus: "인쇄 대화상자에서 PDF로 저장할 수 있습니다.",
    fileError: "파일을 읽지 못했습니다.",
    fileTooBig: "1MB 이하 파일만 열 수 있습니다.",
    types: { bar: "막대", line: "선", pie: "원형", scatter: "점" },
    signals: {
      read: { name: "해석", ev: (s) => `행 ${s.rows} · 열 ${s.cols}의 표를 읽음`, next: "첫 줄에 머리글을 넣고, 숫자 열과 범주 열을 분명히 나누세요." },
      fit: { name: "적합", ev: (s) => `권장 ${s.type} 유형 ${Math.round(s.variant)}점`, next: "점수가 가장 높은 유형을 쓰거나, 표를 그 유형에 맞게 고치세요." },
      baseline: { name: "0 기준", ev: (s) => (s.negatives ? `음수 ${s.negatives}개 · 최솟값 ${NF.format(s.min)}` : `모든 값이 0 이상`), next: "음수가 있으면 0을 가운데 두고 양쪽으로 그리세요. 축을 자르지 마세요." },
      parts: { name: "조각", ev: (s) => (s.applicable ? (s.totalOk === false ? "조각의 합이 합계와 다름" : "조각의 합이 전체와 맞음") : "전체의 조각이 아님"), next: "원형은 조각의 합이 전체와 같을 때만 쓰세요." },
      intervals: { name: "간격", ev: (s) => (s.gaps ? `구간 ${s.gaps}개의 간격 배율 ${s.skew}` : "시간 축이 없음"), next: "시계열의 간격이 고르지 않으면 선을 끊거나 간격을 표시하세요." },
      axis: { name: "축·단위", ev: (s) => `${s.unitMarked ? "단위 표기 있음" : "단위 표기 없음"}${s.decimalsMixed ? " · 소수 자릿수 혼용" : ""}`, next: "머리글에 단위를 적고, 소수 자릿수를 하나로 맞추세요." },
      summary: { name: "요약", ev: (s) => (s.checked ? `합계 차이 ${s.diff}` : "검산할 합계 행이 없음"), next: "합계 행을 원자료에서 다시 더해 고치세요." },
      labels: { name: "라벨", ev: (s) => `긴 라벨 ${s.long}개 · 중복 ${s.dup}쌍`, next: "긴 이름은 줄이고, 같은 이름은 구분되는 이름으로 바꾸세요." },
    },
    code: {
      empty_table: { title: "표가 비어 있음", fix: () => "값이 있는 표를 붙여넣으세요." },
      no_header: { title: "머리글이 없음", fix: (d) => `첫 줄에 열 이름 ${d.cols}개를 넣으세요. 첫 줄이 제목이면 머리글이 아닙니다.` },
      few_rows: { title: "행이 적음", fix: (d) => `행이 ${d.rows}개뿐입니다. 그래프로 보이려면 세 행 이상이 필요합니다.` },
      no_numbers: { title: "숫자 열이 없음", fix: () => "그래프로 옮기려면 숫자로 읽히는 열이 하나는 있어야 합니다." },
      total_mismatch: { title: "합계 행이 틀림", fix: (d) => `합계 행에 ${NF.format(d.stated)}이라 적혀 있지만 원자료를 더하면 ${NF.format(d.sum)}입니다. 합계를 고치세요.` },
      decimals_mixed: { title: "소수 자릿수가 다름", fix: () => "같은 열의 값마다 소수 자릿수가 다릅니다. 하나로 맞추세요." },
      no_unit: { title: "단위 표기가 없음", fix: () => "머리글에 단위를 괄호로 적으세요 — 예: 방문자 수(명)." },
      too_many_bars: { title: "막대가 너무 많음", fix: (d) => `막대가 ${d.rows}개입니다. 상위 몇 개만 남기거나 표로 두세요.` },
      many_bars: { title: "막대가 많음", fix: (d) => `막대가 ${d.rows}개입니다. 이름이 겹치지 않는지 확인하고, 묶을 수 있으면 묶으세요.` },
      negative_bars: { title: "음수 값", fix: (d) => `음수 ${d.count}개가 있습니다. 0을 가운데 두고 양쪽으로 그리세요.` },
      flat_bars: { title: "값 차이가 거의 없음", fix: (d) => `값의 차이가 최댓값의 ${d.spread}%입니다. 막대로는 구분되지 않으니 점이나 표가 낫습니다.` },
      line_no_time: { title: "시간 축이 없음", fix: () => "선 그래프는 시간이나 순서가 있어야 합니다. 이 표에는 없습니다." },
      line_short: { title: "점이 적음", fix: (d) => `점이 ${d.points}개뿐입니다. 선은 네 점 이상일 때 흐름을 보여 줍니다.` },
      line_gaps: { title: "시간 간격이 고르지 않음", fix: (d) => `구간 간격이 최대 ${d.skew}배 차이납니다. 같은 칸에 놓으면 기울기가 거짓이 됩니다.` },
      line_dup_period: { title: "같은 시점이 두 번", fix: () => "같은 시점이 두 번 나옵니다. 하나로 합치세요." },
      pie_not_parts: { title: "전체의 조각이 아님", fix: () => "원형은 전체를 나눈 값을 그릴 때만 맞습니다. 이 표는 그런 표가 아닙니다." },
      pie_negative: { title: "원형에 음수", fix: (d) => `음수 ${d.count}개는 조각으로 그릴 수 없습니다.` },
      pie_slices: { title: "조각이 너무 많음", fix: (d) => `조각이 ${d.slices}개입니다. 여섯 개 이하로 묶으세요.` },
      pie_tiny: { title: "아주 작은 조각", fix: (d) => `2% 미만 조각이 ${d.count}개입니다. '기타'로 묶으세요.` },
      pie_sum: { title: "조각의 합이 전체와 다름", fix: (d) => `조각을 더하면 ${NF.format(d.sum)}인데 합계는 ${NF.format(d.stated)}입니다. 원형은 전체를 채우지 못합니다.` },
      scatter_needs_two: { title: "수치가 하나뿐", fix: () => "점 그래프는 수치 열이 둘 필요합니다." },
      scatter_short: { title: "점이 적음", fix: (d) => `점이 ${d.points}개뿐입니다.` },
    },
    variantVerdict: {
      bar: { good: "이 표의 기본값입니다. 0에서 시작하면 길이가 값을 정직하게 보여 줍니다.", mid: "그릴 수는 있지만 다른 유형이 이 표에 더 맞습니다.", low: "이 표를 막대로 옮기면 읽는 사람이 잘못 볼 수 있습니다." },
      line: { good: "시간의 흐름을 그대로 보여 줍니다. 간격도 실제 시간에 맞춰 두었습니다.", mid: "점이 적거나 간격이 고르지 않아 흐름이 과장될 수 있습니다.", low: "시간 축이 없어 선의 기울기에 의미가 없습니다." },
      pie: { good: "조각의 합이 전체와 맞습니다. 여섯 조각 이하일 때 읽힙니다.", mid: "조각이 많거나 작아 읽기 어렵습니다.", low: "전체의 조각이 아니거나 합이 맞지 않아 원형이 거짓말을 합니다." },
      scatter: { good: "두 수치의 관계를 그대로 보여 줍니다.", mid: "점이 적어 관계를 말하기 어렵습니다.", low: "수치 열이 둘 필요합니다." },
    },
    chartNote: {
      bar: (r) => (r.truncation ? `막대는 0에서 시작합니다. 축을 최솟값 ${NF.format(r.truncation.floor)}에서 자르면 큰 두 값의 차이가 ${r.truncation.cut}배로 보입니다 (0 기준 ${r.truncation.zero}배).` : "막대는 0에서 시작합니다. 축을 자르지 않았습니다."),
      line: (r) => (r.stats.hasTime ? "선은 실제 시간 간격으로 그리고, 세로축은 값의 범위에 맞춥니다(길이가 아니라 위치를 읽는 그림). 빠진 시점은 빈칸으로 남깁니다." : "시간 축이 없어 순서를 입력 순서로 두었습니다."),
      pie: () => "조각의 합이 전체와 같을 때만 그립니다.",
      scatter: () => "가로는 첫 번째 수치 열, 세로는 두 번째 수치 열입니다.",
    },
    chartWarn: {
      pie: "이 표는 원형으로 그릴 수 없습니다 — 음수 값이 있거나 전체의 조각이 아닙니다. 아래 유형 카드에서 이유를 확인하세요.",
      scatter: "점 그래프에는 수치 열이 둘 필요합니다. 이 표에는 하나뿐입니다.",
      line: "시간 열이 없어 선을 그리지 않습니다. 억지로 그리면 기울기가 뜻을 갖지 못합니다.",
      empty: "그릴 값이 없습니다.",
    },
    report: (r) => [
      `표 ${NF.format(r.stats.rows)}행 · ${r.stats.cols}열, 숫자 ${NF.format(r.stats.numbers)}개, 글자 ${NF.format(r.stats.chars)}자 — 이 조건에서 셌습니다.`,
      `권장 유형은 ${r.recommended}이고 이 표에서 ${Math.round(r.variants.find((v) => v.type === r.recommended).score)}점입니다.`,
      r.stats.totalChecked
        ? `합계 행이 있습니다. 원자료를 더하면 ${NF.format(r.stats.sum)}이고 표의 주장과 ${r.stats.totalOk ? "일치" : "불일치"}합니다.`
        : `합계 행이 없어 검산할 것이 없습니다. 원자료의 합은 ${NF.format(r.stats.sum)}입니다.`,
      `값의 범위는 ${NF.format(r.stats.min)}에서 ${NF.format(r.stats.max)}이고, 음수는 ${r.signals.baseline.negatives}개입니다.`,
      r.stats.hasTime
        ? `시간 열이 있고 구간 ${r.stats.gaps}개의 간격 배율은 ${r.signals.intervals.skew}입니다.`
        : "시간 열이 없습니다. 선 그래프의 근거가 없습니다.",
      `단위 표기 ${r.signals.axis.unitMarked ? "있음" : "없음"}, 소수 자릿수 혼용 ${r.signals.axis.decimalsMixed ? "있음" : "없음"}, 긴 라벨 ${r.signals.labels.long}개, 중복 라벨 ${r.signals.labels.dup}쌍입니다.`,
      `그래프 적합 ${r.score.toFixed(1)}/100 (${r.grade}). 확인하지 못한 것: 값의 사실 여부, 단위의 정확성, 색과 글꼴의 완성도.`,
    ],
    printTitle: "표 → 그래프 진단",
    chartAria: (t, n) => `${t} 그래프, 값 ${n}개`,
    variantsNote: (t) => `${t} 유형`,
  },
  en: {
    ready: (s) => `${NF.format(s.rows)} rows · ${s.cols} columns · ${NF.format(s.numbers)} numbers · ${NF.format(s.chars)} characters`,
    empty: "Waiting for a table.",
    noDoc: "Nothing to check yet.",
    band: {
      ready: "Chart-ready — only the marked places need a look",
      partial: "Partly suitable — change the type or fix the table",
      poor: "Not suitable — start from the recommended type",
    },
    scoreNote: (v) => `rules ${v}`,
    signalsNote: (n) => `${n} / 8 signals satisfied`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "No distortion found. What remains is a human check.",
    copied: "Copied.",
    copyFail: "Could not copy. Check the browser permission.",
    savedMd: "Saved a Markdown file.",
    savedCsv: "Saved a CSV file.",
    reportStatus: "You can save a PDF from the print dialog.",
    fileError: "Could not read the file.",
    fileTooBig: "Only files up to 1MB can be opened.",
    types: { bar: "Bar", line: "Line", pie: "Pie", scatter: "Scatter" },
    signals: {
      read: { name: "Reading", ev: (s) => `read ${s.rows} rows · ${s.cols} columns`, next: "Put column names in the first row and keep numbers and categories apart." },
      fit: { name: "Fit", ev: (s) => `recommended ${s.type} scores ${Math.round(s.variant)}`, next: "Use the highest-scoring type, or change the table to suit it." },
      baseline: { name: "Zero base", ev: (s) => (s.negatives ? `${s.negatives} negatives · min ${NF.format(s.min)}` : "every value is zero or more"), next: "With negatives, draw both sides of zero and never cut the axis." },
      parts: { name: "Parts", ev: (s) => (s.applicable ? (s.totalOk === false ? "parts do not add to the total" : "parts add to the whole") : "not parts of a whole"), next: "Use a pie only when the parts add to the whole." },
      intervals: { name: "Intervals", ev: (s) => (s.gaps ? `${s.gaps} gaps · skew ${s.skew}` : "no time axis"), next: "When time gaps differ, break the line or show the gaps." },
      axis: { name: "Axis·unit", ev: (s) => `${s.unitMarked ? "unit marked" : "no unit"}${s.decimalsMixed ? " · mixed decimals" : ""}`, next: "Put the unit in the header and use one decimal precision." },
      summary: { name: "Totals", ev: (s) => (s.checked ? `total differs by ${s.diff}` : "no total row to check"), next: "Re-add the total row and correct it." },
      labels: { name: "Labels", ev: (s) => `${s.long} long · ${s.dup} duplicate`, next: "Shorten long names and make duplicates distinct." },
    },
    code: {
      empty_table: { title: "Empty table", fix: () => "Paste a table that has values." },
      no_header: { title: "No header", fix: (d) => `Put names for all ${d.cols} columns in the first row. A title line is not a header.` },
      few_rows: { title: "Too few rows", fix: (d) => `Only ${d.rows} rows. A chart needs at least three.` },
      no_numbers: { title: "No numeric column", fix: () => "A chart needs at least one column that reads as numbers." },
      total_mismatch: { title: "Total row is wrong", fix: (d) => `The total row says ${NF.format(d.stated)} but the values add up to ${NF.format(d.sum)}. Fix the total.` },
      decimals_mixed: { title: "Mixed decimal precision", fix: () => "Values in the same column use different decimal precision. Use one." },
      no_unit: { title: "No unit", fix: () => "Put the unit in the header in brackets — e.g. Visitors (people)." },
      too_many_bars: { title: "Too many bars", fix: (d) => `${d.rows} bars. Keep the top few or leave it as a table.` },
      many_bars: { title: "Many bars", fix: (d) => `${d.rows} bars. Check that labels do not collide and group them if you can.` },
      negative_bars: { title: "Negative values", fix: (d) => `${d.count} negative values. Draw both sides of zero.` },
      flat_bars: { title: "Values barely differ", fix: (d) => `The spread is ${d.spread}% of the maximum. Bars cannot show it; use dots or a table.` },
      line_no_time: { title: "No time axis", fix: () => "A line needs time or order, and this table has none." },
      line_short: { title: "Too few points", fix: (d) => `Only ${d.points} points. A line shows a trend from four points up.` },
      line_gaps: { title: "Uneven time gaps", fix: (d) => `Gaps differ by up to ${d.skew}×. Placing them in equal steps makes the slope untrue.` },
      line_dup_period: { title: "Same period twice", fix: () => "A period appears twice. Merge it." },
      pie_not_parts: { title: "Not parts of a whole", fix: () => "A pie fits data that divides a whole. This table does not." },
      pie_negative: { title: "Negative slice", fix: (d) => `${d.count} negative values cannot be drawn as slices.` },
      pie_slices: { title: "Too many slices", fix: (d) => `${d.slices} slices. Group into six or fewer.` },
      pie_tiny: { title: "Tiny slices", fix: (d) => `${d.count} slices are under 2%. Group them as “other”.` },
      pie_sum: { title: "Slices do not add up", fix: (d) => `The slices add to ${NF.format(d.sum)} but the total says ${NF.format(d.stated)}. The pie cannot fill the whole.` },
      scatter_needs_two: { title: "Only one number column", fix: () => "A scatter needs two numeric columns." },
      scatter_short: { title: "Too few points", fix: (d) => `Only ${d.points} points.` },
    },
    variantVerdict: {
      bar: { good: "The default for this table. Starting at zero keeps the lengths honest.", mid: "It can be drawn, but another type suits this table better.", low: "As bars, this table would mislead the reader." },
      line: { good: "It shows the flow of time honestly, with real spacing kept.", mid: "Few points or uneven gaps would exaggerate the trend.", low: "With no time axis the slope means nothing." },
      pie: { good: "The parts add to the whole and there are six slices or fewer.", mid: "Too many or too small slices to read.", low: "The parts do not make a whole, so the pie would lie." },
      scatter: { good: "It shows the relation between two numbers as it is.", mid: "Too few points to speak of a relation.", low: "It needs two numeric columns." },
    },
    chartNote: {
      bar: (r) => (r.truncation ? `Bars start at zero. Trimming the axis to the lowest value (${NF.format(r.truncation.floor)}) would make the top two values look ${r.truncation.cut}× apart instead of ${r.truncation.zero}×.` : "Bars start at zero. The axis is not trimmed."),
      line: (r) => (r.stats.hasTime ? "A line keeps real time spacing and scales the vertical axis to the value range (position, not length). Missing periods stay empty." : "With no time axis, points follow input order."),
      pie: () => "Drawn only when the slices add up to the whole.",
      scatter: () => "Horizontal is the first numeric column, vertical the second.",
    },
    chartWarn: {
      pie: "This table cannot be a pie — it has negative values or is not parts of a whole. The type cards below say why.",
      scatter: "A scatter needs two numeric columns; this table has one.",
      line: "There is no time column, so no line is drawn. Forcing one would give the slope no meaning.",
      empty: "There is nothing to draw.",
    },
    report: (r) => [
      `${NF.format(r.stats.rows)} rows · ${r.stats.cols} columns, ${NF.format(r.stats.numbers)} numbers, ${NF.format(r.stats.chars)} characters — counted under these conditions.`,
      `The recommended type is ${r.recommended}, scoring ${Math.round(r.variants.find((v) => v.type === r.recommended).score)} for this table.`,
      r.stats.totalChecked
        ? `There is a total row. The values add to ${NF.format(r.stats.sum)} and the stated total ${r.stats.totalOk ? "matches" : "does not match"}.`
        : `There is no total row to check; the values add to ${NF.format(r.stats.sum)}.`,
      `Values range from ${NF.format(r.stats.min)} to ${NF.format(r.stats.max)}, with ${r.signals.baseline.negatives} negatives.`,
      r.stats.hasTime
        ? `A time column exists; ${r.stats.gaps} gaps have a skew of ${r.signals.intervals.skew}.`
        : "There is no time column, so a line has no basis.",
      `Unit ${r.signals.axis.unitMarked ? "marked" : "not marked"}, mixed decimals ${r.signals.axis.decimalsMixed ? "present" : "absent"}, ${r.signals.labels.long} long labels, ${r.signals.labels.dup} duplicate pairs.`,
      `Chart suitability ${r.score.toFixed(1)}/100 (${r.grade}). Not checked: whether the values are true, whether the unit is right, and the visual finish.`,
    ],
    printTitle: "Table to chart check",
    chartAria: (t, n) => `${t} chart with ${n} values`,
    variantsNote: (t) => `${t} type`,
  },
};

const t = T[EN ? "en" : "ko"];

/* ── 입력 ─────────────────────────────────────────────────────────────── */

async function loadSample(which) {
  const suffix = EN ? "en" : "ko";
  try {
    const res = await fetch(`data/sample-${which}-${suffix}.md`, { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    return await res.text();
  } catch (e) {
    return "";
  }
}

async function useSample(which) {
  const text = await loadSample(which);
  $("#doc-text").value = text;
  run();
}

function run() {
  const text = $("#doc-text").value;
  if (!text.trim()) {
    state = null;
    renderEmpty();
    return;
  }
  state = analyze(text);
  chartType = state.recommended;
  render();
}

const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

function renderEmpty() {
  $("#score").textContent = "—";
  $("#grade").textContent = "—";
  $("#gate").textContent = t.noDoc;
  $("#input-status").textContent = t.empty;
  $("#c-high").textContent = "0";
  $("#c-med").textContent = "0";
  $("#c-low").textContent = "0";
  $("#signal-bars").innerHTML = "";
  $("#findings").innerHTML = "";
  $("#chart-body").innerHTML = "";
  $("#variant-cards").innerHTML = "";
  $("#report-body").innerHTML = "";
  $("#chart-note").textContent = "";
  $("#chart-warn").hidden = true;
}

function render() {
  const r = state;
  $("#input-status").textContent = t.ready(r.stats);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#grade").dataset.grade = r.grade;
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "ready" ? "1" : "0";
  $("#score-note").textContent = t.scoreNote(r.ruleDate);
  $("#signals-note").textContent = t.signalsNote(SIGNALS.filter((s) => r.signals[s.key].score >= s.max * 0.9).length);
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));
  renderBars(r);
  renderFindings(r);
  renderChart(r);
  renderVariants(r);
  renderReport(r);
  $$(".cc-type").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.type === chartType)));
}

function renderBars(r) {
  const box = $("#signal-bars");
  box.innerHTML = "";
  for (const s of SIGNALS) {
    const v = r.signals[s.key];
    const row = document.createElement("div");
    row.className = "axis";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.signals[s.key].name;
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = Math.max(3, Math.round((v.score / s.max) * 100)) + "%";
    fill.dataset.low = v.score < s.max * 0.5 ? "1" : "0";
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${Math.round(v.score)}/${s.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const ul = $("#findings");
  ul.innerHTML = "";
  const list = filter === "all" ? r.findings : r.findings.filter((f) => f.severity === filter);
  if (!r.findings.length || !list.length) {
    const li = document.createElement("li");
    li.className = "finding finding--empty";
    li.textContent = t.noFindings;
    ul.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: f.code, fix: () => "" };
    const li = document.createElement("li");
    li.className = "finding";
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title;
    head.append(h);
    const text = document.createElement("p");
    text.className = "finding__text";
    text.textContent = c.fix(f.data);
    body.append(head, text);
    li.append(badge, body);
    ul.appendChild(li);
  }
}

/* ── 그래프 ───────────────────────────────────────────────────────────── */

function el(tag, attrs, text) {
  const n = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
  if (text != null) n.textContent = String(text);
  return n;
}

function svgRoot(w, h, label) {
  const svg = el("svg", { viewBox: `0 0 ${w} ${h}`, role: "img", "aria-label": label });
  return svg;
}

function niceTicks(min, max, n) {
  const span = max - min || 1;
  const raw = span / n;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const start = Math.ceil(min / step - 1e-9) * step;
  const out = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    const r = Math.round(v * 1e6) / 1e6;
    out.push(Math.abs(r) < 1e-9 ? 0 : r);
  }
  return out;
}

function fmt(v) {
  return NF.format(Math.round(v * 10) / 10);
}

function barChart(r) {
  const rows = r.labels.map((l, i) => ({ label: l, v: r.values[i] ?? 0 }));
  const W = 1000;
  const rowH = rows.length > 10 ? 22 : 26;
  const H = 46 + rows.length * rowH + 34;
  const left = 300;
  const right = 100;
  const plot = W - left - right;
  const min = Math.min(0, ...rows.map((d) => d.v));
  const max = Math.max(0, ...rows.map((d) => d.v));
  const span = max - min || 1;
  const x = (v) => left + ((v - min) / span) * plot;
  const svg = svgRoot(W, H, t.chartAria(t.types.bar, rows.length));

  for (const v of niceTicks(min, max, 5)) {
    const gx = x(v);
    svg.appendChild(el("line", { x1: gx, y1: 26, x2: gx, y2: H - 26, stroke: "#e7e2d4", "stroke-width": 1 }));
    svg.appendChild(el("text", { x: gx, y: H - 10, "text-anchor": "middle", "font-size": 11, fill: "#5f594c" }, fmt(v)));
  }
  const zero = x(0);
  svg.appendChild(el("line", { x1: zero, y1: 26, x2: zero, y2: H - 26, stroke: "#22304d", "stroke-width": 1.4, "stroke-opacity": 0.5 }));

  rows.forEach((d, i) => {
    const y = 36 + i * rowH;
    const x0 = x(Math.min(0, d.v));
    const x1 = x(Math.max(0, d.v));
    svg.appendChild(el("rect", { x: x0, y, width: Math.max(1.5, x1 - x0), height: rowH - 9, rx: 2.5, fill: d.v < 0 ? "#a13f26" : COLORS[0], "fill-opacity": d.v < 0 ? 0.9 : 0.88 }));
    svg.appendChild(el("text", { x: left - 12, y: y + rowH - 13, "text-anchor": "end", "font-size": 12, fill: "#2a3347" }, d.label.length > 22 ? d.label.slice(0, 21) + "…" : d.label));
    const lx = d.v < 0 ? zero + 7 : x1 + 6;
    svg.appendChild(el("text", { x: lx, y: y + rowH - 13, "text-anchor": "start", "font-size": 11.5, fill: d.v < 0 ? "#a13f26" : "#4a5366" }, fmt(d.v)));
  });
  return svg;
}

function lineChart(r) {
  const n = r.values.length;
  const W = 1000;
  const H = 440;
  const padL = 76;
  const padR = 36;
  const padT = 30;
  const padB = 58;
  const svg = svgRoot(W, H, t.chartAria(t.types.line, n));
  if (n < 2) return svg;

  const timeCol = r.columns.filter((c) => c.time)[0];
  let xs;
  if (timeCol) {
    const keys = r.table.rows.map((row) => {
      const p = parsePeriod(row[timeCol.index]);
      return p ? p.key : null;
    });
    if (keys.every((k) => k != null)) {
      const kmin = Math.min(...keys);
      const kmax = Math.max(...keys);
      const kspan = kmax - kmin || 1;
      xs = keys.map((k) => padL + ((k - kmin) / kspan) * (W - padL - padR));
    }
  }
  if (!xs) xs = r.values.map((_, i) => padL + (i / Math.max(1, n - 1)) * (W - padL - padR));

  const dmax = Math.max(...r.values);
  const dmin = Math.min(...r.values);
  const pad = (dmax - dmin) * 0.18 || Math.abs(dmax) * 0.1 || 1;
  const max = dmax + pad;
  const min = dmin - pad;
  const span = max - min || 1;
  const y = (v) => padT + (1 - (v - min) / span) * (H - padT - padB);

  for (const v of niceTicks(min, max, 5)) {
    const gy = y(v);
    svg.appendChild(el("line", { x1: padL, y1: gy, x2: W - padR, y2: gy, stroke: "#e7e2d4", "stroke-width": 1 }));
    svg.appendChild(el("text", { x: padL - 10, y: gy + 4, "text-anchor": "end", "font-size": 11, fill: "#5f594c" }, fmt(v)));
  }
  svg.appendChild(el("text", { x: padL - 52, y: padT - 8, "font-size": 11, fill: "#5f594c" }, r.columns[r.valueCol] ? colName(r.columns[r.valueCol]) : ""));

  const pts = r.values.map((v, i) => `${xs[i].toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  svg.appendChild(el("polyline", { points: pts, fill: "none", stroke: COLORS[0], "stroke-width": 2.6, "stroke-linejoin": "round", "stroke-linecap": "round" }));
  r.values.forEach((v, i) => {
    svg.appendChild(el("circle", { cx: xs[i], cy: y(v), r: 3.6, fill: "#f5f2e9", stroke: COLORS[0], "stroke-width": 2 }));
    const every = n > 8 ? 2 : 1;
    if (i % every === 0 || i === n - 1) {
      const lab = r.labels[i] || "";
      svg.appendChild(el("text", { x: xs[i], y: H - 24, "text-anchor": "middle", "font-size": 11, fill: "#4a5366" }, lab.length > 12 ? lab.slice(0, 11) + "…" : lab));
    }
  });
  return svg;
}

function pieChart(r) {
  const W = 1000;
  const H = 420;
  const svg = svgRoot(W, H, t.chartAria(t.types.pie, r.values.length));
  const sum = r.values.reduce((s, v) => s + Math.max(0, v), 0) || 1;
  const cx = 320;
  const cy = 205;
  const R = 150;
  let a0 = -Math.PI / 2;
  r.values.forEach((v, i) => {
    const frac = Math.max(0, v) / sum;
    const a1 = a0 + frac * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p0 = [cx + R * Math.cos(a0), cy + R * Math.sin(a0)];
    const p1 = [cx + R * Math.cos(a1), cy + R * Math.sin(a1)];
    const d = frac >= 0.9999
      ? `M ${cx - R} ${cy} a ${R} ${R} 0 1 0 ${2 * R} 0 a ${R} ${R} 0 1 0 ${-2 * R} 0`
      : `M ${cx} ${cy} L ${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A ${R} ${R} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} Z`;
    svg.appendChild(el("path", { d, fill: COLORS[i % COLORS.length], "fill-opacity": 0.92, stroke: "#f5f2e9", "stroke-width": 1.5 }));
    a0 = a1;

    const ly = 60 + i * 30;
    svg.appendChild(el("rect", { x: 610, y: ly - 11, width: 12, height: 12, rx: 2.5, fill: COLORS[i % COLORS.length] }));
    const lab = (r.labels[i] || "").slice(0, 22);
    svg.appendChild(el("text", { x: 630, y: ly, "font-size": 12, fill: "#2a3347" }, `${lab} · ${Math.round((v / sum) * 1000) / 10}%`));
  });
  return svg;
}

function scatterChart(r) {
  const W = 1000;
  const H = 440;
  const padL = 76;
  const padR = 36;
  const padT = 30;
  const padB = 54;
  const svg = svgRoot(W, H, t.chartAria(t.types.scatter, r.values.length));
  const nums = r.columns.filter((c) => c.numeric);
  if (nums.length < 2) return svg;
  const xs = r.table.rows.map((row) => Number(String(row[nums[0].index]).replace(/[^\d.\-]/g, "")));
  const ys = r.table.rows.map((row) => Number(String(row[nums[1].index]).replace(/[^\d.\-]/g, "")));
  const xmin = Math.min(...xs);
  const xmax = Math.max(...xs);
  const ymin = Math.min(...ys);
  const ymax = Math.max(...ys);
  const X = (v) => padL + ((v - xmin) / (xmax - xmin || 1)) * (W - padL - padR);
  const Y = (v) => padT + (1 - (v - ymin) / (ymax - ymin || 1)) * (H - padT - padB);
  for (let i = 0; i <= 4; i++) {
    const gy = padT + ((H - padT - padB) * i) / 4;
    svg.appendChild(el("line", { x1: padL, y1: gy, x2: W - padR, y2: gy, stroke: "#e7e2d4", "stroke-width": 1 }));
    svg.appendChild(el("text", { x: padL - 10, y: gy + 4, "text-anchor": "end", "font-size": 11, fill: "#5f594c" }, fmt(ymax - ((ymax - ymin) * i) / 4)));
  }
  xs.forEach((v, i) => {
    if (!isFinite(v) || !isFinite(ys[i])) return;
    svg.appendChild(el("circle", { cx: X(v), cy: Y(ys[i]), r: 4, fill: COLORS[1], "fill-opacity": 0.8 }));
  });
  svg.appendChild(el("text", { x: W / 2, y: H - 12, "text-anchor": "middle", "font-size": 11, fill: "#4a5362" }, colName(nums[0])));
  svg.appendChild(el("text", { x: 14, y: 20, "font-size": 11, fill: "#4a5362" }, colName(nums[1])));
  return svg;
}

function chartInvalid(r, type) {
  if (!r.values.length) return "empty";
  if (type === "pie") {
    const v = r.variants.find((x) => x.type === "pie");
    if (v.score < 50) return "pie";
  }
  if (type === "scatter" && r.columns.filter((c) => c.numeric).length < 2) return "scatter";
  if (type === "line" && !r.stats.hasTime) return "line";
  return null;
}

function renderChart(r) {
  const box = $("#chart-body");
  box.innerHTML = "";
  const bad = chartInvalid(r, chartType);
  const warn = $("#chart-warn");
  if (bad) {
    warn.hidden = false;
    warn.textContent = t.chartWarn[bad];
    const empty = document.createElement("p");
    empty.className = "cc-empty";
    empty.textContent = t.chartNote[chartType](r);
    box.appendChild(empty);
    $("#chart-note").textContent = "";
    return;
  }
  warn.hidden = true;
  const svg = chartType === "bar" ? barChart(r) : chartType === "line" ? lineChart(r) : chartType === "pie" ? pieChart(r) : scatterChart(r);
  box.appendChild(svg);
  $("#chart-note").textContent = t.chartNote[chartType](r);
}

/* ── 유형 카드 ────────────────────────────────────────────────────────── */

function renderVariants(r) {
  const box = $("#variant-cards");
  box.innerHTML = "";
  for (const v of r.variants) {
    const card = document.createElement("article");
    card.className = "variantcard";
    card.dataset.recommended = String(v.type === r.recommended);
    const head = document.createElement("div");
    head.className = "variantcard__head";
    const name = document.createElement("h3");
    name.textContent = t.types[v.type];
    const badge = document.createElement("span");
    badge.className = "variantcard__score";
    badge.dataset.band = v.score >= 85 ? "good" : v.score >= 60 ? "mid" : "low";
    badge.textContent = `${Math.round(v.score)}`;
    head.append(name, badge);
    const verdict = document.createElement("p");
    verdict.className = "variantcard__verdict";
    const band = v.score >= 85 ? "good" : v.score >= 60 ? "mid" : "low";
    verdict.textContent = t.variantVerdict[v.type][band];
    const trapList = document.createElement("ul");
    trapList.className = "variantcard__traps";
    for (const [code] of v.traps.slice(0, 3)) {
      const li = document.createElement("li");
      li.textContent = (t.code[code] || { title: code }).title;
      trapList.appendChild(li);
    }
    if (v.type === r.recommended) {
      const flag = document.createElement("span");
      flag.className = "variantcard__flag";
      flag.textContent = EN ? "recommended" : "권장";
      card.appendChild(flag);
    }
    card.append(head, verdict, trapList);
    box.appendChild(card);
  }
}

/* ── 보고서 ───────────────────────────────────────────────────────────── */

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function reportText() {
  if (!state) return "";
  return t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n");
}

function findingsCsv() {
  if (!state) return "";
  const rows = [[EN ? "severity" : "심각도", EN ? "code" : "코드", EN ? "title" : "제목", EN ? "fix" : "고침"]];
  for (const f of state.findings) {
    const c = t.code[f.code] || { title: f.code, fix: () => "" };
    rows.push([t.sev[f.severity], f.code, c.title, c.fix(f.data)]);
  }
  const esc = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  return "\uFEFF" + rows.map((row) => row.map(esc).join(",")).join("\r\n") + "\r\n";
}

function download(name, text, type) {
  const blob = new Blob([text], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function copyText(text, statusEl) {
  try {
    await navigator.clipboard.writeText(text);
    statusEl.textContent = t.copied;
  } catch (e) {
    statusEl.textContent = t.copyFail;
  }
}

/* ── 이벤트 ───────────────────────────────────────────────────────────── */

function wire() {
  $("#run-btn").addEventListener("click", run);
  $("#clear-btn").addEventListener("click", () => {
    $("#doc-text").value = "";
    state = null;
    renderEmpty();
    $("#doc-text").focus();
  });
  $("#sample-heavy").addEventListener("click", () => useSample("heavy"));
  $("#sample-heavy-2").addEventListener("click", () => useSample("heavy"));
  $("#sample-clean").addEventListener("click", () => useSample("clean"));

  $("#file-input").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      $("#input-status").textContent = t.fileTooBig;
      return;
    }
    try {
      $("#doc-text").value = await file.text();
      run();
    } catch (err) {
      $("#input-status").textContent = t.fileError;
    }
  });

  $$(".cc-type").forEach((b) => {
    b.addEventListener("click", () => {
      chartType = b.dataset.type;
      $$(".cc-type").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state) renderChart(state);
    });
  });

  $$(".seg[data-sev]").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg[data-sev]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state) renderFindings(state);
    });
  });

  $("#copy-report").addEventListener("click", () => copyText(reportText(), $("#report-status")));
  $("#export-md").addEventListener("click", () => {
    download("chartcheck-report.md", reportText() + "\n", "text/markdown;charset=utf-8");
    $("#report-status").textContent = t.savedMd;
  });
  $("#export-csv").addEventListener("click", () => {
    download("chartcheck-findings.csv", findingsCsv(), "text/csv;charset=utf-8");
    $("#report-status").textContent = t.savedCsv;
  });
  $("#print-report").addEventListener("click", () => window.print());
}

wire();
useSample("heavy");
