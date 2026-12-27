import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { ArrowDownToLine, ArrowLeft, ChartNoAxesCombined, CircleHelp, FileSpreadsheet, Flag, Layers3 } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { saveAs } from "file-saver";
import * as XLSX from "xlsx";
import { useFilesContext } from "../../context/FileContext";
import { useLocalFile } from "../../context/LocalFileContext";
import { demoDataset } from "./demoData";
import {
  calculateFunnel, calculateMetrics, defaultMapping, fields, formatChange, formatMetric,
  getColumns, groupMetrics, inspectData, kpis, monthValue, segmentValue,
} from "./metrics";
import "./businessAnalysis.css";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;
const actions = {
  signups: "Review acquisition intent and landing-page friction. Test a clearer sign-up proposition.",
  activated: "Review first-use barriers. Test a shorter onboarding or guided activation flow.",
  paid: "Review upgrade intent, pricing and plan selection. Test an improved upgrade experience.",
};

function downloadSample() {
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(demoDataset.data), "Growth data");
  XLSX.writeFile(workbook, demoDataset.fileName);
}

function MetricCard({ definition, result, selected, onSelect }) {
  return (
    <button type="button" className={`ba-metric${selected ? " ba-metric-active" : ""}`} onClick={onSelect} aria-pressed={selected}>
      <span className="ba-metric-label">{definition.label}</span>
      <span className="ba-metric-value">{formatMetric(result.value, definition.format)}</span>
      <span className="ba-metric-detail">{definition.definition}</span>
      <span className="ba-coverage">{result.valid} of {result.total} valid rows</span>
    </button>
  );
}

function Funnel({ funnel }) {
  const messages = {
    unmapped: "Map all four funnel columns to calculate stage conversion.",
    inconsistent: "Some complete rows have a later stage greater than an earlier stage. Review cohort and stage definitions before interpreting this funnel.",
    empty: "There are no complete funnel rows with positive visits in this selection.",
  };
  return (
    <section className="ba-panel">
      <div className="ba-panel-heading"><div><h2>Conversion funnel</h2><p>Stage progression on matched rows</p></div><Layers3 size={20} /></div>
      {funnel.status === "ready" ? (
        <>
          <div className="ba-funnel">
            {funnel.steps.map((step) => (
              <div key={step.id} className="ba-funnel-step">
                <div className="ba-funnel-label"><span>{step.label}</span><strong>{formatMetric(step.value)}</strong></div>
                <div className="ba-funnel-track"><div className="ba-funnel-bar" style={{ width: `${step.share}%` }} /></div>
                <div className="ba-funnel-meta">{step.rate === null ? `${formatMetric(step.share, "percent")} of visits` : `${formatMetric(step.rate, "percent")} from previous stage · ${formatMetric(step.loss)} drop-off`}</div>
              </div>
            ))}
          </div>
          <p className="ba-footnote">{funnel.valid} of {funnel.total} rows contain valid, complete stages. Counts must follow the same cohort.</p>
        </>
      ) : <p className="ba-empty">{messages[funnel.status]}</p>}
    </section>
  );
}

function Trend({ groups, definition }) {
  const points = groups.map((group) => ({ period: group.name, value: group.metrics[definition.id].value }));
  const latest = points.at(-1);
  const previous = points.at(-2);
  const change = latest?.value != null && previous?.value != null ? latest.value - previous.value : null;
  return (
    <section className="ba-panel">
      <div className="ba-panel-heading"><div><h2>{definition.label} trend</h2><p>Monthly performance of the selected KPI</p></div><ChartNoAxesCombined size={21} /></div>
      {points.some((point) => point.value !== null) ? (
        <>
          <div className="ba-trend-summary"><strong>{formatMetric(latest.value, definition.format)}</strong><span>{latest.period}{change !== null && ` · ${formatChange(change, definition.format)} vs ${previous.period}`}</span></div>
          <div className="ba-chart" aria-label={`${definition.label} by month`}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={points} margin={{ top: 12, right: 14, bottom: 6, left: 4 }}>
                <CartesianGrid stroke="#E5EEF0" vertical={false} />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} stroke="#7A8F96" />
                <YAxis width={60} tick={{ fontSize: 11 }} stroke="#7A8F96" tickFormatter={(value) => formatMetric(value, definition.format)} />
                <Tooltip formatter={(value) => [formatMetric(value, definition.format), definition.label]} />
                <Line type="linear" dataKey="value" stroke="#008C9C" strokeWidth={3} dot={{ r: 4, fill: "#008C9C" }} connectNulls={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="ba-footnote">Totals and ratios are recalculated within each observed month. Missing periods are excluded.</p>
        </>
      ) : <p className="ba-empty">Map a valid date column and a KPI to view its trend. Dates can be Excel dates or ISO dates (YYYY-MM-DD / YYYY-MM).</p>}
    </section>
  );
}

function SegmentTable({ groups, definition }) {
  const sorted = [...groups].sort((a, b) => (b.metrics[definition.id].value ?? -Infinity) - (a.metrics[definition.id].value ?? -Infinity));
  return (
    <section className="ba-panel">
      <div className="ba-panel-heading"><div><h2>Segment performance</h2><p>Compare business drivers across channels or groups</p></div></div>
      {!sorted.length ? <p className="ba-empty">Map a segment column to compare groups.</p> : (
        <div className="ba-table-scroll">
          <table className="ba-table">
            <thead><tr><th scope="col">Segment</th><th scope="col">Revenue</th><th scope="col">Margin</th><th scope="col">Sign-up rate</th><th scope="col">Paid conversion</th></tr></thead>
            <tbody>{sorted.map((group) => (
              <tr key={group.name}><th scope="row">{group.name || "(Unspecified)"}<span>{group.count} rows</span></th>
                {kpis.map((kpi) => <td key={kpi.id} title={`${group.metrics[kpi.id].valid} of ${group.count} valid rows`}>{formatMetric(group.metrics[kpi.id].value, kpi.format)}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function DecisionBrief({ result, definition, target, funnel, segmentGroups, quality, rowCount, scope, dataset, isDemo, mapping }) {
  const gap = result.value !== null && target !== null ? result.value - target : null;
  const comparable = segmentGroups.filter((group) => group.metrics[definition.id].value !== null)
    .sort((a, b) => b.metrics[definition.id].value - a.metrics[definition.id].value);
  const losses = funnel.steps.filter((step) => step.loss !== null);
  const largestLoss = losses.reduce((largest, step) => !largest || step.loss > largest.loss ? step : largest, null);
  const finding = result.value === null ? `There is insufficient valid data to calculate ${definition.label.toLowerCase()}. Confirm the column mapping and source data.`
    : gap === null ? `${definition.label} is ${formatMetric(result.value, definition.format)}. Set a target to quantify the performance gap.`
    : `${definition.label} is ${formatMetric(result.value, definition.format)} against a ${formatMetric(target, definition.format)} target (${formatChange(gap, definition.format)} gap). ${gap >= 0 ? "Target met." : "Target missed."}`;
  const segmentFinding = comparable.length > 1 ? `${comparable[0].name} leads at ${formatMetric(comparable[0].metrics[definition.id].value, definition.format)}, while ${comparable.at(-1).name} records ${formatMetric(comparable.at(-1).metrics[definition.id].value, definition.format)}. Compare segment mix before attributing the gap.` : "Map a segment field and choose All segments to make a relative performance comparison.";
  const opportunity = largestLoss && largestLoss.loss > 0
    ? `Largest absolute funnel drop-off is before ${largestLoss.label.toLowerCase()} (${formatMetric(largestLoss.loss)}). ${actions[largestLoss.id]}`
    : "Validate the funnel and compare the largest segment gaps to define the next investigation.";
  const qualityFinding = !quality.mapped ? "Map fields to validate data quality." : quality.affectedRows
    ? `Review ${quality.affectedRows} of ${rowCount} rows flagged by mapped-field checks.`
    : `No missing or invalid mapped values were detected in ${rowCount} rows.`;
  const validation = `${qualityFinding} Confirm row grain and metric definitions, then track the selected KPI after any change.`;

  function exportBrief() {
    const content = [
      "Sheet Sense | Product and business decision brief", `Source: ${dataset.fileName}${isDemo ? " (synthetic case study)" : ""}`,
      `Scope: ${scope}`, `Rows in scope: ${rowCount}`, "", "Performance", finding, "", "Segment comparison", segmentFinding,
      "", "Opportunity and hypothesis", opportunity, "", "Validation", validation, "", "Metric definitions and column mapping",
      ...kpis.map((kpi) => `${kpi.label}: ${kpi.definition}`), ...fields.map(({ id, label }) => `${label}: ${mapping[id] || "Not mapped"}`),
      "", "Assumptions: rows are additive and non-overlapping. Ratios use matched mapped values; funnel stages follow a common cohort. Revenue and cost must share units. Findings are descriptive.",
    ].join("\n");
    saveAs(new Blob([content], { type: "text/plain;charset=utf-8" }), "sheetsense-decision-brief.txt");
  }

  return (
    <section className="ba-panel ba-brief">
      <div className="ba-panel-heading"><div><h2>Decision brief</h2><p>Translate evidence into a testable business action</p></div><Flag size={21} /></div>
      <dl className="ba-brief-list">
        <div><dt>Performance</dt><dd>{finding}</dd></div>
        <div><dt>Segment comparison</dt><dd>{segmentFinding}</dd></div>
        <div><dt>Opportunity and hypothesis</dt><dd>{opportunity}</dd></div>
        <div><dt>Validation</dt><dd>{validation}</dd></div>
      </dl>
      <button type="button" className="ba-button ba-primary" onClick={exportBrief}><ArrowDownToLine size={16} /> Export decision brief</button>
    </section>
  );
}

function Workspace({ dataset, isDemo }) {
  const columns = useMemo(() => getColumns(dataset), [dataset]);
  const rows = useMemo(() => dataset.data || [], [dataset]);
  const [mapping, setMapping] = useState(() => defaultMapping(columns));
  const [segment, setSegment] = useState("");
  const [period, setPeriod] = useState("");
  const [selectedKpi, setSelectedKpi] = useState("signupRate");
  const [targetInput, setTargetInput] = useState(isDemo ? "16" : "");
  const definition = kpis.find(({ id }) => id === selectedKpi);
  const parsedTarget = targetInput.trim() === "" ? null : Number(targetInput);
  const isConversionRate = selectedKpi === "signupRate" || selectedKpi === "paidRate";
  const target = Number.isFinite(parsedTarget) && (!isConversionRate || (parsedTarget >= 0 && parsedTarget <= 100)) ? parsedTarget : null;
  const months = useMemo(() => [...new Set(rows.map((row) => monthValue(row[mapping.period])).filter(Boolean))].sort(), [rows, mapping.period]);
  const segments = useMemo(() => mapping.segment ? [...new Set(rows.map((row) => segmentValue(row[mapping.segment])))].sort() : [], [rows, mapping.segment]);
  const filteredRows = useMemo(() => rows.filter((row) => (!period || monthValue(row[mapping.period]) === period) && (!segment || segmentValue(row[mapping.segment]) === segment)), [rows, mapping, period, segment]);
  const metrics = useMemo(() => calculateMetrics(filteredRows, mapping), [filteredRows, mapping]);
  const funnel = useMemo(() => calculateFunnel(filteredRows, mapping), [filteredRows, mapping]);
  const quality = useMemo(() => inspectData(filteredRows, mapping), [filteredRows, mapping]);
  const monthGroups = useMemo(() => groupMetrics(filteredRows, mapping.period, monthValue, mapping), [filteredRows, mapping]);
  const segmentGroups = useMemo(() => groupMetrics(filteredRows, mapping.segment, segmentValue, mapping), [filteredRows, mapping]);
  const result = metrics[selectedKpi];
  const targetGap = result.value !== null && target !== null ? result.value - target : null;
  const scope = `${period || "All observed periods"} · ${segment || "All segments"}`;

  function changeMapping(id, value) {
    setMapping((previous) => ({ ...previous, [id]: value }));
    if (id === "period") setPeriod("");
    if (id === "segment") setSegment("");
  }

  function selectKpi(id) {
    if (id === selectedKpi) return;
    setSelectedKpi(id);
    setTargetInput("");
  }

  return (
    <>
      <section className="ba-panel ba-controls">
        <div className="ba-panel-heading"><div><h2>Analysis scope</h2><p>{filteredRows.length} of {rows.length} rows · {isDemo ? "Synthetic monthly channel data" : dataset.fileName}</p></div></div>
        <div className="ba-control-grid">
          <label>Period<select value={period} onChange={(event) => setPeriod(event.target.value)} disabled={!months.length}><option value="">All periods</option>{months.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label>Segment<select value={segment} onChange={(event) => setSegment(event.target.value)} disabled={!segments.length}><option value="">All segments</option>{segments.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label>KPI to investigate<select value={selectedKpi} onChange={(event) => selectKpi(event.target.value)}>{kpis.map((kpi) => <option key={kpi.id} value={kpi.id}>{kpi.label}</option>)}</select></label>
          <label>Target {definition.format === "percent" ? "(%)" : "(same units)"}<input type="number" step="any" value={targetInput} onChange={(event) => setTargetInput(event.target.value)} placeholder="Enter target" /></label>
        </div>
        {targetInput !== "" && target === null && <p role="alert" className="ba-validation">Enter a valid target for the selected KPI.</p>}
        <details className="ba-mapping">
          <summary>Map spreadsheet columns <span>{quality.mapped} of {fields.length} mapped</span></summary>
          <p>Confirm the mapping to match your workbook and metric definitions. Leave unavailable fields unmapped.</p>
          <div className="ba-control-grid">{fields.map(({ id, label }) => (
            <label key={id}>{label}<select value={mapping[id]} onChange={(event) => changeMapping(id, event.target.value)}><option value="">Unmapped</option>{columns.map((column) => <option key={column} value={column} disabled={Object.entries(mapping).some(([key, value]) => key !== id && value === column)}>{column}</option>)}</select></label>
          ))}</div>
        </details>
      </section>

      <div className="ba-metric-grid">{kpis.map((kpi) => <MetricCard key={kpi.id} definition={kpi} result={metrics[kpi.id]} selected={selectedKpi === kpi.id} onSelect={() => selectKpi(kpi.id)} />)}</div>

      <section className="ba-target" aria-label="Target tracking">
        <div className="ba-target-main"><Flag size={24} /><div><span>{definition.label} · target tracking</span><strong>{formatMetric(result.value, definition.format)} <small> / {formatMetric(target, definition.format)}</small></strong></div></div>
        <div className="ba-target-status"><span className={`ba-status ${targetGap === null ? "ba-neutral" : targetGap >= 0 ? "ba-good" : "ba-warning"}`}>{targetGap === null ? "Target or data needed" : targetGap >= 0 ? "On target" : "Below target"}</span>{targetGap !== null && <span>{formatChange(targetGap, definition.format)} from target</span>}</div>
      </section>

      <div className="ba-two-columns"><Trend groups={monthGroups} definition={definition} /><Funnel funnel={funnel} /></div>
      <SegmentTable groups={segmentGroups} definition={definition} />
      <div className="ba-two-columns ba-review">
        <DecisionBrief result={result} definition={definition} target={target} funnel={funnel} segmentGroups={segmentGroups} quality={quality} rowCount={filteredRows.length} scope={scope} dataset={dataset} isDemo={isDemo} mapping={mapping} />
        <section className="ba-panel">
          <div className="ba-panel-heading"><div><h2>Data quality &amp; assumptions</h2><p>Check the evidence before drawing conclusions</p></div><CircleHelp size={22} /></div>
          <div className="ba-quality"><strong>{quality.mapped ? formatMetric(quality.affectedRows) : "—"}</strong><span>{quality.mapped ? `of ${filteredRows.length} rows contain missing or invalid mapped values` : "Map fields to check data quality."}</span></div>
          {Object.entries(quality.invalidFields).some(([, count]) => count > 0) && <ul className="ba-issues">{fields.filter(({ id }) => quality.invalidFields[id] > 0).map(({ id, label }) => <li key={id}>{label}<strong>{quality.invalidFields[id]} rows</strong></li>)}</ul>}
          <ul className="ba-assumptions">
            <li>Each row must represent an additive, non-overlapping reporting unit. Confirm that stage counts follow the same cohort.</li>
            <li>Conversion rates use matched rows and divide summed counts. Invalid stage counts or a zero denominator prevent rate calculation.</li>
            <li>Revenue and costs must use a consistent currency and cost scope. Margin is based on the mapped cost column.</li>
            <li>Only valid months appear in monthly results. Verify period completeness and compare like-for-like windows.</li>
            <li>Differences describe the dataset. Test proposed changes before attributing an effect.</li>
          </ul>
        </section>
      </div>
    </>
  );
}

export default function BusinessAnalysis({ demoOnly = false }) {
  const { files, fetchFiles } = useFilesContext();
  const { localFile } = useLocalFile();
  const { token } = useSelector((state) => state.auth);
  const [source, setSource] = useState(() => !demoOnly && localFile ? "local" : "demo");
  const [remote, setRemote] = useState(null);
  useEffect(() => {
    if (!demoOnly && token) fetchFiles();
  }, [demoOnly, token, fetchFiles]);
  useEffect(() => {
    if (demoOnly || source === "demo" || source === "local" || !token) return;
    const controller = new AbortController();
    axios.get(`${BASE_URL}/api/files/${source}`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(({ data }) => setRemote({ source, data }))
      .catch((error) => {
        if (!axios.isCancel(error)) setRemote({ source, error: true });
      });
    return () => controller.abort();
  }, [source, token, demoOnly]);

  const dataset = source === "demo" ? demoDataset : source === "local" ? localFile : remote?.source === source ? remote.data : null;
  const isDemo = source === "demo";

  return (
    <div className={`business-analysis${demoOnly ? " ba-public" : ""}`}>
      {demoOnly && <header className="ba-topbar"><Link to="/" className="ba-brand"><img src="/logo.png" alt="" /><span>SheetSense</span></Link><nav><Link to="/"><ArrowLeft size={16} /> Home</Link><Link to={token ? "/dashboard/business-analysis" : "/login"} className="ba-button ba-primary">{token ? "Dashboard" : "Sign in"}</Link></nav></header>}
      <main className="ba-main">
        <header className="ba-heading">
          <div><div className="ba-eyebrow">PRODUCT &amp; BUSINESS ANALYTICS</div><h1>Business performance</h1><p>Define success metrics, identify growth opportunities and turn spreadsheet evidence into an actionable decision brief.</p></div>
          <div className="ba-heading-actions">
            <button type="button" className="ba-button ba-secondary" onClick={downloadSample}><ArrowDownToLine size={16} /> Sample workbook</button>
            {demoOnly && <Link to={token ? "/dashboard/business-analysis" : "/register"} className="ba-button ba-primary">Analyze my data</Link>}
          </div>
        </header>
        <div className="ba-source">
          <FileSpreadsheet size={22} /><div className="ba-source-copy"><strong>{isDemo ? "Product growth case study" : "Your spreadsheet"}</strong><span>{isDemo ? "Illustrative data from a fictional subscription product, January–June 2025." : "Map your workbook to the business metrics that matter to your team."}</span></div>
          {!demoOnly && <label>Data source<select value={source} onChange={(event) => { setSource(event.target.value); setRemote(null); }}><option value="demo">Case study (sample)</option>{localFile && <option value="local">Local · {localFile.fileName}</option>}{files.map((file) => <option key={file._id} value={file._id}>{file.fileName}</option>)}</select></label>}
          {!demoOnly && <Link to="/dashboard/upload" className="ba-button ba-secondary">Upload Excel</Link>}
        </div>
        {dataset ? <Workspace key={source} dataset={dataset} isDemo={isDemo} /> : <section className="ba-panel"><p role="status" className="ba-empty">{source === "local" ? "No local workbook is available. Upload Excel or select another source." : remote?.error ? "The workbook could not be loaded. Select another source and try again." : "Loading workbook…"}</p></section>}
      </main>
    </div>
  );
}
