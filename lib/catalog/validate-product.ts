import { safeUrl, statuses } from "./contracts";
import { categories } from "./import-fields";

export function validateProduct(p: any): string | null {
  if (!p || typeof p.id !== "string" || !/^[a-z0-9][a-z0-9-]{0,159}$/.test(p.id)) return "器材ID无效";
  if (!categories[p.sportId]?.includes(p.categoryId)) return "运动与分类不匹配";
  if (![p.brand,p.model,p.nameCN,p.dataSource].every(x => typeof x === "string" && x.trim())) return "品牌、型号和来源类型必填";
  if (!statuses.includes(p.verificationStatus)) return "验证状态无效";
  if (!safeUrl(p.sourceUrl) || new URL(p.sourceUrl).protocol !== "https:") return "需要有效 HTTPS 资料来源";
  if (!p.lastUpdated || !/^\d{4}-\d{2}-\d{2}$/.test(p.lastUpdated) ||
      !Number.isFinite(Date.parse(p.lastUpdated)) || new Date(p.lastUpdated).toISOString().slice(0,10) !== p.lastUpdated ||
      p.lastUpdated > new Date().toISOString().slice(0,10)) return "核对日期无效";
  if (p.weight != null && (!Number.isFinite(p.weight) || p.weight <= 0)) return "重量须为正数";
  if (p.imageUrl && !safeUrl(p.imageUrl)) return "图片链接无效";
  if (!p.specifications || typeof p.specifications !== "object" || Array.isArray(p.specifications) ||
      !Object.values(p.specifications).every(v => v === null || typeof v === "string" || (typeof v === "number" && Number.isFinite(v)))) return "规格格式无效";
  if (!Array.isArray(p.variants) || !p.variants.every((v: any) => v && typeof v.id === "string" && v.specifications && typeof v.specifications === "object") ||
      ![p.compatibilityTags,p.suitableLevels,p.suitableStyles].every(a => Array.isArray(a) && a.every(x => typeof x === "string"))) return "规格变体或标签格式无效";
  return null;
}

