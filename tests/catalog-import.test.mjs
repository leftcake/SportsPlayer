import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { makeWorkbook, readWorkbook } from "../lib/catalog/workbook.ts";
import { validateRows, csvRows } from "../lib/catalog/import-validation.ts";

const row = { sportId: "tt", categoryId: "底板", brand: "Test", model: "Model",
  sourceUrl: "https://example.com/spec", lastUpdated: "2025-01-01", weight: "87",
  specifications: "Structure=5W2C;Grip=FL", verificationStatus: "Unverified" };

test("workbook template round trip reads only data sheet", async () => {
  const buffer = await makeWorkbook("entries", []);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(buffer);
  book.getWorksheet("导入数据").addRow(["", "tt", "底板", "Test", "Model", "87", "Structure=5W2C;Grip=FL", "https://example.com/spec", "Unverified", "2025-01-01"]);
  const rows = await readWorkbook(await book.xlsx.writeBuffer(), "entries");
  const result = validateRows(rows, "entries", [], [], false);
  assert.equal(result.errors.length, 0);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id.startsWith("gear-"), true);
});
test("invalid dates, categories, duplicates and unsafe URLs are rejected", () => {
  for (const bad of [{ ...row, lastUpdated: "2025-02-30" }, { ...row, categoryId: "球线" },
    { ...row, sourceUrl: "javascript:alert(1)" }, { ...row, weight: "-1" }]) {
    assert.equal(validateRows([bad], "entries", [], [], false).errors.length, 1);
  }
  assert.equal(validateRows([row,row], "entries", [], [], false).errors.length, 1);
});
test("offers require an existing equipment ID", () => {
  const r = { equipmentId: "missing", platform: "淘宝", merchantName: "Test", productUrl: "https://example.com/product",
    price: "899", priceType: "日常价", shippingIncluded: "Unknown", checkedAt: "2025-01-01" };
  assert.equal(validateRows([r], "offers", [], [], false).errors.length, 1);
});
test("CSV handles quoted values", () => {
  const rows = csvRows('品牌,型号\nButterfly,"A,B"\n', "entries");
  assert.equal(rows[0].model, "A,B");
});


