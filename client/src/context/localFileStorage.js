import CryptoJS from "crypto-js";

const STORAGE_KEY = "localFile";
const SECRET = "sheetSenseSecretKey";
const MAX_PERSISTED_LENGTH = 3 * 1024 * 1024;

export function getSessionStorage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function clearStoredFile(storage) {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Browser storage may be disabled. The in-memory workbook is still usable.
  }
}

export function restoreLocalFile(storage) {
  try {
    const encrypted = storage?.getItem(STORAGE_KEY);
    if (!encrypted) return null;
    const bytes = CryptoJS.AES.decrypt(encrypted, SECRET);
    const file = JSON.parse(bytes.toString(CryptoJS.enc.Utf8));
    if (file && Array.isArray(file.data)) return file;
  } catch {
    // An invalid saved value must not stop the application from opening.
  }
  clearStoredFile(storage);
  return null;
}

export function persistLocalFile(storage, file) {
  if (!file) {
    clearStoredFile(storage);
    return "none";
  }
  if (!storage) return "memory";

  try {
    const serialized = JSON.stringify(file);
    // Avoid encrypting large workbooks into a string that cannot fit in sessionStorage.
    if (serialized.length <= MAX_PERSISTED_LENGTH) {
      const encrypted = CryptoJS.AES.encrypt(serialized, SECRET).toString();
      storage.setItem(STORAGE_KEY, encrypted);
      return "session";
    }
  } catch {
    // QuotaExceededError and unavailable storage are recoverable.
  }
  clearStoredFile(storage);
  return "memory";
}
