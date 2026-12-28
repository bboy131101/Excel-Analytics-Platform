import test from "node:test";
import assert from "node:assert/strict";
import { categoricalSeries, columnStatistics, getFileColumns, getNumericColumns, getNumericValues, makeHistogram, numericPairs, numericValue } from "./chartData.js";

test("numeric values distinguish zeros, valid numeric text and missing or invalid cells", () => {
  assert.equal(numericValue(0), 0);
  assert.equal(numericValue("1,250.50"), 1250.5);
  assert.equal(numericValue("-2.5e2"), -250);
  for (const value of [null, undefined, "", "  ", true, "N/A", "12,50", Infinity]) assert.equal(numericValue(value), null);
});

test("column statistics use only valid cells and calculate population standard deviation", () => {
  const rows = [10, 20, "30", 40, "", null, "N/A"].map((Amount) => ({ Amount }));
  const stats = columnStatistics(rows, "Amount");
  assert.deepEqual({ ...stats, stdDev: undefined }, { count: 4, missing: 3, sum: 100, average: 25, median: 25, min: 10, max: 40, range: 30, stdDev: undefined });
  assert.equal(stats.stdDev, Math.sqrt(125));
  assert.equal(columnStatistics([{ Amount: "" }], "Amount").average, null);
  assert.equal(columnStatistics([{ Amount: 0 }], "Amount").stdDev, 0);
});

test("category aggregation sums and averages the numeric values for each X-axis group", () => {
  const rows = [{ Category: "A", Amount: 10 }, { Category: "A", Amount: "20" }, { Category: "B", Amount: 6 }, { Category: "B", Amount: "" }, { Category: "C" }];
  const labels = ["A", "B", "C"];
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "sum"), { labels, values: [30, 6, null] });
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "average"), { labels, values: [15, 6, null] });
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "count"), { labels, values: [2, 1, 0] });
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "min"), { labels, values: [10, 6, null] });
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "max"), { labels, values: [20, 6, null] });
  assert.deepEqual(categoricalSeries(rows, "Category", "Amount", "none").values, [10, 20, 6, null, null]);
});

test("histograms include every valid point exactly once, including boundary and maximum values", () => {
  assert.deepEqual(makeHistogram([0, 1, 2, 3, 4], 2), [{ start: 0, end: 2, count: 2 }, { start: 2, end: 4, count: 3 }]);
  assert.deepEqual(makeHistogram([7, 7, 7], 10), [{ start: 7, end: 7, count: 3 }]);
  assert.deepEqual(makeHistogram([], 10), []);
  const values = getNumericValues([{ Amount: -3 }, { Amount: 0 }, { Amount: "2" }, { Amount: "bad" }], "Amount");
  assert.equal(makeHistogram(values, 5).reduce((sum, bin) => sum + bin.count, 0), 3);
});

test("axes cover columns appearing later in the file and scatter points require two numeric cells", () => {
  const file = { headers: ["Name", "X"], data: [{ Name: "A", X: 2 }, { Name: "B", X: "4", Y: 5 }, { Name: "C", X: "", Y: 7 }] };
  assert.deepEqual(getFileColumns(file), ["Name", "X", "Y"]);
  assert.deepEqual(getNumericColumns(file), ["X", "Y"]);
  assert.deepEqual(numericPairs(file.data, "X", "Y"), [{ x: 4, y: 5 }]);
});
