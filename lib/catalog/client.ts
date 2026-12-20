import { equipment } from "../equipment/repository";
import type { CatalogSnapshot } from "./contracts";

const baseline = [...equipment];
export let offers: CatalogSnapshot["offers"] = [];
export function applyCatalog(snapshot: Pick<CatalogSnapshot, "entries" | "offers">) {
  const merged = new Map(baseline.map(p => [p.id, p]));
  for (const e of snapshot.entries) {
    if (e.active) merged.set(e.id, e.payload);
    else merged.delete(e.id);
  }
  equipment.splice(0, equipment.length, ...merged.values());
  offers = snapshot.offers.filter(o => o.active);
}
export async function refreshCatalog() {
  const res = await fetch("/api/catalog", { cache: "no-store" });
  if (!res.ok) throw Error("数据库未配置或暂不可用");
  const data = await res.json();
  applyCatalog(data);
  return data;
}
