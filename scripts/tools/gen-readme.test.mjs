import assert from "node:assert/strict";
import test from "node:test";
import { renderProfile, weeklyTotals } from "./gen-readme.mjs";

function activity(days, count = 1) {
  const weeks = [];
  for (let i = 0; i < days; i++) {
    if (i % 7 === 0) weeks.push([]);
    weeks.at(-1).push({ date: new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10), count });
  }
  return weeks;
}
const data = { github: { weeks: activity(370, 0), openSource: { merged: 0, repos: [] } } };

test("the chart covers 52 equal intervals even with a partial calendar week and a leap day", () => {
  const weeks = activity(370);
  weeks[0][5].count = 300;
  weeks.at(-1).at(-1).count = 10;
  const result = weeklyTotals(weeks);
  assert.equal(result.length, 52);
  assert.deepEqual(result[0], { start: "2024-01-07", end: "2024-01-13", total: 7 });
  assert.deepEqual(result.at(-1), { start: "2024-12-29", end: "2025-01-04", total: 16 });
  assert.equal(result.reduce((n, w) => n + w.total, 0), 373);
});

test("malformed input stops generation before files are written", () => {
  assert.throws(() => weeklyTotals(activity(363)), /52 weeks/);
  const weeks = activity(364);
  weeks[10][0].date = weeks[10][1].date;
  assert.throws(() => weeklyTotals(weeks), /continuous dates/);
  assert.throws(() => weeklyTotals(activity(364, -1)), /nonnegative/);
});

test("empty activity and missing WakaTime give a valid chart without a false peak", () => {
  const { readme, chart } = renderProfile(data);
  assert.match(readme, /0 contributions/);
  assert.doesNotMatch(readme, /busiest|WakaTime|undefined/);
  assert.doesNotMatch(chart, /NaN|Infinity/);
});

test("a WakaTime outage preserves only its last note while GitHub figures update", () => {
  const previous = renderProfile({ ...data, waka: { total: 36000, languages: [{ name: "C++" }] } });
  const github = { ...data.github, weeks: activity(368) };
  const { readme, chart } = renderProfile({ github }, previous.readme);
  assert.match(readme, /10 hours/);
  assert.match(readme, /C\+\+/);
  assert.match(readme, /364 contributions/);
  assert.match(chart, /364 contributions/);
  assert.equal(renderProfile({ github }, readme).readme, readme);
});

test("the visible profile is linked artwork, including the three live totals", () => {
  const github = { weeks: activity(366), openSource: { merged: 27 } };
  const { readme, chart } = renderProfile({ github, waka: { total: 54000, languages: [] } });
  assert.equal(readme.replace(/<[^>]+>/g, "").trim(), "");
  assert.match(readme, /href="https:\/\/github.com\/oroo-lang"/);
  assert.match(readme.split("\n")[0], /<a href="https:\/\/darky\.dev"><picture><source .*cover-mobile\.svg"><img .*cover\.svg".*<\/picture><\/a>/);
  assert.match(readme, /alt="364 contributions/);
  assert.doesNotMatch(readme, /yumeko|echobridge|kozan|dotfiles|spinup/i);
  for (const value of [364, 27, 15]) assert.ok(chart.includes(">" + value + "</text>"));
});
