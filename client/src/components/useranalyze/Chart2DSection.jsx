import { motion as Motion } from "framer-motion";
import axios from "axios";
import ChartRenderer from "./ChartRenderer";
import All2DChartsGrid from "./All2DChartsGrid";
import { Download2DChartButton } from "./ChartDownloadButtons";
import { fadeInUp } from "../animations/fadeInUp";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { aggregationModes, canChooseChart, prepareChartData } from "./chartData";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export default function Chart2DSection({
  fileData,
  xAxis,
  yAxis,
  chartType,
  aggregation,
  setAggregation,
  histogramBins,
  setHistogramBins,
  showAll2D,
  setShowAll2D,
  chartRef,
  fadeUp,
}) {
  const { t } = useTranslation();
  const { token } = useSelector((state) => state.auth);
  const preparedChart = useMemo(() => prepareChartData(fileData, xAxis, yAxis, chartType, aggregation, histogramBins, t("analysisTools.blank")), [fileData, xAxis, yAxis, chartType, aggregation, histogramBins, t]);

  const handlePinChart = async () => {
    try {
      await axios.post(
        `${BASE_URL}/api/pinned-charts`,
        {
          title: `${t(`analyze.chartTypes.${chartType}`)} ${t("analyze.chart")}`,
          type: chartType,
          data: { chartSnapshot: preparedChart },
          config: { xAxis, yAxis, aggregation, histogramBins },
          fileName: fileData?.fileName || "Unnamed File",
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      alert(t("analyze.pinSuccess"));
    } catch (err) {
      console.error(err);
      alert(t("analyze.pinError"));
    }
  };

  return (
    <>
      {fileData && (xAxis || yAxis) && (
        <Motion.div
          custom={0.2}
          initial="hidden"
          animate="visible"
          variants={fadeInUp}
          className="mt-4 mb-4 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {xAxis && yAxis && (
              <label className="block font-medium text-sm">
                {t("analysisTools.aggregation")}
                <select value={aggregation} onChange={(e) => setAggregation(e.target.value)} className="mt-2 block w-full border rounded px-3 py-2 bg-white">
                  {aggregationModes.map((mode) => <option key={mode} value={mode}>{t(`analysisTools.aggregationModes.${mode}`)}</option>)}
                </select>
                <span className="mt-2 block text-xs font-normal text-gray-500">{t("analysisTools.aggregationNote")}</span>
              </label>
            )}
            {(chartType === "histogram" || showAll2D) && (
              <label className="block font-medium text-sm">
                {t("analysisTools.histogramBins")}
                <select value={histogramBins} onChange={(e) => setHistogramBins(Number(e.target.value))} className="mt-2 block w-full border rounded px-3 py-2 bg-white">
                  {[5, 10, 15, 20].map((bins) => <option key={bins} value={bins}>{bins}</option>)}
                </select>
                <span className="mt-2 block text-xs font-normal text-gray-500">{t("analysisTools.histogramNote", { column: yAxis || xAxis })}</span>
              </label>
            )}
          </div>
          <button
            onClick={() => setShowAll2D((prev) => !prev)}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition"
          >
            {showAll2D ? t("analyze.hideAllCharts") : t("analyze.showAllCharts")}
          </button>
        </Motion.div>
      )}

      {showAll2D && (xAxis || yAxis) && (
        <Motion.div variants={fadeUp} custom={0.4} className="mt-6 mb-6">
          <All2DChartsGrid fileData={fileData} xAxis={xAxis} yAxis={yAxis} aggregation={aggregation} histogramBins={histogramBins} />
        </Motion.div>
      )}

      {chartType !== "none" && !canChooseChart(chartType, xAxis, yAxis) && (
        <p className="text-sm text-gray-600 mb-4">{t(chartType === "histogram" ? "analysisTools.chooseHistogramAxis" : "analysisTools.chooseBothAxes")}</p>
      )}

      {canChooseChart(chartType, xAxis, yAxis) && (
        <Motion.div variants={fadeUp} custom={0.4}>
          <div
            className="bg-white p-4 sm:p-6 rounded shadow mb-6 overflow-x-auto"
            ref={chartRef}
          >
            <h3 className="text-center font-semibold mb-3">{t(`analyze.chartTypes.${chartType}`)} {t("analyze.chart")}</h3>
            <ChartRenderer
              fileData={fileData}
              xAxis={xAxis}
              yAxis={yAxis}
              chartType={chartType}
              aggregation={aggregation}
              histogramBins={histogramBins}
              preparedChart={preparedChart}
            />
          </div>
          <div className="flex flex-wrap gap-4">
            <Download2DChartButton chartRef={chartRef} />
            <button
              onClick={handlePinChart}
              disabled={!preparedChart || Boolean(preparedChart.error)}
              className="px-4 py-2 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📌 {t("analyze.pinChart")}
            </button>
          </div>
        </Motion.div>
      )}
    </>
  );
}
