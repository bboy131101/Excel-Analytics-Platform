import axios from "axios";
import * as XLSX from "xlsx";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useState } from "react";

const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export default function SaveToDashboardButton({
  localFile,
  setFileData,
  setSelectedFileId,
  fetchFiles,
  isSaved,
  setIsSaved,
}) {
  const { token } = useSelector((state) => state.auth);
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);

  const handleSaveToDashboard = async () => {
    if (!localFile || !localFile.data || !localFile.fileName)
      return alert(t("analyze.noLocalFile"));

    setSaving(true);
    try {
      const worksheet = XLSX.utils.json_to_sheet(localFile.data, { header: localFile.headers });
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
        compression: true,
      });

      const blob = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const formData = new FormData();
      formData.append("file", blob, localFile.fileName);

      const { data } = await axios.post(`${BASE_URL}/api/files/upload?metadataOnly=1`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });
      await fetchFiles();
      setSelectedFileId(data.file._id);
      setFileData(null);
      setIsSaved(true);
    } catch (error) {
      alert(error.response?.data?.message || t("analyze.fileSaveFailed"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <button
      onClick={handleSaveToDashboard}
      disabled={isSaved || saving}
      className={`mb-4 px-4 py-2 rounded text-white transition ${
        isSaved || saving ? "bg-gray-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"
      }`}
    >
      {saving ? t("loading") : isSaved ? "✔️ " + t("analyze.saved") : t("analyze.saveToDashboard")}
    </button>
  );
}
