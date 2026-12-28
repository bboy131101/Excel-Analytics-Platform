import { useTranslation } from "react-i18next";
import { chartTypes } from "./chartData";

function ChartTypeSelector({ chartType, setChartType }) {
  const { t } = useTranslation();

  return (
    <div className="mb-4">
      <label htmlFor="chart-type" className="block mb-2 font-medium">{t("analyze.chartType")}</label>
      <select
        id="chart-type"
        value={chartType}
        onChange={(e) => setChartType(e.target.value)}
        className="w-full border px-3 py-2 rounded"
      >
        <option value="none">{t("analyze.chartTypes.none")}</option>
        {chartTypes.map((type) => <option key={type} value={type}>{t(`analyze.chartTypes.${type}`)}</option>)}
      </select>
    </div>
  );
}

export default ChartTypeSelector;
