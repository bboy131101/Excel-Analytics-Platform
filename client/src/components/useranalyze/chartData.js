export const chartTypes = ["bar", "line", "area", "pie", "doughnut", "polar", "radar", "scatter", "bubble", "funnel", "waterfall", "histogram"];
export const aggregationModes = ["none", "sum", "average", "count", "min", "max"];

export function getFileColumns(fileData) {
  const columns = new Set(fileData?.headers || []);
  for (const row of fileData?.data || []) Object.keys(row).forEach((column) => columns.add(column));
  return [...columns];
}

export function numericValue(value) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?)(?:[eE][+-]?\d+)?$/.test(trimmed)) return null;
    value = Number(trimmed.replaceAll(",", ""));
  }
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function getNumericColumns(fileData) {
  const rows = fileData?.data || [];
  return getFileColumns(fileData).filter((column) => rows.some((row) => numericValue(row[column]) !== null));
}

export function getNumericValues(rows, column) {
  return rows.map((row) => numericValue(row[column])).filter((value) => value !== null);
}

export function columnStatistics(rows, column) {
  const values = getNumericValues(rows, column);
  const count = values.length;
  if (!count) return { count, missing: rows.length, sum: null, average: null, median: null, min: null, max: null, range: null, stdDev: null };

  let sum = 0;
  let average = 0;
  let squares = 0;
  values.forEach((value, index) => {
    sum += value;
    const difference = value - average;
    average += difference / (index + 1);
    squares += difference * (value - average);
  });
  values.sort((a, b) => a - b);
  const middle = Math.floor(count / 2);
  const median = count % 2 ? values[middle] : values[middle - 1] / 2 + values[middle] / 2;
  const min = values[0];
  const max = values.at(-1);

  return { count, missing: rows.length - count, sum, average, median, min, max, range: max - min, stdDev: Math.sqrt(Math.max(0, squares / count)) };
}

export function categoricalSeries(rows, xAxis, yAxis, aggregation = "none", blankLabel = "(Blank)") {
  const labelOf = (row) => row[xAxis] == null || row[xAxis] === "" ? blankLabel : String(row[xAxis]);
  if (aggregation === "none") {
    return { labels: rows.map(labelOf), values: rows.map((row) => numericValue(row[yAxis])) };
  }

  const groups = new Map();
  for (const row of rows) {
    const label = labelOf(row);
    if (!groups.has(label)) groups.set(label, { count: 0, sum: 0, min: Infinity, max: -Infinity });
    const value = numericValue(row[yAxis]);
    if (value === null) continue;
    const group = groups.get(label);
    group.count++;
    group.sum += value;
    group.min = Math.min(group.min, value);
    group.max = Math.max(group.max, value);
  }

  const values = [...groups.values()].map((group) => {
    if (aggregation === "count") return group.count;
    if (!group.count) return null;
    if (aggregation === "average") return group.sum / group.count;
    return group[aggregation];
  });
  return { labels: [...groups.keys()], values };
}

export function numericPairs(rows, xAxis, yAxis) {
  return rows.map((row) => ({ x: numericValue(row[xAxis]), y: numericValue(row[yAxis]) }))
    .filter(({ x, y }) => x !== null && y !== null);
}

export function makeHistogram(values, requestedBins = 10) {
  if (!values.length) return [];
  const count = Number.isInteger(Number(requestedBins)) && Number(requestedBins) > 0 ? Math.min(Number(requestedBins), 50) : 10;
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  if (min === max) return [{ start: min, end: max, count: values.length }];

  const scale = Number.isFinite(max - min) ? 1 : Math.max(Math.abs(min), Math.abs(max));
  const lower = min / scale;
  const upper = max / scale;
  const width = (upper - lower) / count;
  if (!width) return [{ start: min, end: max, count: values.length }];

  const bins = Array.from({ length: count }, (_, index) => ({
    start: index === 0 ? min : (lower + width * index) * scale,
    end: index === count - 1 ? max : (lower + width * (index + 1)) * scale,
    count: 0,
  }));
  for (const value of values) {
    const index = Math.max(0, Math.min(count - 1, Math.floor((value / scale - lower) / width)));
    bins[index].count++;
  }
  return bins;
}

export function canChooseChart(type, xAxis, yAxis) {
  return type === "histogram" ? Boolean(yAxis || xAxis) : type !== "none" && Boolean(xAxis && yAxis);
}

function displayIndices(length, limit) {
  const count = Math.min(length, limit);
  if (count <= 1) return count ? [0] : [];
  return Array.from({ length: count }, (_, index) => Math.round(index * (length - 1) / (count - 1)));
}

export function sampleEvenly(items, limit) {
  return displayIndices(items.length, limit).map((index) => items[index]);
}

export function prepareChartData(fileData, xAxis, yAxis, chartType, aggregation = "none", histogramBins = 10, blankLabel = "(Blank)") {
  const type = chartType === "polarArea" ? "polar" : chartType;
  if (!canChooseChart(type, xAxis, yAxis)) return null;
  const rows = fileData?.data || [];

  if (type === "histogram") {
    const values = getNumericValues(rows, yAxis || xAxis);
    if (!values.length) return { error: "noHistogramData" };
    return { bins: makeHistogram(values, histogramBins), total: values.length };
  }

  if (type === "scatter" || type === "bubble") {
    const points = numericPairs(rows, xAxis, yAxis);
    if (!points.length) return { error: "numericAxesRequired" };
    const sample = sampleEvenly(points, 1500);
    return { points: sample, total: points.length, displayed: sample.length };
  }

  const { labels, values } = categoricalSeries(rows, xAxis, yAxis, aggregation, blankLabel);
  const validValues = values.filter(Number.isFinite);
  if (!validValues.length) return { error: "noNumericValues" };
  const proportional = ["pie", "doughnut", "polar"].includes(type);
  if ((proportional || type === "funnel") && (validValues.some((value) => value < 0) || !validValues.some((value) => value > 0))) {
    return { error: "positiveValuesRequired" };
  }
  if (proportional && labels.length > 40) return { error: "tooManySlices" };

  const limit = type === "radar" || type === "funnel" ? 40 : 300;
  const indices = displayIndices(labels.length, limit);
  const plot = {
    labels: indices.map((index) => labels[index]),
    values: indices.map((index) => values[index]),
    total: labels.length,
    displayed: indices.length,
    grouped: aggregation !== "none",
  };
  if (type === "waterfall") {
    let runningTotal = 0;
    const intervals = values.map((value) => {
      if (!Number.isFinite(value)) return null;
      const start = runningTotal;
      runningTotal += value;
      return [start, runningTotal];
    });
    plot.intervals = indices.map((index) => intervals[index]);
  }
  return plot;
}
