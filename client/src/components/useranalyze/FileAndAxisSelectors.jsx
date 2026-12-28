import FileSelector from "../useranalyze/FileSelector";
import AxisSelector from "../useranalyze/AxisSelector";
import ChartTypeSelector from "../useranalyze/ChartTypeSelector";
import { motion as Motion } from "framer-motion";

export default function FileAndAxisSelectors({
  files,
  selectedFileId,
  setSelectedFileId,
  fileData,
  headers,
  xAxis,
  yAxis,
  setXAxis,
  setYAxis,
  chartType,
  setChartType,
  fadeUp,
}) {
  return (
    <>
      <Motion.div variants={fadeUp} custom={0.2}>
        <FileSelector
          files={files}
          selectedFileId={selectedFileId}
          setSelectedFileId={setSelectedFileId}
        />
      </Motion.div>

      {fileData && (
        <>
          <Motion.div variants={fadeUp} custom={0.3}>
            <AxisSelector
              headers={headers}
              xAxis={xAxis}
              yAxis={yAxis}
              setXAxis={setXAxis}
              setYAxis={setYAxis}
            />
          </Motion.div>

          <Motion.div variants={fadeUp} custom={0.4}>
            <ChartTypeSelector
              chartType={chartType}
              setChartType={setChartType}
            />
          </Motion.div>
        </>
      )}
    </>
  );
}
