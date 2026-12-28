import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { columnStatistics, getNumericColumns } from "./chartData";

const metricKeys = ["count", "missing", "sum", "average", "median", "min", "max", "range", "stdDev"];

export default function ColumnStatistics({ fileData, xAxis, yAxis }) {
  const { t, i18n } = useTranslation();
  const columns = useMemo(() => getNumericColumns(fileData), [fileData]);
  const [selectedColumn, setSelectedColumn] = useState("");
  const automaticColumn = columns.includes(yAxis) ? yAxis : columns.includes(xAxis) ? xAxis : columns[0];
  const column = columns.includes(selectedColumn) ? selectedColumn : automaticColumn;
  const statistics = useMemo(() => column ? columnStatistics(fileData.data, column) : null, [fileData, column]);
  const format = new Intl.NumberFormat(i18n.language, { maximumSignificantDigits: 10 });

  return (
    <section className="mb-6 rounded-lg border border-[#B2EBF2] bg-[#F0FAFB] p-4" aria-label={t("analysisTools.statisticsTitle")}>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-[#2E3C43]">{t("analysisTools.statisticsTitle")}</h2>
          <p className="text-xs text-[#546E7A] mt-1">{t("analysisTools.statisticsNote")}</p>
        </div>
        {columns.length > 0 && (
          <label className="text-sm font-medium text-[#2E3C43] min-w-0">
            {t("analysisTools.statisticsColumn")}
            <select value={columns.includes(selectedColumn) ? selectedColumn : ""} onChange={(e) => setSelectedColumn(e.target.value)} className="block mt-1 w-full rounded border bg-white px-3 py-2">
              <option value="">{t("analysisTools.followAxis", { column: automaticColumn })}</option>
              {columns.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>
        )}
      </div>
      {statistics ? (
        <dl className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
          {metricKeys.map((key) => (
            <div key={key} className="min-w-0 rounded-md border border-[#E0F0F2] bg-white p-3">
              <dt className="text-xs font-medium text-[#546E7A]">{t(`analysisTools.metrics.${key}`)}</dt>
              <dd className="mt-1 break-words text-base font-bold text-[#007e8a]">{Number.isFinite(statistics[key]) ? format.format(statistics[key]) : "—"}</dd>
            </div>
          ))}
        </dl>
      ) : <p className="text-sm text-gray-600">{t("analysisTools.noNumericColumn")}</p>}
      {statistics && <p className="text-xs text-[#546E7A] mt-3">{t("analysisTools.stdDevNote")}</p>}
    </section>
  );
}
