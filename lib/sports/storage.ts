import { initial, type Build } from "../table-tennis/engine.ts";
import type { GearBuild, LockerData } from "./domain.ts";
export interface Store {
  version: 2;
  builds: GearBuild[];
  locker: Record<string, LockerData>;
  comparison: GearBuild[];
}
export const emptyStore = (): Store => ({
  version: 2,
  builds: [],
  locker: {},
  comparison: [],
});
export const emptyMeta = (): LockerData => ({
  purchase: "",
  price: "",
  actual: "",
  hours: "",
  distance: "",
  notes: "",
  photo: "",
  history: [],
});
export function legacyBuild(b: Build & { id?: string }, i: number): GearBuild {
  return {
    id: "tt-" + (b.id || i),
    sportId: "tt",
    name: b.name,
    items: [],
    settings: {},
    legacy: { ...initial, ...b },
  };
}
export function loadStore(storage: Storage) {
  const raw = storage.getItem("pl.v2.gear");
  const result: Store = raw ? JSON.parse(raw) : emptyStore();
  if (result.version !== 2 || !Array.isArray(result.builds))
    throw Error("装备柜版本无法读取");
  const old: (Build & { id?: string })[] = JSON.parse(
    storage.getItem("pl.v1.saved") || "[]",
  );
  result.builds = [
    ...result.builds.filter((x) => !x.id.startsWith("tt-")),
    ...old.map(legacyBuild),
  ];
  for (const b of old) {
    const key = "tt-" + b.id;
    if (!result.locker[key])
      result.locker[key] = {
        ...emptyMeta(),
        notes: b.notes || "",
        actual: b.actual ? String(b.actual) : "",
        history: b.date
          ? [
              {
                id: key + "-install",
                date: b.date,
                action: "胶皮安装",
                next: "",
              },
            ]
          : [],
      };
  }
  if (!raw) {
    const comp: Build[] = JSON.parse(storage.getItem("pl.v1.compare") || "[]");
    result.comparison = comp.slice(0, 3).map(legacyBuild);
  }
  return result;
}
export function addComparison(previous: GearBuild[], b: GearBuild) {
  if (previous.some((x) => x.sportId !== b.sportId))
    throw Error("请先移除其他运动的对比配置");
  if (previous.length >= 3) throw Error("同一运动最多比较三套配置");
  return [...previous, { ...b, id: crypto.randomUUID() }];
}
