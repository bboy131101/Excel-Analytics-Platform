import XLSX from "xlsx";
import FileUpload from "../models/FileUpload.js";
import { fileResponse, packFileRows, readFileRows, WorkbookTooLargeError } from "../utils/fileStorage.js";

export const uploadFile = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    const data = XLSX.utils.sheet_to_json(sheet);
    const headers = [...new Set(data.flatMap((row) => Object.keys(row)))];
    const storedRows = await packFileRows(data);

    const savedFile = await FileUpload.create({
      user: req.user.id,
      fileName: req.file.originalname,
      headers,
      ...storedRows,
    });

    const file = await fileResponse(savedFile, req.query.metadataOnly !== "1");
    res.status(201).json({ message: "File uploaded successfully", file });
  } catch (err) {
    if (err instanceof WorkbookTooLargeError) return res.status(413).json({ message: err.message });
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
};

export const getUserFiles = async (req, res) => {
  try {
    const files = await FileUpload.find({ user: req.user.id }).select("fileName createdAt").sort({ createdAt: -1 });
    res.status(200).json(files);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch files", error: err.message });
  }
};

export const getSingleFile = async (req, res) => {
  try {
    const file = await FileUpload.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).select("+dataCompressed");

    if (!file) {
      return res.status(404).json({ message: "File not found or unauthorized" });
    }

    res.status(200).json({
      fileName: file.fileName,
      headers: file.headers,
      data: await readFileRows(file),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch file", error: err.message });
  }
};

export const deleteFile = async (req, res) => {
  try {
    const file = await FileUpload.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });

    if (!file) {
      return res.status(404).json({ message: "File not found or unauthorized" });
    }

    res.status(200).json({ message: "File deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete file", error: err.message });
  }
};

export const downloadFile = async (req, res) => {
  try {
    
    const file = await FileUpload.findOne({
      _id: req.params.id,
      user: req.user.id,
    }).select("+dataCompressed");
    if (!file) {
      return res.status(404).json({ message: "File not found or unauthorized" });
    }

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(await readFileRows(file), { header: file.headers });
    XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

    const buffer = XLSX.write(workbook, {
      type: "buffer",
      bookType: "xlsx",
      compression: true,
    });

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${file.fileName}"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.send(buffer);
  } catch (err) {
    console.error("Download failed:", err);
    res.status(500).json({ message: "Failed to download file", error: err.message });
  }
};
