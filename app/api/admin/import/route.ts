import { authorized, db } from "../../../../lib/catalog/db";
import { equipment } from "../../../../lib/equipment/repository";
import { type ImportMode } from "../../../../lib/catalog/import-fields";
import { csvRows, validateRows } from "../../../../lib/catalog/import-validation";
import { makeWorkbook, readWorkbook } from "../../../../lib/catalog/workbook";
import type { EquipmentProduct } from "../../../../lib/sports/domain";
import { POST as saveCatalog } from "../catalog/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const error = (message: string, status = 400) => Response.json({ error: message }, { status });
async function catalog() {
  const [entries, offers] = await Promise.all([db.catalogEntry.findMany(), db.merchantOffer.findMany()]);
  const merged = new Map(equipment.map(p => [p.id, p]));
  for (const e of entries) {
    if (e.active) merged.set(e.id, e.payload as unknown as EquipmentProduct);
    else merged.delete(e.id);
  }
  return { equipment: [...merged.values()], offers: offers.map(o => ({ ...o, checkedAt: o.checkedAt.toISOString().slice(0,10) })), entries };
}
export async function GET(req: Request) {
  if (!authorized(req)) return error("需要管理员令牌", 401);
  const mode = new URL(req.url).searchParams.get("mode");
  if (mode !== "entries" && mode !== "offers") return error("模板类型无效");
  try {
    const data = await catalog();
    const buffer = await makeWorkbook(mode, data.equipment);
    return new Response(new Uint8Array(buffer as unknown as ArrayBuffer), { headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="paddlelab-' + mode + '.xlsx"',
      "Cache-Control": "no-store"
    } });
  } catch { return error("无法生成模板，请检查数据库连接", 503); }
}
export async function POST(req: Request) {
  if (!authorized(req)) return error("需要管理员令牌", 401);
  try {
    const form = await req.formData();
    const mode = form.get("mode");
    const file = form.get("file");
    if ((mode !== "entries" && mode !== "offers") || !(file instanceof File) || file.size > 5*1024*1024 || !file.size)
      return error("请选择不超过 5 MB 的 Excel 或 CSV 文件");
    let rows: Record<string,string>[];
    if (/\.xlsx$/i.test(file.name)) rows = await readWorkbook(await file.arrayBuffer(), mode);
    else if (/\.csv$/i.test(file.name)) rows = csvRows(await file.text(), mode);
    else return error("仅支持 .xlsx 和 .csv");
    if (!rows.length || rows.length > 1000) return error("每批需要 1–1000 行数据");
    const data = await catalog();
    const result = validateRows(rows, mode, data.equipment, data.offers, form.get("updates") === "true");
    if (mode === "entries") {
      const inactive = new Set(data.entries.filter(e => !e.active).map(e => e.id));
      result.items.forEach((item, i) => { if (inactive.has(item.id)) result.errors.push({ row: i+2, message: "该ID已停用，请先人工检查" }); });
    }
    if (form.get("commit") !== "true" || result.errors.length) {
      return Response.json({ errors: result.errors, changes: result.changes, count: result.items.length });
    }
    // Revalidate against the current database on every commit.
    const response = await saveCatalog(new Request(req.url, { method: "POST", headers: {
      Authorization: req.headers.get("authorization") || "", "Content-Type": "application/json"
    }, body: JSON.stringify({ action: mode as ImportMode, items: result.items }) }));
    if (!response.ok) return error("写入失败，整批未保存，请重新预览", 400);
    return Response.json({ ok: true, count: result.items.length });
  } catch (e) {
    return error(e instanceof Error && !/prisma|postgres|database|password/i.test(e.message)
      ? e.message.slice(0,200) : "文件解析或数据库连接失败");
  }
}

