import { Bar, Line, Pie, Doughnut, Radar, PolarArea, Scatter, Bubble } from "react-chartjs-2";
import { useTranslation } from "react-i18next";
import { canChooseChart, categoricalSeries, getNumericValues, makeHistogram, numericPairs } from "./chartData";
import "./chartjs-setup";

const colors = ["#42A5F5", "#00ACC1", "#7986CB", "#FFA726", "#66BB6A", "#AB47BC", "#EF5350", "#90A4AE"];

function ChartRenderer({ fileData, xAxis, yAxis, chartType, aggregation = "none", histogramBins = 10, isSmall = false }) {
  const { t, i18n } = useTranslation();
  const type = chartType === "polarArea" ? "polar" : chartType;
  if (!fileData || !canChooseChart(type, xAxis, yAxis)) return null;
  const rows = fileData.data || [];

  const chartWrapper = (chartComponent) => (
    <div className={`${isSmall ? "h-[230px] sm:h-[260px]" : "h-[300px] sm:h-[350px] lg:h-[420px]"} relative w-full min-w-0`}>
      {chartComponent}
    </div>
  );
  const empty = (message) => <p className="rounded bg-gray-50 p-4 text-sm text-gray-600" role="status">{message}</p>;
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: "top" } },
  };

  if (type === "histogram") {
    const column = yAxis || xAxis;
    const values = getNumericValues(rows, column);
    if (!values.length) return empty(t("analysisTools.noHistogramData", { column }));
    const bins = makeHistogram(values, histogramBins);
    const format = new Intl.NumberFormat(i18n.language, { maximumSignificantDigits: 8 });
    const labels = bins.map(({ start, end }, index) => start === end ? format.format(start) : `[${format.format(start)}, ${format.format(end)}${index === bins.length - 1 ? "]" : ")"}`);
    return chartWrapper(<Bar data={{ labels, datasets: [{
      label: t("analysisTools.frequency"), data: bins.map((bin) => bin.count), backgroundColor: "#26A69A",
      borderColor: "#00796B", borderWidth: 1, categoryPercentage: 1, barPercentage: 1,
    }] }} options={{ ...options, scales: {
      x: { title: { display: true, text: column } },
      y: { beginAtZero: true, title: { display: true, text: t("analysisTools.frequency") }, ticks: { precision: 0 } },
    } }} />);
  }

  if (type === "scatter" || type === "bubble") {
    const points = numericPairs(rows, xAxis, yAxis);
    if (!points.length) return empty(t("analysisTools.numericAxesRequired"));
    const data = { datasets: [{
      label: `${yAxis} vs ${xAxis}`,
      data: type === "bubble" ? points.map((point) => ({ ...point, r: 5 })) : points,
      backgroundColor: "#42A5F5", borderColor: "#1E88E5",
    }] };
    const xyOptions = { ...options, scales: {
      x: { title: { display: true, text: xAxis } },
      y: { title: { display: true, text: yAxis } },
    } };
    return chartWrapper(type === "bubble" ? <Bubble data={data} options={xyOptions} /> : <Scatter data={data} options={xyOptions} />);
  }

  const { labels, values } = categoricalSeries(rows, xAxis, yAxis, aggregation, t("analysisTools.blank"));
  const validValues = values.filter(Number.isFinite);
  if (!validValues.length) return empty(t("analysisTools.noNumericValues", { column: yAxis }));
  const isProportion = ["pie", "doughnut", "polar", "funnel"].includes(type);
  if (isProportion && (validValues.some((value) => value < 0) || !validValues.some((value) => value > 0))) {
    return empty(t("analysisTools.positiveValuesRequired"));
  }

  const label = aggregation === "none" ? `${yAxis} by ${xAxis}` : `${t(`analysisTools.aggregationModes.${aggregation}`)}: ${yAxis} by ${xAxis}`;
  const data = { labels, datasets: [{
    label, data: values,
    backgroundColor: isProportion ? labels.map((_, index) => colors[index % colors.length]) : "#42A5F5",
    borderColor: isProportion ? "#fff" : "#1E88E5",
    borderWidth: isProportion ? 1 : 2,
    fill: type === "area" || type === "line",
  }] };
  const valueAxis = aggregation === "none" ? yAxis : `${t(`analysisTools.aggregationModes.${aggregation}`)} (${yAxis})`;
  const xyOptions = { ...options, scales: {
    x: { title: { display: true, text: xAxis } },
    y: { title: { display: true, text: valueAxis } },
  } };

  switch (type) {
    case "line": return chartWrapper(<Line data={data} options={xyOptions} />);
    case "area": return chartWrapper(<Line data={data} options={{ ...xyOptions, elements: { line: { tension: 0.4 }, point: { radius: 3 } } }} />);
    case "pie": return chartWrapper(<Pie data={data} options={options} />);
    case "doughnut": return chartWrapper(<Doughnut data={data} options={options} />);
    case "polar": return chartWrapper(<PolarArea data={data} options={options} />);
    case "radar": return chartWrapper(<Radar data={data} options={options} />);
    case "funnel": return chartWrapper(<Bar data={data} options={{ ...options, indexAxis: "y", plugins: { legend: { display: false } }, scales: {
      x: { title: { display: true, text: valueAxis } },
      y: { title: { display: true, text: xAxis } },
    } }} />);
    case "waterfall": {
      let runningTotal = 0;
      const intervals = values.map((value) => {
        if (value === null) return null;
        const start = runningTotal;
        runningTotal += value;
        return [start, runningTotal];
      });
      return chartWrapper(<Bar data={{ labels, datasets: [{
        label, data: intervals, backgroundColor: values.map((value) => value < 0 ? "#EF5350" : "#42A5F5"),
      }] }} options={{ ...xyOptions, plugins: { legend: { display: false } } }} />);
    }
    default: return chartWrapper(<Bar data={data} options={xyOptions} />);
  }
}

export default ChartRenderer;
