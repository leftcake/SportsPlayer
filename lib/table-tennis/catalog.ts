import { equipment, numericSpec } from "../equipment/repository.ts";
export const styles = [
  "近台快攻",
  "弧圈结合快攻",
  "快攻结合弧圈",
  "两面弧圈",
  "防守反击",
  "削球",
  "传统直拍推挡",
  "直拍横打",
  "推挡结合横打",
];
export interface Part {
  id: string;
  brand: string;
  model: string;
  kind: string;
  nameCN: string;
  nameEN: string | null;
  description: string | null;
  referencePrice: number | null;
  averageWeight: number | null;
  material: string | null;
  rubberType: string | null;
  handleTypes: string[];
  playingStyles: string[];
  plyCount: number | null;
  fiberType: string | null;
  fiberPosition: string | null;
  weightMin: number | null;
  weightMax: number | null;
  headWidth: number | null;
  headHeight: number | null;
  thickness: number | null;
  priceMin: number | null;
  priceMax: number | null;
  suitableLevels: string[];
  advantages: string | null;
  disadvantages: string | null;
  imageUrl: string | null;
  sourceUrl: string | null;
  dataSource: string;
  lastUpdated: string | null;
  verificationStatus: string;
  surfaceType: string | null;
  spongeType: string | null;
  spongeHardness: number | null;
  hardnessScale: string | null;
  availableThickness: string | null;
  availableColors: string | null;
  uncutWeight: number | null;
  weightPerArea: number | null;
  referenceCutWeight: number | null;
  recommendedSide: string | null;
}
export const catalog: Part[] = equipment
  .filter((p) => p.sportId === "tt")
  .map((p) => {
    const s = p.specifications,
      structure = String(s.Structure || ""),
      type = String(s.Type || "");
    const dimensions = String(s["Head size"] || "").match(
      /(\d+)\s*[×x]\s*(\d+)/,
    );
    const handles =
      p.categoryId === "底板"
        ? String(s.Code || "").match(/\b(FL|ST|AN|CS)\b/g) ||
          (/Chinese penhold/i.test(type) ? ["CS"] : [])
        : [];
    return {
      ...p,
      kind: p.categoryId,
      averageWeight: p.weight,
      material: structure || null,
      rubberType: type || null,
      handleTypes: [...new Set(handles)],
      playingStyles: [],
      plyCount: null,
      fiberType: null,
      fiberPosition: null,
      weightMin: null,
      weightMax: null,
      headHeight: dimensions ? Number(dimensions[1]) : null,
      headWidth: dimensions ? Number(dimensions[2]) : null,
      thickness: numericSpec(s.Thickness),
      priceMin: null,
      priceMax: null,
      advantages: null,
      disadvantages: null,
      surfaceType: type || null,
      spongeType: typeof s.Technology === "string" ? s.Technology : null,
      spongeHardness: numericSpec(s["Sponge hardness"]),
      hardnessScale: s["Sponge hardness"] ? "Butterfly 官方硬度标准" : null,
      availableThickness: s["Sponge thickness"]
        ? String(s["Sponge thickness"])
        : null,
      availableColors: s["Sheet color"] ? String(s["Sheet color"]) : null,
      uncutWeight: null,
      weightPerArea: null,
      referenceCutWeight: null,
      recommendedSide: null,
    };
  });
const aliases: Record<string, string> = {
  "0-4-0": "Viscaria",
  "0-4-1": "Innerforce Layer ALC",
  "0-4-2": "Timo Boll ALC",
  "0-4-3": "SK7 Classic",
  "0-4-5": "Primorac",
  "1-2-0": "Rozena",
  "1-2-1": "Tenergy 05",
  "1-2-2": "Tenergy 64",
  "1-2-3": "Tenergy 80",
  "1-2-4": "Dignics 05",
  "1-2-5": "Dignics 09C",
  "1-2-6": "Tenergy 25",
  "1-2-7": "Feint Long III",
  "1-2-8": "Super Anti",
};
export const find = (id: string) =>
  catalog.find((p) => p.id === id || (aliases[id] && p.model === aliases[id]));
