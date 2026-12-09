import { describe, it, expect } from "vitest";
import fsNode from "node:fs";
import path from "node:path";
import {
  analyze,
  parseTable,
  parseNumber,
  parsePeriod,
  gradeOf,
  SIGNALS,
  VERSION,
  RULE_DATE,
} from "../assets/chartcheck.js";

const read = (p) => fsNode.readFileSync(path.join(process.cwd(), p), "utf8");
const heavyKo = read("data/sample-heavy-ko.md");
const cleanKo = read("data/sample-clean-ko.md");
const heavyEn = read("data/sample-heavy-en.md");
const cleanEn = read("data/sample-clean-en.md");

describe("metadata", () => {
  it("exports a version and a rule date", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-09");
  });
  it("has eight signals adding to 100", () => {
    expect(SIGNALS).toHaveLength(8);
    expect(SIGNALS.reduce((s, x) => s + x.max, 0)).toBe(100);
  });
  it("grades by band", () => {
    expect(gradeOf(100)).toBe("A+");
    expect(gradeOf(90)).toBe("A+");
    expect(gradeOf(89.9)).toBe("A");
    expect(gradeOf(45)).toBe("D");
    expect(gradeOf(0)).toBe("F");
  });
});

describe("parseNumber", () => {
  it("reads plain, grouped and decimal numbers", () => {
    expect(parseNumber("1,234.5").v).toBe(1234.5);
    expect(parseNumber(" 42 ").v).toBe(42);
    expect(parseNumber("–")?.v).toBeUndefined();
  });
  it("reads percent and currency marks", () => {
    expect(parseNumber("12.5%").v).toBe(12.5);
    expect(parseNumber("12.5%").pct).toBe(true);
    expect(parseNumber("₩1,200").v).toBe(1200);
  });
  it("reads parentheses as negative", () => {
    expect(parseNumber("(42)").v).toBe(-42);
    expect(parseNumber("-7").v).toBe(-7);
  });
  it("returns null for text", () => {
    expect(parseNumber("합계")).toBeNull();
    expect(parseNumber("")).toBeNull();
  });
});

describe("parsePeriod", () => {
  it("reads Korean and ISO months", () => {
    expect(parsePeriod("2026-01").m).toBe(1);
    expect(parsePeriod("2026년 3월").m).toBe(3);
    expect(parsePeriod("2026.07").m).toBe(7);
  });
  it("reads quarters and English months", () => {
    expect(parsePeriod("Q1 2026").m).toBe(1);
    expect(parsePeriod("Mar 2026").m).toBe(3);
    expect(parsePeriod("2026").m).toBe(0);
  });
  it("returns null for a category", () => {
    expect(parsePeriod("서울특별시 강남구")).toBeNull();
  });
});

describe("parseTable", () => {
  it("reads tab separated text and a total row", () => {
    const t = parseTable("구분\t값\n가\t1\n나\t2\n합계\t3");
    expect(t.header).toEqual(["구분", "값"]);
    expect(t.rows).toHaveLength(2);
    expect(t.total).toEqual(["합계", "3"]);
  });
  it("reads comma separated text with quotes", () => {
    const t = parseTable('name,value\n"a, b",1\nc,2');
    expect(t.rows[0][0]).toBe("a, b");
    expect(t.rows[1][1]).toBe("2");
  });
  it("reads pipe tables", () => {
    const t = parseTable("| a | b |\n| 1 | 2 |");
    expect(t.header).toEqual(["a", "b"]);
  });
});

describe("heavy sample (KO)", () => {
  const r = analyze(heavyKo);
  it("scores 58.6 D with six findings", () => {
    expect(r.score).toBe(58.6);
    expect(r.grade).toBe("D");
    expect(r.findings).toHaveLength(6);
  });
  it("recommends bars for a table with no time axis", () => {
    expect(r.recommended).toBe("bar");
    expect(r.variants.find((v) => v.type === "line").score).toBeLessThan(50);
  });
  it("catches the total row that does not add up", () => {
    expect(r.stats.totalOk).toBe(false);
    expect(r.stats.sum).toBe(490);
    expect(r.findings.some((f) => f.code === "total_mismatch")).toBe(true);
  });
  it("catches the missing header, negatives and many bars", () => {
    const codes = r.findings.map((f) => f.code);
    expect(codes).toContain("no_header");
    expect(codes).toContain("negative_bars");
    expect(codes).toContain("too_many_bars");
    expect(r.signals.baseline.negatives).toBe(2);
  });
  it("cannot be drawn as a pie", () => {
    const pie = r.variants.find((v) => v.type === "pie");
    expect(pie.score).toBeLessThan(50);
  });
});

describe("clean sample (KO)", () => {
  const r = analyze(cleanKo);
  it("scores 100 A+ with no findings", () => {
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.findings).toHaveLength(0);
  });
  it("recommends a line and reads equal month gaps", () => {
    expect(r.recommended).toBe("line");
    expect(r.stats.hasTime).toBe(true);
    expect(r.signals.intervals.skew).toBe(1);
    expect(r.signals.intervals.score).toBe(12);
  });
  it("reports no total row to check", () => {
    expect(r.stats.totalChecked).toBe(false);
    expect(r.stats.sum).toBe(8510);
  });
});

describe("English samples", () => {
  it("heavy EN also fails and recommends bars", () => {
    const en = analyze(heavyEn);
    expect(en.score).toBeLessThan(65);
    expect(en.grade).toBe("D");
    expect(en.recommended).toBe("bar");
    expect(en.findings.some((f) => f.code === "total_mismatch")).toBe(true);
  });
  it("clean EN scores 100", () => {
    const en = analyze(cleanEn);
    expect(en.score).toBe(100);
    expect(en.findings).toHaveLength(0);
    expect(en.recommended).toBe("line");
  });
});

describe("types and gaps", () => {
  it("penalises a line with uneven gaps", () => {
    const r = analyze("월,값\n2026-01,10\n2026-02,12\n2026-06,18\n2026-07,20\n2026-08,26");
    expect(r.variants.find((v) => v.type === "line").traps.some((t) => t[0] === "line_gaps")).toBe(true);
    expect(r.signals.intervals.score).toBe(4);
  });
  it("keeps a pie eligible when parts add up", () => {
    const r = analyze("구분,금액\n가,40\n나,30\n다,30\n합계,100");
    const pie = r.variants.find((v) => v.type === "pie");
    expect(pie.score).toBeGreaterThanOrEqual(85);
    expect(r.signals.parts.totalOk).toBe(true);
  });
  it("flags a pie whose parts do not add up", () => {
    const r = analyze("구분,금액\n가,40\n나,30\n다,30\n합계,120");
    expect(r.variants.find((v) => v.type === "pie").traps.some((t) => t[0] === "pie_sum")).toBe(true);
  });
  it("recommends dots for two numeric columns", () => {
    const r = analyze("x,y\n1,2\n2,4\n3,9\n4,16\n5,25\n6,36");
    expect(r.recommended).toBe("scatter");
  });
  it("survives an empty table", () => {
    const r = analyze("");
    expect(r.stats.rows).toBe(0);
    expect(r.score).toBe(0);
    expect(r.findings.some((f) => f.code === "empty_table")).toBe(true);
  });
});
