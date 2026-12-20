"use client";
import { equipment } from "../../lib/equipment/repository";
import type { CatalogSnapshot } from "../../lib/catalog/contracts";

export default function CatalogAudit({ snapshot }: { snapshot: CatalogSnapshot }) {
  const merged = new Map(equipment.map(p => [p.id,p]));
  for (const e of snapshot.entries) { if (e.active) merged.set(e.id,e.payload); else merged.delete(e.id); }
  const groups = new Map<string,string[]>();
  const issues: string[] = [];
  for (const p of merged.values()) {
    const key = [p.sportId,p.categoryId,p.brand,p.model].map(x => x.trim().toLowerCase()).join("|");
    groups.set(key,[...(groups.get(key) || []),p.id]);
    if (!p.sourceUrl || !/^https:\/\//i.test(p.sourceUrl)) issues.push(p.id + " 缺少 HTTPS 来源");
    if (!p.lastUpdated) issues.push(p.id + " 缺少核对日期");
  }
  for (const ids of groups.values()) if (ids.length > 1) issues.push("同名记录待核对：" + ids.join("、"));
  return <article><h2>资料质量检查</h2>
    <p>已检查 {merged.size} 条器材记录，发现 {issues.length} 项待检查问题。</p>
    <p>此检查覆盖重复名称和来源字段。型号参数的真实性仍需对照品牌资料核实。</p>
    {issues.map((x,i) => <p key={i}>{x}</p>)}
  </article>;
}

