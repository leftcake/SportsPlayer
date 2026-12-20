import { equipment } from "../../../../lib/equipment/repository";
import { validateProduct } from "../../../../lib/catalog/validate-product";
import { db, authorized } from "../../../../lib/catalog/db";
import { safeUrl, statuses } from "../../../../lib/catalog/contracts";
import { equipmentById } from "../../../../lib/equipment/repository";
import { sports } from "../../../../lib/sports/registry";
import { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";
const denied = () => Response.json({ error: "需要管理员令牌" }, { status: 401 });
const bad = (message: string) => Response.json({ error: message }, { status: 400 });
async function snapshot() {
  const [entries, offers, history, corrections, audits] = await Promise.all([
    db.catalogEntry.findMany(), db.merchantOffer.findMany(),
    db.offerPriceHistory.findMany(), db.catalogCorrection.findMany(), db.catalogAudit.findMany(),
  ]);
  return { entries, offers, history, corrections, audits };
}
export async function GET(req: Request) {
  if (!authorized(req)) return denied();
  try { return Response.json(await snapshot(), { headers: { "Cache-Control": "no-store" } }); }
  catch { return Response.json({ error: "数据库不可用，请检查迁移" }, { status: 503 }); }
}
const idOK = (id: unknown): id is string => typeof id === "string" && /^[a-z0-9][a-z0-9-]{0,159}$/.test(id);
export async function POST(req: Request) {
  if (!authorized(req)) return denied();
  try {
    const body = await req.json();
    if (body.action === "entries") {
      if (!Array.isArray(body.items) || !body.items.length || body.items.length > 1000) return bad("每批需要 1–1000 条器材");
      for (const p of body.items) {
        if (p.active !== false) { const problem = validateProduct(p); if (problem) return bad(problem); }
        if (!idOK(p.id) || !sports.some(s => s.id === p.sportId) ||
            !p.categoryId || !p.brand || !p.model || !statuses.includes(p.verificationStatus) ||
            (p.sourceUrl != null && !safeUrl(p.sourceUrl)) ||
            (p.weight != null && (!Number.isFinite(p.weight) || p.weight <= 0)) ||
            (p.imageUrl != null && !safeUrl(p.imageUrl)) ||
            !p.specifications || typeof p.specifications !== "object" || Array.isArray(p.specifications) ||
            !Array.isArray(p.variants) || !Array.isArray(p.compatibilityTags) ||
            !Array.isArray(p.suitableLevels) || !Array.isArray(p.suitableStyles) ||
            !p.dataSource || typeof p.nameCN !== "string") return bad("器材字段无效");
        if (p.verificationStatus === "Official" && !p.sourceUrl) return bad("官方资料需要来源链接");
      }
      const stored = await db.catalogEntry.findMany();
      const catalog = new Map(equipment.map(p => [p.id, p]));
      for (const entry of stored) {
        if (entry.active) catalog.set(entry.id, entry.payload as unknown as (typeof equipment)[number]);
        else catalog.delete(entry.id);
      }
      const identity = (p: any) => [p.sportId,p.categoryId,p.brand,p.model].map(x => String(x).trim().toLowerCase()).join("|");
      for (const p of body.items) {
        if (p.active === false) continue;
        const old = catalog.get(p.id);
        if (old && identity(old) !== identity(p)) return bad("已有ID对应其他型号");
        if (!old && [...catalog.values()].some(x => identity(x) === identity(p))) return bad("同型号已存在，请使用原ID");
        catalog.set(p.id, p);
      }
      await db.$transaction(async tx => {
        for (const p of body.items) {
        if (p.active !== false) { const problem = validateProduct(p); if (problem) return bad(problem); }
          const previous = await tx.catalogEntry.findUnique({ where: { id: p.id } });
          await tx.catalogEntry.upsert({ where: { id: p.id }, create: { id: p.id, payload: p, active: p.active !== false }, update: { payload: p, active: p.active !== false } });
          await tx.catalogAudit.create({ data: { action: "equipment", targetId: p.id, previous: previous ? JSON.parse(JSON.stringify(previous)) : Prisma.DbNull, next: p } });
        }
      }, { timeout: 30000 });
    } else if (body.action === "offers") {
      if (!Array.isArray(body.items) || !body.items.length || body.items.length > 1000) return bad("每批需要 1–1000 条报价");
      for (const o of body.items) {
        if (!idOK(o.id) || !idOK(o.equipmentId) || !o.platform || !o.merchantName ||
          !safeUrl(o.productUrl) || !o.priceType || !["Yes","No","Unknown"].includes(o.shippingIncluded) ||
          !o.dataSource || !statuses.includes(o.verificationStatus) ||
          !o.checkedAt || !Number.isFinite(Date.parse(o.checkedAt)) ||
          (o.price != null && (!Number.isFinite(o.price) || o.price < 0))) return bad("报价字段无效");
        if (!equipmentById(o.equipmentId) && !await db.catalogEntry.findUnique({ where: { id: o.equipmentId, active: true } })) return bad("报价关联的器材不存在");
      }
      await db.$transaction(async tx => {
        for (const o of body.items) {
          const previous = await tx.merchantOffer.findUnique({ where: { id: o.id } });
          const data = { equipmentId: o.equipmentId, platform: o.platform, merchantName: o.merchantName,
            productUrl: o.productUrl, price: o.price ?? null, priceType: o.priceType,
            shippingIncluded: o.shippingIncluded, checkedAt: new Date(o.checkedAt),
            dataSource: o.dataSource, verificationStatus: o.verificationStatus, active: o.active !== false };
          await tx.merchantOffer.upsert({ where: { id: o.id }, create: { id: o.id, ...data }, update: data });
          await tx.offerPriceHistory.create({ data: { offerId: o.id, price: data.price, checkedAt: data.checkedAt } });
          await tx.catalogAudit.create({ data: { action: "offer", targetId: o.id, previous: previous ? JSON.parse(JSON.stringify(previous)) : Prisma.DbNull, next: JSON.parse(JSON.stringify(data)) } });
        }
      }, { timeout: 30000 });
    } else if (body.action === "review") {
      if (!idOK(body.id) || !["Pending","Accepted","Rejected"].includes(body.status)) return bad("纠错状态无效");
      await db.catalogCorrection.update({ where: { id: body.id }, data: { status: body.status } });
      await db.catalogAudit.create({ data: { action: "review", targetId: body.id, next: { status: body.status } } });
    } else if (body.action === "restore") {
      if (body.confirm !== "RESTORE" || !body.snapshot || !["entries","offers","history","corrections","audits"].every(k => Array.isArray(body.snapshot[k]))) return bad("备份格式无效");
      const s = body.snapshot;
      await db.$transaction(async tx => {
        await tx.catalogAudit.deleteMany(); await tx.offerPriceHistory.deleteMany();
        await tx.catalogCorrection.deleteMany(); await tx.merchantOffer.deleteMany(); await tx.catalogEntry.deleteMany();
        for (const x of s.entries) await tx.catalogEntry.create({ data: x });
        for (const x of s.offers) await tx.merchantOffer.create({ data: x });
        for (const x of s.history) await tx.offerPriceHistory.create({ data: x });
        for (const x of s.corrections) await tx.catalogCorrection.create({ data: x });
        for (const x of s.audits) await tx.catalogAudit.create({ data: x });
        await tx.catalogAudit.create({ data: { action: "restore", targetId: "catalog" } });
      }, { timeout: 30000 });
    } else return bad("未知操作");
    return Response.json({ ok: true });
  } catch { return Response.json({ error: "操作失败，请检查字段和数据库迁移" }, { status: 400 }); }
}


