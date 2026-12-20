import { db } from "../../../lib/catalog/db";
import { equipmentById } from "../../../lib/equipment/repository";
export async function POST(req: Request) {
  try {
    const { equipmentId, message } = await req.json();
    if (typeof equipmentId !== "string" || typeof message !== "string" || message.trim().length < 5 || message.length > 2000) throw Error();
    if (!equipmentById(equipmentId) && !await db.catalogEntry.findUnique({ where: { id: equipmentId, active: true } })) throw Error();
    await db.catalogCorrection.create({ data: { equipmentId, message: message.trim() } });
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "提交失败或数据库不可用" }, { status: 400 }); }
}
