import mongoose from "mongoose";
import { gzip, gunzip } from "node:zlib";
import { promisify } from "node:util";

const compress = promisify(gzip);
const decompress = promisify(gunzip);
const MAX_DATA_BYTES = 15 * 1024 * 1024;

export class WorkbookTooLargeError extends Error {
  constructor() {
    super("This workbook is too large to save in the database. You can still analyze it locally.");
  }
}

export async function packFileRows(rows) {
  // Leave space in the BSON document for headers, metadata and the record ID.
  if (mongoose.mongo.BSON.calculateObjectSize({ data: rows }) <= MAX_DATA_BYTES) {
    return { data: rows };
  }

  const dataCompressed = await compress(JSON.stringify(rows));
  if (dataCompressed.length > MAX_DATA_BYTES) throw new WorkbookTooLargeError();
  return { data: [], dataCompressed };
}

export async function readFileRows(file) {
  if (!file.dataCompressed) return file.data || [];
  const serialized = await decompress(file.dataCompressed);
  return JSON.parse(serialized.toString("utf8"));
}

export async function fileResponse(file, includeRows = true) {
  const result = file.toObject();
  delete result.dataCompressed;
  if (includeRows) result.data = await readFileRows(file);
  else delete result.data;
  return result;
}
