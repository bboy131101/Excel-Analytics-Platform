import test from "node:test";
import assert from "node:assert/strict";
import { demoDataset } from "./demoData.js";
import { calculateFunnel, calculateMetrics, defaultMapping, getColumns, groupMetrics, inspectData, monthValue, numberValue, segmentValue } from "./metrics.js";

const mapping = defaultMapping(demoDataset.headers);

test("conversion and margin use weighted totals on comparable rows", () => {
  const rows = [
    { Visits: 1, Signups: 1, Paid: 1, Revenue: 100, Cost: 40 },
    { Visits: 9, Signups: 1, Paid: 0, Revenue: 300, Cost: 150 },
    { Visits: 10, Signups: "", Paid: "", Revenue: 100, Cost: null },
  ];
  const metrics = calculateMetrics(rows, mapping);
  assert.equal(metrics.revenue.value, 500);
  assert.deepEqual(metrics.signupRate, { value: 20, valid: 2, total: 3 });
  assert.equal(metrics.paidRate.value, 10);
  assert.equal(metrics.margin.value, 52.5);
});

test("invalid stage ordering or no denominator never becomes a false conversion rate", () => {
  const inconsistent = [{ Visits: 5, Signups: 6, Activated: 3, Paid: 1 }];
  const empty = [{ Visits: 0, Signups: 0, Activated: 0, Paid: 0, Revenue: 0, Cost: 0 }];
  assert.equal(calculateMetrics(inconsistent, mapping).signupRate.value, null);
  assert.equal(calculateFunnel(inconsistent, mapping).status, "inconsistent");
  assert.equal(calculateMetrics(empty, mapping).signupRate.value, null);
  assert.equal(calculateMetrics(empty, mapping).margin.value, null);
  assert.equal(calculateFunnel(empty, mapping).status, "empty");
  assert.equal(calculateFunnel(empty, { ...mapping, paid: "" }).status, "unmapped");
});

test("the funnel only uses fully matched rows and reports their coverage", () => {
  const rows = [
    { Visits: 100, Signups: 20, Activated: 10, Paid: 5 },
    { Visits: 500, Signups: 70, Activated: "", Paid: 40 },
  ];
  const funnel = calculateFunnel(rows, mapping);
  assert.equal(funnel.status, "ready");
  assert.equal(funnel.valid, 1);
  assert.equal(funnel.total, 2);
  assert.deepEqual(funnel.steps.map(({ value }) => value), [100, 20, 10, 5]);
  assert.deepEqual(funnel.steps.map(({ loss }) => loss), [null, 80, 10, 5]);
});

test("dates, numeric strings and quality checks handle Excel blanks and invalid values", () => {
  assert.equal(monthValue("2025-01"), "2025-01");
  assert.equal(monthValue(45658), "2025-01");
  assert.equal(monthValue("2025-02-30"), null);
  assert.equal(monthValue("2025-13"), null);
  assert.equal(numberValue("1,500"), 1500);
  assert.equal(numberValue("1,50"), null);
  assert.equal(numberValue(null), null);
  assert.equal(numberValue(-3, true), null);
  assert.equal(numberValue(0, true), 0);
  const quality = inspectData([{ ...demoDataset.data[0], Month: "bad date", Visits: "", Paid: -1 }, demoDataset.data[1]], mapping);
  assert.equal(quality.affectedRows, 1);
  assert.equal(quality.invalidFields.period, 1);
  assert.equal(quality.invalidFields.visits, 1);
  assert.equal(quality.invalidFields.paid, 1);
});

test("the synthetic workbook is grouped and maps all eight case-study fields", () => {
  assert.equal(getColumns(demoDataset).length, 8);
  assert.ok(Object.values(mapping).every(Boolean));
  assert.equal(demoDataset.data.length, 18);
  const months = groupMetrics(demoDataset.data, mapping.period, monthValue, mapping);
  const segments = groupMetrics(demoDataset.data, mapping.segment, segmentValue, mapping);
  assert.equal(months.length, 6);
  assert.equal(segments.length, 3);
  assert.equal(months.at(-1).metrics.revenue.value, 78000);
  assert.equal(inspectData(demoDataset.data, mapping).affectedRows, 0);
});
