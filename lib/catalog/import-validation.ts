import { createHash } from "node:crypto";
import { categories, importFields, type ImportMode } from "./import-fields";
import { safeUrl, parseCSV } from "./contracts";
import type { EquipmentProduct } from "../sports/domain";
import type { Offer } from "./contracts";

export function csvRows(text: string, mode: ImportMode) {
  return mapRows(parseCSV(text), mode);
}
export function mapRows(rows: Record<string, string>[], mode: ImportMode) {
  const fields = importFields[mode];
  return rows.map(row => Object.fromEntries(Object.entries(row).map(([key, value]) => {
    const field = fields.find(([id, label]) => id === key || label === key);
    if (!field) throw Error("未知字段：" + key);
    return [field[0], value.trim()];
  })));
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 20);
const identity = (p: Pick<EquipmentProduct, "sportId"|"categoryId"|"brand"|"model">) =>
  [p.sportId, p.categoryId, p.brand, p.model].map(x => x.trim().toLowerCase()).join("|");
const dateOK = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) &&
  Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s &&
  s <= new Date().toISOString().slice(0,10);
const https = (s: string) => safeUrl(s) && new URL(s).protocol === "https:";
const number = (s: string, positive: boolean) => s === "" || s == null ||
  (/^\d+(\.\d+)?$/.test(s) && Number.isFinite(Number(s)) && (positive ? Number(s) > 0 : Number(s) >= 0));

export function validateRows(rows: Record<string,string>[], mode: ImportMode,
  equipment: EquipmentProduct[], existingOffers: Offer[], allowUpdates: boolean) {
  const errors: { row: number; message: string }[] = [];
  const items: (EquipmentProduct | Offer)[] = [];
  const changes: string[] = [];
  const byId = new Map(equipment.map(p => [p.id, p]));
  const byIdentity = new Map<string, EquipmentProduct[]>();
  for (const p of equipment) { const k = identity(p); byIdentity.set(k, [...(byIdentity.get(k) || []), p]); }
  const offerIds = new Map(existingOffers.map(o => [o.id, o]));
  const seen = new Set<string>(), seenIdentity = new Set<string>();
  rows.forEach((r, index) => {
    const fail = (message: string) => errors.push({ row: index + 2, message });
    const idValid = (s: string) => /^[a-z0-9][a-z0-9-]{0,159}$/.test(s);
    const status = r.verificationStatus || "Unverified";
    if (!["Unverified","Official","Verified","Community Submitted","System Estimated","Demo"].includes(status)) return fail("验证状态无效");
    if (mode === "entries") {
      if (!r.sportId || !categories[r.sportId]?.includes(r.categoryId)) return fail("运动代码与器材分类不匹配");
      if (!r.brand || !r.model) return fail("品牌和型号必填");
      if (!https(r.sourceUrl)) return fail("请填写有效 HTTPS 资料来源网址");
      if (!dateOK(r.lastUpdated || "")) return fail("核对日期须为有效的 YYYY-MM-DD，不能晚于今天");
      if (!number(r.weight || "", true)) return fail("重量须为正数或留空");
      const key = identity({ sportId: r.sportId as EquipmentProduct["sportId"], categoryId: r.categoryId, brand: r.brand, model: r.model });
      const matches = byIdentity.get(key) || [];
      if (matches.length > 1 && !r.id) return fail("已有多个同名型号，请填写准确器材ID");
      const match = matches.find(p => p.id === r.id) || matches[0];
      const id = r.id || match?.id || "gear-" + hash(key);
      if (!idValid(id)) return fail("器材ID格式无效");
      if (matches.length && !matches.some(p => p.id === id)) return fail("同型号已有ID：" + matches.map(p => p.id).join("、"));
      const old = byId.get(id);
      if (old && identity(old) !== key) return fail("ID属于其他型号，请检查品牌、型号和分类");
      if (old && !allowUpdates) return fail("已有器材 " + id + "，如需更新请勾选允许更新");
      if (seen.has(id) || seenIdentity.has(key)) return fail("本批次型号或ID重复");
      const specifications: Record<string,string> = {};
      for (const pair of (r.specifications || "").split(/[;；]/).filter(Boolean)) {
        const pos = pair.search(/[=＝]/);
        if (pos <= 0 || !pair.slice(pos+1).trim()) return fail("规格请使用 名称=值 格式");
        const k = pair.slice(0,pos).trim();
        if (Object.hasOwn(specifications,k) || ["__proto__","constructor","prototype"].includes(k)) return fail("规格名称重复或无效");
        specifications[k] = pair.slice(pos+1).trim();
      }
      items.push({ id, sportId: r.sportId as EquipmentProduct["sportId"], categoryId: r.categoryId,
        brand: r.brand, model: r.model, nameCN: old?.nameCN || r.model, nameEN: old?.nameEN || null, description: old?.description || null,
        referencePrice: null, weight: r.weight ? Number(r.weight) : (old?.weight ?? null),
        specifications: { ...(old?.specifications || {}), ...specifications }, variants: old?.variants || [], compatibilityTags: old?.compatibilityTags || [],
        suitableLevels: old?.suitableLevels || [], suitableStyles: old?.suitableStyles || [],
        imageUrl: old?.imageUrl || null, sourceUrl: r.sourceUrl, dataSource: "Manual",
        verificationStatus: status as EquipmentProduct["verificationStatus"], lastUpdated: r.lastUpdated });
      seen.add(id); seenIdentity.add(key); changes.push((old ? "更新 " : "新增 ") + r.brand + " " + r.model + " · " + id);
    } else {
      if (!byId.has(r.equipmentId)) return fail("器材ID不存在或已停用，请查器材参考表");
      if (!r.platform || !r.merchantName || !https(r.productUrl)) return fail("平台、商家及有效 HTTPS 商品网址必填");
      if (!number(r.price || "", false)) return fail("价格须为非负数字或留空");
      if (!["日常价","活动价","券后价","未知"].includes(r.priceType)) return fail("价格类型应为日常价、活动价、券后价或未知");
      if (!["Yes","No","Unknown"].includes(r.shippingIncluded)) return fail("运费填写 Yes、No 或 Unknown");
      if (!dateOK(r.checkedAt || "")) return fail("检查日期须为有效的 YYYY-MM-DD，不能晚于今天");
      if (r.dataSource && r.dataSource !== "Manual") return fail("人工导入的取得方式应为 Manual");
      const key = [r.equipmentId,r.platform,r.merchantName,r.productUrl].join("|");
      const match = existingOffers.find(o => [o.equipmentId,o.platform,o.merchantName,o.productUrl].join("|") === key);
      const id = r.id || match?.id || "offer-" + hash(key);
      if (!idValid(id)) return fail("报价ID格式无效");
      if (match && match.id !== id) return fail("同一商家链接已有报价ID：" + match.id);
      const old = offerIds.get(id);
      if (old && [old.equipmentId,old.platform,old.merchantName,old.productUrl].join("|") !== key) return fail("报价ID与已有商家链接不一致");
      if (old && !allowUpdates) return fail("已有报价 " + id + "，如需更新请勾选允许更新");
      if (seen.has(id) || seenIdentity.has(key)) return fail("本批次报价重复");
      items.push({ id, equipmentId: r.equipmentId, platform: r.platform, merchantName: r.merchantName,
        productUrl: r.productUrl, price: r.price ? Number(r.price) : null, priceType: r.priceType,
        shippingIncluded: r.shippingIncluded, checkedAt: r.checkedAt, dataSource: "Manual",
        verificationStatus: status, active: true });
      seen.add(id); seenIdentity.add(key); changes.push((old ? "更新 " : "新增 ") + r.merchantName + " · " + id);
    }
  });
  return { errors, items, changes };
}




