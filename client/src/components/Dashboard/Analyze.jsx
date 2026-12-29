import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { motion as Motion } from "framer-motion";
import { useFilesContext } from "../../context/FileContext";
import { useLocalFile } from "../../context/LocalFileContext";
import { fadeInUp } from "../animations/fadeInUp";
import { useTranslation } from "react-i18next";

import FileAndAxisSelectors from "../useranalyze/FileAndAxisSelectors";
import SaveToDashboardButton from "../useranalyze/SaveToDashboardButton";
import Chart2DSection from "../useranalyze/Chart2DSection";
import Chart3DSection from "../useranalyze/Chart3DSection";
import BestSuggestion from "../useranalyze/BestSuggestion";
import ColumnStatistics from "../useranalyze/ColumnStatistics";
import { getFileColumns } from "../useranalyze/chartData";

function Analyze() {
  const { t, i18n } = useTranslation();
  const {
    files,
    selectedFileId,
    setSelectedFileId,
    fileData,
    setFileData,
    fetchFiles,
    fileLoading,
    fileError,
  } = useFilesContext();

  const [xAxis, setXAxis] = useState("");
  const [yAxis, setYAxis] = useState("");
  const [chartType, setChartType] = useState("none");
  const [selected3DChartType, setSelected3DChartType] = useState("none");
  const chartRef = useRef();
  const canvasRef = useRef(null);
  const { localFile, localFileStorage } = useLocalFile();
  const [isSaved, setIsSaved] = useState(false);
  const isLocalFile = selectedFileId === "local";
  const [showAll2D, setShowAll2D] = useState(false);
  const [aggregation, setAggregation] = useState("none");
  const [histogramBins, setHistogramBins] = useState(10);
  const activeFile = isLocalFile ? localFile : selectedFileId ? fileData : null;
  const headers = useMemo(() => getFileColumns(activeFile), [activeFile]);

  const resetAnalysis = useCallback(() => {
    setXAxis("");
    setYAxis("");
    setChartType("none");
    setSelected3DChartType("none");
    setShowAll2D(false);
    setAggregation("none");
    setHistogramBins(10);
  }, []);

  const handleFileSelect = (id) => {
    if (id === selectedFileId) return;
    setSelectedFileId(id);
    setFileData(id === "local" ? localFile : null);
    resetAnalysis();
  };

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  useEffect(() => {
    if (localFile) {
      setSelectedFileId((current) => current || "local");
      resetAnalysis();
      setIsSaved(false);
    }
  }, [localFile, resetAnalysis, setSelectedFileId]);

  useEffect(() => {
    if (selectedFileId === "local" && localFile) setFileData(localFile);
  }, [selectedFileId, localFile, setFileData]);

  useEffect(() => {
    if (!selectedFileId) {
      setFileData(null);
      resetAnalysis();
    }
  }, [selectedFileId, resetAnalysis, setFileData]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isLocalFile) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isLocalFile]);

  return (
    <Motion.div
      key={i18n.language}
      className="p-4 sm:p-6 lg:p-10"
      initial="hidden"
      animate="visible"
      variants={fadeInUp}
    >
      <Motion.h1
        className="text-2xl font-bold mb-6 text-[#2E3C43]"
        custom={0.1}
        initial="hidden"
        animate="visible"
        variants={fadeInUp}
      >
        {t("analyze.title")}
      </Motion.h1>

      <FileAndAxisSelectors
        files={files}
        selectedFileId={selectedFileId}
        setSelectedFileId={handleFileSelect}
        fileData={activeFile}
        headers={headers}
        xAxis={xAxis}
        yAxis={yAxis}
        setXAxis={setXAxis}
        setYAxis={setYAxis}
        chartType={chartType}
        setChartType={setChartType}
        fadeUp={fadeInUp}
      />

      {selectedFileId && !isLocalFile && !activeFile && (fileLoading ? <p role="status" className="text-gray-600 mb-4">{t("analysisTools.loadingWorkbook")}</p> : fileError ? <p role="alert" className="text-red-600 mb-4">{t("analysisTools.fileLoadError")}</p> : null)}

      {selectedFileId === "local" && localFile && (
        <Motion.div variants={fadeInUp} custom={0.4}>
          {localFileStorage === "memory" && <p className="mb-3 text-sm text-[#546E7A]">{t("analysisTools.memoryNotice")}</p>}
          <SaveToDashboardButton
            localFile={localFile}
            setFileData={setFileData}
            setSelectedFileId={setSelectedFileId}
            fetchFiles={fetchFiles}
            isSaved={isSaved}
            setIsSaved={setIsSaved}
          />
        </Motion.div>
      )}

      {activeFile && (
        <>
          <p className="mb-3 text-sm font-medium text-[#546E7A]">{t("analysisTools.workbookSize", { rows: activeFile.data.length.toLocaleString(i18n.language), columns: headers.length })}</p>
          <ColumnStatistics key={selectedFileId} fileData={activeFile} xAxis={xAxis} yAxis={yAxis} />
          <BestSuggestion fileData={activeFile} localOnly={isLocalFile} />

          <Chart2DSection
            fileData={activeFile}
            xAxis={xAxis}
            yAxis={yAxis}
            chartType={chartType}
            aggregation={aggregation}
            setAggregation={setAggregation}
            histogramBins={histogramBins}
            setHistogramBins={setHistogramBins}
            showAll2D={showAll2D}
            setShowAll2D={setShowAll2D}
            chartRef={chartRef}
            fadeUp={fadeInUp}
          />

          <Chart3DSection
            fileData={activeFile}
            xAxis={xAxis}
            yAxis={yAxis}
            selected3DChartType={selected3DChartType}
            setSelected3DChartType={setSelected3DChartType}
            canvasRef={canvasRef}
            fadeUp={fadeInUp}
          />
        </>
      )}
    </Motion.div>
  );
}

export default Analyze;
