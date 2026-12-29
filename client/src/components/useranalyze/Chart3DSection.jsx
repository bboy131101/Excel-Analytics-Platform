import { motion as Motion } from "framer-motion";
import { useMemo } from "react";
import ThreeDChart from "./ThreeDChart";
import ThreeDChartSelector from "./ThreeDChartSelector";
import { Download3DChartButton } from "./ChartDownloadButtons";
import { useTranslation } from "react-i18next";
import { numericValue, sampleEvenly } from "./chartData";

export default function Chart3DSection({
  fileData,
  xAxis,
  yAxis,
  selected3DChartType,
  setSelected3DChartType,
  canvasRef,
  fadeUp,
}) {
  const { t, i18n } = useTranslation();
  const chartFile = useMemo(() => {
    if (selected3DChartType === "none" || !xAxis || !yAxis) return null;
    const valid = fileData.data.filter((row) => numericValue(row[yAxis]) !== null);
    const data = sampleEvenly(valid, 120).map((row) => ({ ...row, [yAxis]: numericValue(row[yAxis]) }));
    return { ...fileData, data, total: valid.length };
  }, [fileData, xAxis, yAxis, selected3DChartType]);

  return (
    <Motion.section
      variants={fadeUp}
      custom={0.2}
      className="mt-6 bg-white shadow-md rounded-lg p-4 space-y-4"
    >
      <h2 className="text-lg font-semibold text-gray-800">
        {t("analyze.chart3DOptions")}
      </h2>

      <ThreeDChartSelector
        selected3DChartType={selected3DChartType}
        setSelected3DChartType={setSelected3DChartType}
      />

      {chartFile && !chartFile.data.length && <p className="text-sm text-gray-600">{t("analysisTools.noNumericValues", { column: yAxis })}</p>}
      {chartFile && chartFile.data.length > 0 && (
        <div>
          <div className="w-full overflow-x-auto">
            <ThreeDChart
              fileData={chartFile}
              xAxis={xAxis}
              yAxis={yAxis}
              selected3DChartType={selected3DChartType}
              canvasRef={canvasRef}
            />
          </div>
          {chartFile.data.length < chartFile.total && <p className="text-xs text-gray-600 mt-2">{t("analysisTools.sampledChart", { shown: chartFile.data.length.toLocaleString(i18n.language), total: chartFile.total.toLocaleString(i18n.language) })}</p>}
          <Download3DChartButton canvasRef={canvasRef} />
        </div>
      )}
    </Motion.section>
  );
}
