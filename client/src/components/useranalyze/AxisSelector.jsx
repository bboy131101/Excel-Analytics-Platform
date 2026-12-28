import { useTranslation } from "react-i18next";

function AxisSelector({ headers, xAxis, yAxis, setXAxis, setYAxis }) {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
      <div>
        <label htmlFor="analysis-x-axis" className="block mb-2 font-medium">{t("analyze.xAxis")}:</label>
        <select
          id="analysis-x-axis"
          value={xAxis}
          onChange={(e) => setXAxis(e.target.value)}
          className="w-full border px-3 py-2 rounded"
        >
          <option value="">{t("analyze.chooseOption")}</option>
          {headers.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="analysis-y-axis" className="block mb-2 font-medium">{t("analyze.yAxis")}:</label>
        <select
          id="analysis-y-axis"
          value={yAxis}
          onChange={(e) => setYAxis(e.target.value)}
          className="w-full border px-3 py-2 rounded"
        >
          <option value="">{t("analyze.chooseOption")}</option>
          {headers.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default AxisSelector;
