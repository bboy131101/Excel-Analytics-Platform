import { useState } from "react";
import { motion as Motion } from "framer-motion";
import ChartRenderer from "./ChartRenderer";
import { useTranslation } from "react-i18next";
import { canChooseChart, chartTypes } from "./chartData";

const All2DChartsGrid = ({ fileData, xAxis, yAxis, aggregation, histogramBins }) => {
  const { t } = useTranslation();
  const [selectedTypes, setSelectedTypes] = useState(chartTypes);
  const availableTypes = chartTypes.filter((type) => canChooseChart(type, xAxis, yAxis));
  const visibleTypes = availableTypes.filter((type) => selectedTypes.includes(type));

  const toggleType = (type) => setSelectedTypes((current) => current.includes(type) ? current.filter((item) => item !== type) : [...current, type]);

  return (
    <>
      <fieldset className="min-w-0 rounded border border-gray-200 bg-gray-50 p-4">
        <legend className="px-1 text-sm font-semibold text-gray-700">{t("analysisTools.compareCharts")}</legend>
        <p className="mb-3 text-xs text-gray-600">{t("analysisTools.compareNote")}</p>
        <div className="flex flex-wrap gap-2">
          {availableTypes.map((type) => (
            <label key={type} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-sm cursor-pointer">
              <input type="checkbox" checked={selectedTypes.includes(type)} onChange={() => toggleType(type)} className="accent-[#00ACC1]" />
              {t(`analyze.chartTypes.${type}`)}
            </label>
          ))}
        </div>
        <div className="mt-3 flex gap-3 text-sm">
          <button type="button" className="text-[#007e8a] font-semibold" onClick={() => setSelectedTypes(chartTypes)}>{t("analysisTools.selectAll")}</button>
          <button type="button" className="text-gray-600" onClick={() => setSelectedTypes([])}>{t("analysisTools.clearSelection")}</button>
        </div>
      </fieldset>
      {!visibleTypes.length && <p className="mt-4 text-sm text-gray-600">{t("analysisTools.selectCharts")}</p>}
      <Motion.div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4 mt-4">
        {visibleTypes.map((type) => (
          <Motion.div
            key={type}
            className="min-w-0 p-4 bg-white rounded shadow border border-gray-100"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <h3 className="text-center font-semibold mb-2 capitalize">
              {t(`analyze.chartTypes.${type}`)} {t("analyze.chart")}
            </h3>
            <ChartRenderer
              fileData={fileData}
              xAxis={xAxis}
              yAxis={yAxis}
              chartType={type}
              aggregation={aggregation}
              histogramBins={histogramBins}
              isSmall
            />
          </Motion.div>
        ))}
      </Motion.div>
    </>
  );
};

export default All2DChartsGrid;
