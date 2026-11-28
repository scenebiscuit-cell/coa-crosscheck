// "My COAs": the saved library's data helpers. Storage and the page live in app.js; these are pure.
const test = require("node:test");
const assert = require("node:assert/strict");
const CORE = require("../src/core.js");
const RULES = require("../src/rules.js");
const SAMPLES = require("../src/samples.js");

const rs = RULES.byId("CA-AU");
// RULES.byId falls back to Texas for an unknown id; a restore must not re-judge a COA under the wrong rules
const exact = (id) => RULES.SETS.find((s) => s.id === id);
function entry(id, i = 0, extra = {}) {
  const d = CORE.parseText(SAMPLES[i].text);
  const e = CORE.libraryEntry(d, CORE.evaluate(d, rs), rs, { id, now: `2026-11-${String(10 + i).padStart(2, "0")}T12:00:00.000Z` });
  return Object.assign(e, extra);
}
const all = () => SAMPLES.map((_, i) => entry("s" + i, i));

// a fictional flower COA with a terpene panel (none of the samples lists terpenes)
const TERP_COA = `Certificate of Analysis
Sample Name: Test Haze
Matrix: Flower
POTENCY
Analyte  Result  Unit
THCA  24.10  %
Δ9-THC  0.80  %
TERPENES
Analyte  Result  Unit
beta-Myrcene  0.82  %
Limonene  0.41  %
beta-Caryophyllene  0.36  %
Linalool  0.12  %`;

test("libraryEntry: summary, verdict, type, and the full reading for reopening", () => {
  const e = entry("a", 0);
  assert.equal(e.id, "a");
  assert.equal(e.ruleset, "CA-AU");
  assert.ok(["hold", "review", "clear"].includes(e.verdict));
  assert.equal(e.card.schema, "coa-card/1");
  assert.ok(e.card.review, "the verdict is kept, since it's the visitor's own record");
  assert.equal(e.notes, "");
  assert.equal(e.rating, null);
  assert.deepEqual(e.data, CORE.parseText(SAMPLES[0].text));
  assert.ok(JSON.stringify(e).length < 20000, "small enough to keep hundreds in browser storage");
});

test("topTerpenes: the three highest, with units", () => {
  assert.deepEqual(CORE.topTerpenes(CORE.parseText(TERP_COA)), ["beta-Myrcene 0.82%", "Limonene 0.41%", "beta-Caryophyllene 0.36%"]);
  assert.deepEqual(CORE.topTerpenes(CORE.parseText(SAMPLES[0].text)), []);
});

test("libraryKey: the same COA saved twice matches; another batch doesn't", () => {
  const a = entry("a", 0), b = entry("b", 0);
  assert.equal(CORE.libraryKey(a), CORE.libraryKey(b));
  b.card.product.batch = "OTHER-1";
  assert.notEqual(CORE.libraryKey(a), CORE.libraryKey(b));
});

test("librarySort: both directions, numbers as numbers, missing values last", () => {
  const es = all();
  const byThc = CORE.librarySort(es, "thc", "desc").map((e) => CORE.potencyText(e.card.thc, e.formClass));
  assert.equal(byThc[0], "82.16%");
  const rated = [entry("x", 0, { rating: 2 }), entry("y", 1, { rating: null }), entry("z", 2, { rating: 5 })];
  assert.deepEqual(CORE.librarySort(rated, "rating", "desc").map((e) => e.id), ["z", "x", "y"]);
  assert.deepEqual(CORE.librarySort(rated, "rating", "asc").map((e) => e.id), ["x", "z", "y"], "unrated stays last going up too");
  assert.deepEqual(CORE.librarySort(es, "saved", "desc").map((e) => e.id), ["s4", "s3", "s2", "s1", "s0"]);
  const names = CORE.librarySort(es, "name", "asc").map((e) => e.card.product.name);
  assert.deepEqual(names, [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())));
});

test("libraryFilter: by type and by text in name, lab, notes, or terpenes", () => {
  const es = all();
  const flower = CORE.libraryFilter(es, { type: "smokable" });
  assert.ok(flower.length >= 1 && flower.every((e) => e.formClass === "smokable"));
  es[1].notes = "Great for sleep";
  assert.deepEqual(CORE.libraryFilter(es, { text: "SLEEP" }).map((e) => e.id), ["s1"]);
  const d = CORE.parseText(TERP_COA);
  const t = CORE.libraryEntry(d, CORE.evaluate(d, rs), rs, { id: "t" });
  assert.deepEqual(CORE.libraryFilter([...es, t], { text: "limonene" }).map((e) => e.id), ["t"]);
});

test("potencyText: dosed products by the unit, others by concentration", () => {
  const es = all();
  const gummy = es.find((e) => e.formClass === "edible");
  assert.match(CORE.potencyText(gummy.card.thc, gummy.formClass), /mg\/unit$/);
  const flower = es.find((e) => e.formClass === "smokable");
  assert.match(CORE.potencyText(flower.card.thc, flower.formClass), /%$/);
});

test("libraryCompare: one column per COA, a row for anything either lists", () => {
  const [a, b] = all();
  const rows = CORE.libraryCompare([a, b]);
  assert.ok(rows.every((r) => r.values.length === 2));
  const labels = rows.map((r) => r.label);
  for (const l of ["Verdict", "Total THC", "THC per unit", "Notes"]) assert.ok(labels.includes(l), l);
  const names = new Set([...a.card.cannabinoids, ...b.card.cannabinoids].map((c) => c.name));
  assert.equal(rows.filter((r) => r.group === "Cannabinoids").length, names.size);
});

test("libraryCsv: quotes commas and quotes, and defuses spreadsheet formulas", () => {
  const e = entry("a", 0, { notes: '=HYPERLINK("http://x","click"), then "more"', rating: 4 });
  const csv = CORE.libraryCsv([e]);
  const [head, line] = csv.trim().split("\r\n");
  assert.equal(head.split(",")[0], "Saved");
  assert.ok(line.includes(`"'=HYPERLINK(""http://x"",""click""), then ""more"""`));
  assert.ok(line.includes(",4,"), "the rating stays a number");
});

test("libraryRestore: round-trips a backup and keeps notes and ratings", () => {
  const es = [entry("a", 0, { notes: "Smooth <b>not bold</b>", rating: 5 }), entry("b", 2)];
  const back = JSON.parse(JSON.stringify(CORE.libraryBackup(es, "2026-11-28T00:00:00.000Z")));
  const r = CORE.libraryRestore(back, exact);
  assert.equal(r.skipped, 0);
  assert.deepEqual(r.entries.map((e) => e.id), ["a", "b"]);
  assert.equal(r.entries[0].notes, "Smooth <b>not bold</b>", "kept as text; the page shows it as text");
  assert.equal(r.entries[0].rating, 5);
  assert.equal(r.entries[0].verdict, es[0].verdict);
});

test("libraryRestore: rejects other files and skips bad entries", () => {
  assert.throws(() => CORE.libraryRestore("not json", RULES.byId), /valid JSON/);
  assert.throws(() => CORE.libraryRestore({ schema: "coa-card/1", entries: [] }, RULES.byId), /backup/);
  const good = entry("a", 0);
  const r = CORE.libraryRestore({ schema: CORE.LIBRARY_SCHEMA, entries: [
    good, { id: "b", ruleset: "NOPE", data: good.data }, { id: "c", ruleset: "CA-AU" },
    { ...good, id: "<script>", notes: "x".repeat(5000), rating: 9 },
  ] }, exact);
  assert.equal(r.entries.length, 2);
  assert.equal(r.skipped, 2);
  assert.notEqual(r.entries[1].id, "<script>", "an unsafe id is replaced");
  assert.equal(r.entries[1].notes.length, 2000);
  assert.equal(r.entries[1].rating, null);
});

test("misreadReport: a short report of what was read, with self-check warnings", () => {
  const d = CORE.parseText(SAMPLES[0].text);
  d.cannabinoids[0].value = 9e9;   // an impossible value, so the self-check warns
  const r = CORE.misreadReport({ data: d, result: CORE.evaluate(d, rs), rs, source: "Built-in parser", fileName: "coa.pdf", page: "https://scenebiscuit.com/coa-crosscheck/" });
  assert.match(r.subject, /^COA misread: /);
  assert.match(r.body, /^What looks wrong\?/);
  for (const s of ["Rules: California · Adult-use (CA-AU)", "Read by: Built-in parser", "File: coa.pdf", "Self-check: Some values can't be right", "Cannabinoids as read:"]) assert.ok(r.body.includes(s), s);
  assert.ok(r.body.length <= 1800);
  const none = CORE.misreadReport({ fileName: "scan.pdf", note: "This PDF is a scan." });
  assert.equal(none.subject, "COA misread: scan.pdf");
  assert.ok(none.body.includes("Note: This PDF is a scan.") && !none.body.includes("undefined"));
});

test("misreadReport: no blank lines for details that aren't there", () => {
  const r = CORE.misreadReport({ fileName: "scan.pdf" });
  assert.ok(!/\n\n/.test(r.body.split("----")[1]), "only the space to write in is blank");
});
