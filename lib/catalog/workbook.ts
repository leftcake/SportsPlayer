import ExcelJS from "exceljs";
import { importFields, categories, type ImportMode } from "./import-fields";
import { mapRows } from "./import-validation";
import type { EquipmentProduct } from "../sports/domain";

export async function makeWorkbook(mode: ImportMode, equipment: EquipmentProduct[]) {
  const book = new ExcelJS.Workbook();
  const guide = book.addWorksheet("填写说明");
  guide.columns = [{ width: 24 }, { width: 105 }];
  guide.addRows([["项目","说明"],["使用方法","只编辑「导入数据」工作表。第一行标题请勿修改。填写后上传，先预览检查，再确认导入。"],
    ["数据准确性","请核对品牌官方资料和具体型号。未知重量留空。验证状态默认 Unverified。"],
    ["示例","「填写示例」仅供参考，不会导入。商家报价需要真实商家链接和检查日期。"],
    ["已有数据","器材 ID 可从器材参考表复制。更新需要在后台勾选允许更新。"],
    ...importFields[mode].map(([, label, help]) => [label, help])]);
  const sheet = book.addWorksheet("导入数据", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = importFields[mode].map(([,label]) => ({ header: label, width: label.includes("网址") ? 55 : 24, style: { numFmt: "@" } }));
  sheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  sheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF176B64" } };
  const dropdown = (col: number, values: string[]) => {
    for (let row = 2; row <= 501; row++) sheet.getCell(row,col).dataValidation = {
      type: "list", allowBlank: true, formulae: ['"' + values.join(",") + '"'], showErrorMessage: true,
      error: "请从下拉列表选择"
    };
  };
  const fields = importFields[mode];
  const col = (id: string) => fields.findIndex(([key]) => key === id) + 1;
  dropdown(col("verificationStatus"), ["Unverified","Official","Verified","Community Submitted","System Estimated","Demo"]);
  if (mode === "entries") dropdown(col("sportId"), Object.keys(categories));
  else {
    dropdown(col("priceType"), ["日常价","活动价","券后价","未知"]);
    dropdown(col("shippingIncluded"), ["Yes","No","Unknown"]);
    dropdown(col("dataSource"), ["Manual"]);
  }
  const example = book.addWorksheet("填写示例");
  example.columns = importFields[mode].map(([,label]) => ({ header: label, width: 28 }));
  const p = equipment.find(x => x.model === "Viscaria" && x.brand === "Butterfly");
  if (mode === "entries" && p) example.addRow([p.id,p.sportId,p.categoryId,p.brand,p.model,"","",p.sourceUrl,"Unverified",new Date().toISOString().slice(0,10)]);
  if (mode === "offers") example.addRow(["",p?.id || "", "淘宝","示例店铺","https://example.com/product","", "未知","Unknown",new Date().toISOString().slice(0,10),"Manual","Unverified"]);
  const reference = book.addWorksheet("器材参考");
  reference.columns = ["器材ID","运动代码","分类","品牌","型号"].map(header => ({ header, width: 32 }));
  equipment.forEach(p => reference.addRow([p.id,p.sportId,p.categoryId,p.brand,p.model]));
  const cat = book.addWorksheet("分类参考");
  cat.columns = [{ header: "运动代码", width: 24 }, { header: "可用分类", width: 55 }];
  Object.entries(categories).forEach(([k,v]) => cat.addRow([k,v.join("、")]));
  return book.xlsx.writeBuffer();
}

export async function readWorkbook(buffer: ArrayBuffer, mode: ImportMode) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(buffer);
  const sheet = book.getWorksheet("导入数据");
  if (!sheet) throw Error("缺少「导入数据」工作表，请使用本系统模板");
  if (sheet.rowCount > 1001 || sheet.columnCount > 30) throw Error("单批最多 1000 行，且不能添加额外列");
  const headers: string[] = [];
  sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => { headers[col-1] = cell.text.trim(); });
  if (new Set(headers).size !== headers.length || headers.some(h => !h)) throw Error("标题为空或重复");
  const rows: Record<string,string>[] = [];
  for (let n=2; n<=sheet.rowCount; n++) {
    const row = sheet.getRow(n);
    const obj: Record<string,string> = {};
    headers.forEach((h,i) => {
      const cell = row.getCell(i+1);
      if (cell.type === ExcelJS.ValueType.Formula || cell.type === ExcelJS.ValueType.Error) throw Error("第 " + n + " 行不能使用公式或错误值");
      obj[h] = cell.value instanceof Date ? cell.value.toISOString().slice(0,10) : cell.text.trim();
    });
    // Preserve row numbering for validation messages.
    if (Object.values(obj).some(Boolean)) rows.push(obj);
  }
  return mapRows(rows, mode);
}

