/*!
 * chartcheck.js — 표 하나를 그래프로 옮길 때 생기는 왜곡을 센다. 의존 0, 네트워크 0.
 *
 * 원본 자산: Claude 백업 2026-07-15 「엑셀 데이터 기반 지도 대시보드」(`566e9afa`)와
 *            「삼성전자 투자자별 매매 현황 대시보드」(`9486a6af`) — 표를 그림으로 옮기던 작업.
 *            차트 라이브러리는 가져오지 않고, "어떤 그래프가 이 표에 맞는가 · 무엇이 오해를 만드는가"만
 *            규칙으로 옮겼다. 옮긴 규칙은 다섯 가지다.
 *
 *  1. 모양 → 유형     시간 열이 있으면 선, 범주와 값 하나면 막대, 두 수치면 점, 전체의 조각이면 원형.
 *  2. 0 기준          막대는 0에서 시작해야 한다. 자른 축이 만드는 배율을 숫자로 보여 준다.
 *  3. 조각의 합       원형은 조각의 합이 전체와 같아야 한다. 합계 행이 틀리면 원형은 거짓말이 된다.
 *  4. 시간 간격       간격이 다른 시계열을 같은 칸에 놓으면 기울기가 거짓이 된다.
 *  5. 요약의 정합     합계·비율은 원자료에서 다시 계산해 표의 주장과 맞춘다.
 */

export const VERSION = "1.0.0";
export const RULE_DATE = "2026-12-09";

export const SIGNALS = [
  { key: "read", max: 16 },
  { key: "fit", max: 18 },
  { key: "baseline", max: 14 },
  { key: "parts", max: 8 },
  { key: "intervals", max: 12 },
  { key: "axis", max: 12 },
  { key: "summary", max: 10 },
  { key: "labels", max: 10 },
];

export const GRADES = [
  [90, "A+"],
  [80, "A"],
  [70, "B"],
  [60, "C"],
  [45, "D"],
  [0, "F"],
];

export function gradeOf(score) {
  for (const [min, g] of GRADES) if (score >= min) return g;
  return "F";
}

export function escapeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const TOTAL_ROW = /^(합계|총계|전체|계|total|sum|all)$/i;

export function parseNumber(cell) {
  let s = String(cell == null ? "" : cell).trim();
  if (!s) return null;
  let pct = false;
  if (s.endsWith("%")) { pct = true; s = s.slice(0, -1); }
  s = s.replace(/[₩$€£원명개건억원천만]/g, "").replace(/[\s,]/g, "");
  let neg = false;
  if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
  if (s.startsWith("-")) { neg = true; s = s.slice(1); }
  if (s.startsWith("+")) s = s.slice(1);
  if (s === "" || !/^\d*\.?\d+$/.test(s)) return null;
  const v = Number(s);
  if (!isFinite(v)) return null;
  return { v: neg ? -v : v, pct, digits: (s.split(".")[1] || "").length, raw: String(cell).trim() };
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

export function parsePeriod(cell) {
  const s = String(cell == null ? "" : cell).trim().toLowerCase();
  if (!s) return null;
  let m = s.match(/^(\d{4})\s*[.\-/년]?\s*(\d{1,2})?\s*월?$/);
  if (m) {
    const y = Number(m[1]);
    const mo = m[2] ? Number(m[2]) : 0;
    if (mo >= 0 && mo <= 12) return { y, m: mo, key: y * 12 + mo };
  }
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return { y: Number(m[1]), m: Number(m[2]), key: Number(m[1]) * 12 + Number(m[2]) };
  m = s.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(\d{4})?$/);
  if (m) {
    const y = m[2] ? Number(m[2]) : 2026;
    return { y, m: MONTHS[m[1].slice(0, 3)], key: y * 12 + MONTHS[m[1].slice(0, 3)] };
  }
  m = s.match(/^(\d{4})$/);
  if (m) return { y: Number(m[1]), m: 0, key: Number(m[1]) * 12 };
  m = s.match(/^q([1-4])\s*(\d{4})?$/);
  if (m) {
    const y = m[2] ? Number(m[2]) : 2026;
    const mm = (Number(m[1]) - 1) * 3 + 1;
    return { y, m: mm, key: y * 12 + mm };
  }
  return null;
}

function splitLine(line, delim) {
  if (delim === "tab") return line.split("\t");
  if (delim === "pipe") return line.split("|").map((c) => c.trim()).filter((c, i, a) => !(i === 0 || i === a.length - 1) || c !== "");
  if (delim === "semi") return line.split(";");
  if (delim === "space") return line.split(/\s{2,}/);
  // 쉼표 — 따옴표 안의 쉼표는 건드리지 않는다
  const out = [];
  let cur = "";
  let q = false;
  for (const ch of line) {
    if (ch === '"') { q = !q; continue; }
    if (ch === "," && !q) { out.push(cur); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseTable(text) {
  const raw = String(text == null ? "" : text).replace(/\r/g, "").split("\n").filter((ln) => ln.trim() !== "");
  if (!raw.length) return { header: [], rows: [], total: null, delimiter: "comma", issues: ["empty"] };
  const sample = raw[0];
  const delim = sample.includes("\t") ? "tab" : sample.includes("|") ? "pipe" : sample.includes(";") ? "semi" : /\s{2,}/.test(sample) && !sample.includes(",") ? "space" : "comma";
  const header = splitLine(raw[0], delim).map((c) => c.trim());
  const rows = [];
  let total = null;
  for (const line of raw.slice(1)) {
    const cells = splitLine(line, delim).map((c) => c.trim());
    if (!cells.length) continue;
    if (TOTAL_ROW.test(cells[0])) { total = cells; continue; }
    rows.push(cells);
  }
  return { header, rows, total, delimiter: delim, issues: [] };
}

function isNumCol(rows, i) {
  const vals = rows.map((r) => parseNumber(r[i]));
  const ok = vals.filter((v) => v !== null).length;
  return vals.length > 0 && ok / vals.length >= 0.8;
}

function isTimeCol(rows, i) {
  const vals = rows.map((r) => parsePeriod(r[i]));
  const ok = vals.filter((v) => v !== null).length;
  return vals.length > 0 && ok / vals.length >= 0.8;
}

export function analyze(input) {
  const table = parseTable(input);
  const { rows, total } = table;
  const cols = Math.max(table.header.length, ...rows.map((r) => r.length), total ? total.length : 0, 0);
  const header = Array.from({ length: cols }, (_, i) => (table.header[i] || "").trim());
  const nRows = rows.length;

  const colInfo = header.map((name, i) => {
    const numeric = isNumCol(rows, i) && !(i === 0 && isTimeCol(rows, i));
    const time = !numeric && isTimeCol(rows, i);
    const values = rows.map((r) => parseNumber(r[i])).filter((v) => v !== null).map((v) => v.v);
    return {
      index: i,
      name: name || "",
      numeric,
      time,
      values,
      decimals: new Set(rows.map((r) => parseNumber(r[i])).filter((v) => v !== null).map((v) => v.digits)),
    };
  });

  const numCols = colInfo.filter((c) => c.numeric);
  const timeCols = colInfo.filter((c) => c.time);
  const catCols = colInfo.filter((c) => !c.numeric && !c.time);
  const valueCol = numCols.find((c) => c.index > 0) || numCols[0] || null;
  const labelCol = catCols[0] || timeCols[0] || colInfo[0] || null;
  const values = valueCol ? valueCol.values : [];
  const labels = labelCol ? rows.map((r) => String(r[labelCol.index] ?? "").trim()) : [];

  const totalVals = total ? total.map((c) => parseNumber(c)) : null;
  const statedTotal = totalVals && valueCol ? totalVals[valueCol.index] : null;
  const sum = values.reduce((s, v) => s + v, 0);
  const sumDiff = statedTotal && statedTotal.v !== null ? Math.abs(sum - statedTotal.v) : null;
  const totalOk = sumDiff !== null ? sumDiff <= Math.max(0.51, Math.abs(statedTotal.v) * 0.002) : null;

  const negatives = values.filter((v) => v < 0);
  const max = values.length ? Math.max(...values) : 0;
  const min = values.length ? Math.min(...values) : 0;
  const spread = max !== 0 ? (max - min) / Math.abs(max) : 0;

  const periods = timeCols.length ? rows.map((r) => parsePeriod(r[timeCols[0].index])) : [];
  const gaps = [];
  for (let i = 1; i < periods.length; i++) {
    if (periods[i] && periods[i - 1]) gaps.push(periods[i].key - periods[i - 1].key);
  }
  const gapMin = gaps.length ? Math.min(...gaps) : 0;
  const gapMax = gaps.length ? Math.max(...gaps) : 0;
  const gapSkew = gapMin > 0 ? gapMax / gapMin : 0;
  const irregular = gapSkew > 1.01;
  const hasZeroGap = gaps.some((g) => g <= 0);
  const missingPeriods = timeCols.length ? gaps.filter((g) => gMax(gapMin) && g > gapMin).length : 0;

  // 원형(전체의 조각) 가능성 — 값이 모두 0 이상이고 조각 수가 적고 합계가 확인될 때
  const partsLike =
    !!valueCol && values.length > 0 && negatives.length === 0 && values.length <= 8 && (totalOk === true || (statedTotal && statedTotal.v !== null));

  const families = { bar: 0, line: 0, pie: 0, scatter: 0 };
  families.bar = scoreBar();
  families.line = scoreLine();
  families.pie = scorePie();
  families.scatter = scoreScatter();

  function scoreBar() {
    let s = 100;
    const traps = [];
    if (nRows > 12) { s -= 18; traps.push(["too_many_bars", "high", { rows: nRows }]); }
    else if (nRows > 8) { s -= 9; traps.push(["many_bars", "med", { rows: nRows }]); }
    if (negatives.length) { s -= 12; traps.push(["negative_bars", "med", { count: negatives.length }]); }
    if (spread > 0 && spread < 0.05) { s -= 8; traps.push(["flat_bars", "low", { spread: Math.round(spread * 1000) / 10 }]); }
    if (!valueCol) { s = 0; }
    return { type: "bar", score: Math.max(0, s), traps };
  }

  function scoreLine() {
    let s = 100;
    const traps = [];
    if (!timeCols.length) { s = 28; traps.push(["line_no_time", "high", {}]); }
    if (values.length < 4) { s -= 12; traps.push(["line_short", "med", { points: values.length }]); }
    if (irregular) { s -= 16; traps.push(["line_gaps", "high", { skew: Math.round(gapSkew * 100) / 100, gaps: gaps.length }]); }
    if (hasZeroGap) { s -= 10; traps.push(["line_dup_period", "med", {}]); }
    if (!valueCol) s = 0;
    return { type: "line", score: Math.max(0, s), traps };
  }

  function scorePie() {
    let s = 100;
    const traps = [];
    if (!partsLike) { s = 38; traps.push(["pie_not_parts", "high", {}]); }
    if (negatives.length) { s -= 24; traps.push(["pie_negative", "high", { count: negatives.length }]); }
    if (values.length > 6) { s -= 15; traps.push(["pie_slices", "med", { slices: values.length }]); }
    if (sum > 0) {
      const tiny = values.filter((v) => v / sum < 0.02).length;
      if (tiny) { s -= Math.min(12, tiny * 4); traps.push(["pie_tiny", "low", { count: tiny }]); }
    }
    if (totalOk === false) { s -= 26; traps.push(["pie_sum", "high", { sum: Math.round(sum * 10) / 10, stated: statedTotal.v }]); }
    if (!valueCol) s = 0;
    return { type: "pie", score: Math.max(0, s), traps };
  }

  function scoreScatter() {
    let s = 100;
    const traps = [];
    if (numCols.length < 2) { s = 26; traps.push(["scatter_needs_two", "high", {}]); }
    if (nRows < 6) { s -= 10; traps.push(["scatter_short", "med", { points: nRows }]); }
    return { type: "scatter", score: Math.max(0, s), traps };
  }

  const firstNumeric = nRows > 0 && isNumCol(rows, 0);
  const order = numCols.length >= 2 && firstNumeric ? ["scatter", "line", "bar", "pie"] : ["line", "bar", "pie", "scatter"];
  const recommended = order
    .map((k) => families[k])
    .sort((a, b) => b.score - a.score || order.indexOf(a.type) - order.indexOf(b.type))[0];

  // 자른 축이 만드는 배율 — 0에서 시작할 때와 최솟값에서 시작할 때, 큰 두 값의 비율이 어떻게 보이는가
  let truncation = null;
  if (values.length >= 2 && min > 0 && max > min) {
    const desc = [...values].sort((a, b) => b - a);
    const b1 = desc[0];
    const b2 = desc[1];
    const zero = b2 > 0 ? b1 / b2 : 0;
    const cut = b2 > min ? (b1 - min) / (b2 - min) : 0;
    if (zero > 0) {
      truncation = {
        zero: Math.round(zero * 10) / 10,
        cut: Math.round(cut * 10) / 10,
        floor: Math.round(min * 10) / 10,
      };
    }
  }

  const decimalsMixed = numCols.some((c) => c.decimals.size > 1);
  const longLabels = labels.filter((l) => l.length > 22).length;
  const dupLabels = labels.length - new Set(labels).size;
  const headerMissing = header.some((h) => !h) || header.length < 2;
  const valHeader = valueCol ? header[valueCol.index] || "" : "";
  const unitMarked =
    /[%％]/.test(valHeader) ||
    /[（(\[][^)）\]]{0,12}[)）\]]/.test(valHeader) ||
    /(?:^|[\s(（])(명|건|원|개|시간|분|초|달러|엔|유로|USD|KRW|EUR|people|cases|won|hours|days|visits)(?:[)）\s]|$)/i.test(valHeader) ||
    /[%％]/.test(rows.map((r) => r[valueCol ? valueCol.index : 1] || "").join(" "));

  const signals = {
    read: {
      score: !nRows ? 0 : clamp(16 * (0.4 + 0.4 * Math.min(1, nRows / 5) + 0.2 * (cols >= 2 ? 1 : 0)) - (headerMissing ? 4 : 0), 0, 16),
      rows: nRows,
      cols,
    },
    fit: { score: clamp(18 * (recommended.score / 100), 0, 18), type: recommended.type, variant: recommended.score },
    baseline: {
      score: !values.length ? 0 : negatives.length ? 7 : 14,
      negatives: negatives.length,
      min: Math.round(min * 10) / 10,
    },
    parts: {
      score: !partsLike ? 8 : totalOk === false ? 2 : 8,
      applicable: partsLike,
      totalOk,
    },
    intervals: {
      score: !timeCols.length ? 6 : irregular ? 4 : 12,
      skew: Math.round(gapSkew * 100) / 100,
      missing: missingPeriods,
      gaps: gaps.length,
    },
    axis: {
      score: clamp(12 - (unitMarked ? 0 : 4) - (decimalsMixed ? 3 : 0) - (longLabels ? 2 : 0), 0, 12),
      unitMarked,
      decimalsMixed,
    },
    summary: {
      score: totalOk === null ? 10 : totalOk ? 10 : 2,
      checked: totalOk !== null,
      diff: sumDiff === null ? null : Math.round(sumDiff * 10) / 10,
    },
    labels: {
      score: clamp(10 - (longLabels ? 3 : 0) - Math.min(4, dupLabels * 2) - (labels.length > 12 ? 2 : 0), 0, 10),
      long: longLabels,
      dup: dupLabels,
    },
  };

  if (!nRows) for (const k of SIGNALS) signals[k.key].score = 0;
  const rawScore = SIGNALS.reduce((s, k) => s + signals[k.key].score, 0);
  const score = Math.round((nRows ? rawScore : 0) * 10) / 10;
  const grade = gradeOf(score);
  const band = score >= 90 ? "ready" : score >= 60 ? "partial" : "poor";

  const findings = [];
  const add = (code, severity, data) => findings.push({ code, severity, block: -1, data: data || {} });
  if (!nRows) add("empty_table", "high", {});
  else {
    if (headerMissing) add("no_header", "high", { cols });
    if (nRows < 3) add("few_rows", "med", { rows: nRows });
    if (!valueCol) add("no_numbers", "high", {});
    if (totalOk === false) add("total_mismatch", "high", { sum: Math.round(sum * 10) / 10, stated: statedTotal.v });
    if (decimalsMixed) add("decimals_mixed", "low", {});
    if (!unitMarked) add("no_unit", "low", {});
    for (const [code, sev, data] of recommended.traps) add(code, sev, data);
    for (const other of order.filter((t) => t !== recommended.type)) {
      const v = families[other];
      if (v.score < 50) continue; // 고를 만한 유형만 그 함정을 알린다
      for (const [code, sev, data] of v.traps) add(code, "low", data);
    }
  }

  return {
    version: VERSION,
    ruleDate: RULE_DATE,
    table,
    columns: colInfo.map((c) => ({ index: c.index, name: c.name, numeric: c.numeric, time: c.time })),
    stats: {
      rows: nRows,
      cols,
      numbers: values.length,
      sum: Math.round(sum * 10) / 10,
      max: Math.round(max * 10) / 10,
      min: Math.round(min * 10) / 10,
      chars: String(input || "").length,
      hasTime: timeCols.length > 0,
      gaps: gaps.length,
      totalChecked: totalOk !== null,
      totalOk,
    },
    labelCol: labelCol ? labelCol.index : 0,
    valueCol: valueCol ? valueCol.index : 1,
    labels,
    values,
    totalRow: total,
    recommended: recommended.type,
    truncation,
    variants: order.map((t) => families[t]),
    signals,
    findings,
    score,
    grade,
    band,
  };
}

function gMax(v) {
  return Number.isFinite(v) ? v : 0;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export default { analyze, parseTable, parseNumber, parsePeriod, SIGNALS, gradeOf, VERSION, RULE_DATE, escapeHtml };
