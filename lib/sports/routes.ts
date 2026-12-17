import type { SportId } from "./domain";
export const sportSlugs: Record<SportId, string> = {
  tt: "table-tennis",
  badminton: "badminton",
  tennis: "tennis",
  bike: "cycling",
  skate: "skateboarding",
  inline: "inline-skating",
  golf: "golf",
  run: "running",
  football: "football",
  snow: "snow-sports",
};
export const sportPath = (id: SportId) => "/sports/" + sportSlugs[id];
export const sportFromSlug = (slug: string) =>
  (Object.keys(sportSlugs) as SportId[]).find((id) => sportSlugs[id] === slug);
