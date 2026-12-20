import type { EquipmentProduct } from "../sports/domain";

export interface Offer {
  id: string;
  equipmentId: string;
  platform: string;
  merchantName: string;
  productUrl: string;
  price: number | null;
  priceType: string;
  shippingIncluded: string;
  checkedAt: string;
  dataSource: string;
  verificationStatus: string;
  active: boolean;
}
export interface Entry {
  id: string;
  payload: EquipmentProduct;
  active: boolean;
  updatedAt: string;
}
export interface CatalogSnapshot {
  entries: Entry[];
  offers: Offer[];
  history: unknown[];
  corrections: unknown[];
  audits: unknown[];
}
export const statuses = ["Official", "Verified", "Community Submitted", "System Estimated", "Demo", "Unverified"];
export function safeUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try { return ["https:", "http:"].includes(new URL(value).protocol); } catch { return false; }
}
// RFC 4180 fields, including quoted commas, newlines and escaped quotes.
export function parseCSV(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (!quoted && c === ",") { row.push(field); field = ""; }
    else if (!quoted && (c === "\n" || c === "\r")) {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); if (row.some(x => x.trim())) rows.push(row);
      row = []; field = "";
    } else field += c;
  }
  if (quoted) throw Error("CSV 引号未闭合");
  row.push(field); if (row.some(x => x.trim())) rows.push(row);
  const headers = rows.shift()?.map(x => x.trim()) || [];
  if (new Set(headers).size !== headers.length) throw Error("CSV 字段重复");
  return rows.map((r, i) => {
    if (r.length !== headers.length) throw Error("CSV 第 " + (i + 2) + " 行字段数量错误");
    return Object.fromEntries(headers.map((h, j) => [h, r[j].trim()]));
  });
}
