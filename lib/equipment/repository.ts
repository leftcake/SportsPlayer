import rows from "./official.json" with { type: "json" };
import type { EquipmentProduct } from "../sports/domain";
export const equipment: EquipmentProduct[] =
  rows as unknown as EquipmentProduct[];
export const equipmentById = (id: string) => equipment.find((p) => p.id === id);
export const equipmentForSport = (sportId: string) =>
  equipment.filter((p) => p.sportId === sportId);
export function numericSpec(value: unknown): number | null {
  if (typeof value === "number") return value;
  if (
    typeof value !== "string" ||
    !/^\s*\d+(\.\d+)?\s*(g|mm|cm|in²|sq\.in\.)?\s*$/i.test(value)
  )
    return null;
  return Number.parseFloat(value);
}
