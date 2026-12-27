export const fields = [
  { id: "period", label: "Date / month", aliases: ["month", "date", "period", "transaction date", "order date"] },
  { id: "segment", label: "Segment / channel", aliases: ["channel", "segment", "region", "category", "market", "source"] },
  { id: "visits", label: "Visits", aliases: ["visits", "sessions", "traffic", "visitors"] },
  { id: "signups", label: "Sign-ups", aliases: ["signups", "sign ups", "registrations", "leads"] },
  { id: "activated", label: "Activated", aliases: ["activated", "activated users", "activations"] },
  { id: "paid", label: "Paid conversions", aliases: ["paid", "paying customers", "paid conversions", "conversions"] },
  { id: "revenue", label: "Revenue", aliases: ["revenue", "sales", "net revenue", "total revenue"] },
  { id: "cost", label: "Costs", aliases: ["cost", "costs", "expenses", "total cost"] },
];

export const kpis = [
  { id: "revenue", label: "Revenue", format: "number", definition: "Sum of mapped revenue values." },
  { id: "margin", label: "Margin", format: "percent", definition: "(Revenue − mapped costs) ÷ revenue, on matched rows." },
  { id: "signupRate", label: "Sign-up rate", format: "percent", definition: "Total sign-ups ÷ total visits, on matched rows." },
  { id: "paidRate", label: "Paid conversion", format: "percent", definition: "Total paid conversions ÷ total visits, on matched rows." },
];

export const stages = fields.filter(({ id }) => ["visits", "signups", "activated", "paid"].includes(id));
const normalize = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

export function getColumns(dataset) {
  const names = new Set(dataset?.headers || []);
  for (const row of dataset?.data || []) Object.keys(row).forEach((name) => names.add(name));
  return [...names];
}

export function defaultMapping(columns) {
  return Object.fromEntries(fields.map(({ id, aliases }) => [
    id, columns.find((column) => aliases.some((alias) => normalize(alias) === normalize(column))) || "",
  ]));
}

export function numberValue(value, count = false) {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+|\d{1,3}(?:,\d{3})+(?:\.\d+)?)$/.test(trimmed)) return null;
    value = Number(trimmed.replaceAll(",", ""));
  }
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  if (count && (!Number.isSafeInteger(value) || value < 0)) return null;
  return value;
}

export function monthValue(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    const serial = Math.floor(value);
    if (serial < 1 || serial === 60 || serial > 73050) return null;
    return new Date(Date.UTC(1899, 11, 31) + (serial - (serial > 60 ? 1 : 0)) * 86400000).toISOString().slice(0, 7);
  }
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString().slice(0, 7) : null;
  const match = /^(\d{4})-(\d{2})(?:-(\d{2})(?:T.*)?)?$/.exec(String(value ?? "").trim());
  if (!match) return null;
  const [, year, month, day] = match;
  const date = new Date(`${year}-${month}-${day || "01"}T00:00:00.000Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== `${year}-${month}-${day || "01"}`) return null;
  return `${year}-${month}`;
}

export const segmentValue = (value) => String(value ?? "").trim() || "(Unspecified)";

function metric(value, valid, total) {
  return { value: Number.isFinite(value) ? value : null, valid, total };
}

function mappedNumber(row, mapping, key) {
  return mapping[key] ? numberValue(row[mapping[key]], stages.some((stage) => stage.id === key)) : null;
}

function sum(rows, mapping, key) {
  let value = 0;
  let valid = 0;
  for (const row of rows) {
    const number = mappedNumber(row, mapping, key);
    if (number === null) continue;
    value += number;
    valid++;
  }
  return metric(valid ? value : null, valid, rows.length);
}

function ratio(rows, mapping, numerator, denominator, isMargin = false) {
  let upper = 0;
  let lower = 0;
  let valid = 0;
  let inconsistent = false;
  for (const row of rows) {
    const n = mappedNumber(row, mapping, numerator);
    const d = mappedNumber(row, mapping, denominator);
    if (n === null || d === null) continue;
    if (!isMargin && (n > d)) { inconsistent = true; continue; }
    upper += isMargin ? d - n : n;
    lower += d;
    valid++;
  }
  return metric(!inconsistent && lower > 0 ? 100 * upper / lower : null, valid, rows.length);
}

export function calculateMetrics(rows, mapping) {
  return {
    revenue: sum(rows, mapping, "revenue"),
    margin: ratio(rows, mapping, "cost", "revenue", true),
    signupRate: ratio(rows, mapping, "signups", "visits"),
    paidRate: ratio(rows, mapping, "paid", "visits"),
  };
}

export function calculateFunnel(rows, mapping) {
  if (stages.some(({ id }) => !mapping[id])) return { valid: 0, total: rows.length, status: "unmapped", steps: [] };
  const sums = [0, 0, 0, 0];
  let valid = 0;
  let inconsistent = 0;
  for (const row of rows) {
    const values = stages.map(({ id }) => mappedNumber(row, mapping, id));
    if (values.some((value) => value === null)) continue;
    if (values.some((value, index) => index > 0 && value > values[index - 1])) {
      inconsistent++;
      continue;
    }
    values.forEach((value, index) => { sums[index] += value; });
    valid++;
  }
  if (inconsistent) return { valid, total: rows.length, status: "inconsistent", steps: [] };
  if (!valid || !sums[0]) return { valid, total: rows.length, status: "empty", steps: [] };
  const steps = stages.map(({ id, label }, index) => ({
    id, label, value: sums[index], share: 100 * sums[index] / sums[0],
    rate: index && sums[index - 1] ? 100 * sums[index] / sums[index - 1] : null,
    loss: index ? sums[index - 1] - sums[index] : null,
  }));
  return { valid, total: rows.length, status: "ready", steps };
}

export function groupMetrics(rows, column, parse, mapping) {
  if (!column) return [];
  const groups = new Map();
  for (const row of rows) {
    const key = parse(row[column]);
    if (key === null) continue;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups].map(([name, group]) => ({ name, count: group.length, metrics: calculateMetrics(group, mapping) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function inspectData(rows, mapping) {
  const mapped = fields.filter(({ id }) => mapping[id]);
  let affectedRows = 0;
  const invalidFields = Object.fromEntries(mapped.map(({ id }) => [id, 0]));
  for (const row of rows) {
    let affected = false;
    for (const { id } of mapped) {
      const value = row[mapping[id]];
      const invalid = id === "period" ? monthValue(value) === null
        : id === "segment" ? !String(value ?? "").trim()
          : mappedNumber(row, mapping, id) === null;
      if (invalid) { invalidFields[id]++; affected = true; }
    }
    if (affected) affectedRows++;
  }
  return { affectedRows, invalidFields, mapped: mapped.length };
}

export function formatMetric(value, format = "number") {
  if (value === null || !Number.isFinite(value)) return "—";
  const display = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value);
  return `${display}${format === "percent" ? "%" : ""}`;
}

export function formatChange(value, format) {
  if (value === null || !Number.isFinite(value)) return "—";
  const display = formatMetric(Math.abs(value));
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${display}${format === "percent" ? " pp" : ""}`;
}
