import type { Build } from "../table-tennis/engine";
export type SportId =
  | "tt"
  | "badminton"
  | "tennis"
  | "bike"
  | "skate"
  | "inline"
  | "golf"
  | "run"
  | "football"
  | "snow";
export type SpecificationValue = string | number | null;
export type DataSource = "Demo Data" | "System Estimate" | "Manufacturer" | "Official Manufacturer" | "Manual" | "Community";
export type VerificationStatus = "Unverified" | "Verified" | "Official" | "Community Submitted" | "System Estimated" | "Demo";
export interface SpecificationDefinition {
  label: string;
  options: string[];
}
export interface EquipmentCategory {
  id: string;
  label: string;
}
export interface Sport {
  id: SportId;
  name: string;
  equipment: string;
  color: string;
  description: string;
  available: boolean;
  fields: SpecificationDefinition[];
  warning: string;
}
export interface EquipmentVariant {
  id: string;
  specifications: Record<string, SpecificationValue>;
}
export interface EquipmentProduct {
  id: string;
  sportId: SportId;
  categoryId: string;
  brand: string;
  model: string;
  nameCN: string;
  nameEN: string | null;
  description: string | null;
  referencePrice: number | null;
  weight: number | null;
  specifications: EquipmentVariant["specifications"];
  variants: EquipmentVariant[];
  compatibilityTags: string[];
  suitableLevels: string[];
  suitableStyles: string[];
  imageUrl: string | null;
  sourceUrl: string | null;
  dataSource: DataSource;
  verificationStatus: VerificationStatus;
  lastUpdated: string | null;
}
export interface UserProfile {
  height: number;
  weight: number;
  budget: number;
  level: string;
  comfort: string;
}
export interface SportProfile extends UserProfile {
  style: string;
  preference: string;
  stroke: string;
  strength: string;
  breakage: string;
  hand: string;
}
export interface GearBuildItem {
  slot: string;
  productId: string;
}
export interface GearBuild {
  id: string;
  sportId: SportId;
  name: string;
  items: GearBuildItem[];
  settings: Record<string, string>;
  legacy?: Build;
}
export type CompatibilityRule = (build: GearBuild) => string[];
export type RecommendationRule = (
  profile: SportProfile,
  tier: number,
) => { build: GearBuild; reasons: string[]; tradeoff: string };
export interface MaintenanceRecord {
  id: string;
  date: string;
  action: string;
  next: string;
}
export interface LockerData {
  purchase: string;
  price: string;
  actual: string;
  hours: string;
  distance: string;
  notes: string;
  photo: string;
  history: MaintenanceRecord[];
}
export const fields = (
  specs: Record<string, string>,
): SpecificationDefinition[] =>
  Object.entries(specs).map(([label, values]) => ({
    label,
    options: values.split("|"),
  }));
