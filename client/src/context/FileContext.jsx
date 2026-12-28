import { createContext, useContext, useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useSelector } from "react-redux";

const FileContext = createContext();
const BASE_URL = import.meta.env.VITE_API_BASE_URL;

export const FileProvider = ({ children }) => {
  const { token } = useSelector((state) => state.auth);

  const [files, setFiles] = useState([]);
  const [selectedFileId, setSelectedFileId] = useState("");
  const [fileData, setFileData] = useState(null);

  const fetchFiles = useCallback(async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${BASE_URL}/api/files`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFiles(res.data);
    } catch (err) {
      console.error("Failed to fetch files", err);
    }
  }, [token]);

  useEffect(() => {
    if (token) fetchFiles();
  }, [token, fetchFiles]);

  // Fetch data for selected file
  useEffect(() => {
    if (!selectedFileId || !token) {
      setFileData(null);
      return;
    }
    if (selectedFileId === "local") return;
    const controller = new AbortController();
    setFileData(null);
    const fetchData = async () => {
      try {
        const res = await axios.get(`${BASE_URL}/api/files/${selectedFileId}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        setFileData(res.data);
      } catch (err) {
        if (!axios.isCancel(err)) console.error("Failed to fetch file data", err);
      }
    };
    fetchData();
    return () => controller.abort();
  }, [selectedFileId, token]);

  return (
    <FileContext.Provider
      value={{ files, selectedFileId, setSelectedFileId, fileData, setFileData, fetchFiles, }}
    >
      {children}
    </FileContext.Provider>
  );
};

export const useFilesContext = () => useContext(FileContext);
