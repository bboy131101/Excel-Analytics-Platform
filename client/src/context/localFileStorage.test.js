import test from "node:test";
import assert from "node:assert/strict";
import { persistLocalFile, restoreLocalFile } from "./localFileStorage.js";

function fakeStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("small workbooks still persist and restore within their browser session", () => {
  const storage = fakeStorage();
  const file = { fileName: "sample.xlsx", headers: ["value"], data: [{ value: 2 }] };
  assert.equal(persistLocalFile(storage, file), "session");
  assert.deepEqual(restoreLocalFile(storage), file);
  assert.equal(persistLocalFile(storage, null), "none");
  assert.equal(restoreLocalFile(storage), null);
});

test("large workbooks avoid the session storage quota and remove stale saved data", () => {
  const storage = fakeStorage();
  storage.setItem("localFile", "previous file");
  let writes = 0;
  storage.setItem = () => { writes++; };
  const file = { fileName: "large.xlsx", data: [{ value: "x".repeat(4 * 1024 * 1024) }] };
  assert.equal(persistLocalFile(storage, file), "memory");
  assert.equal(writes, 0);
  assert.equal(storage.getItem("localFile"), null);
});

test("quota errors and invalid prior values are recoverable", () => {
  const storage = fakeStorage();
  storage.setItem("localFile", "not an encrypted workbook");
  assert.equal(restoreLocalFile(storage), null);
  storage.setItem = () => { throw new Error("QuotaExceededError"); };
  assert.equal(persistLocalFile(storage, { data: [{ value: 1 }] }), "memory");
  assert.equal(restoreLocalFile(storage), null);
});
