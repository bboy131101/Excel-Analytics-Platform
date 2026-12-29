import test from "node:test";
import assert from "node:assert/strict";
import { fileResponse, packFileRows, readFileRows } from "./fileStorage.js";

test("existing inline workbook rows still load normally", async () => {
  const rows = [{ Amount: 10, Name: "Sample" }];
  assert.deepEqual(await packFileRows(rows), { data: rows });
  assert.deepEqual(await readFileRows({ data: rows }), rows);
});

test("oversized workbook data is compressed without losing rows or exposing storage bytes in the response", async () => {
  const rows = Array.from({ length: 1800 }, (_, index) => ({ index, text: "x".repeat(10000) }));
  const stored = await packFileRows(rows);
  assert.deepEqual(stored.data, []);
  assert.ok(Buffer.isBuffer(stored.dataCompressed));
  assert.ok(stored.dataCompressed.length < 100000);
  assert.deepEqual(await readFileRows(stored), rows);
  const file = { ...stored, toObject: () => ({ fileName: "large.xlsx", ...stored }) };
  assert.deepEqual(await fileResponse(file, false), { fileName: "large.xlsx" });
  const response = await fileResponse(file);
  assert.deepEqual(response.data, rows);
  assert.ok(!Object.hasOwn(response, "dataCompressed"));
});
