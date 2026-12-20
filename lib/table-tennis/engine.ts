import { catalog, find, styles, type Part } from "./catalog.ts";
export const initial = {
  name: "我的训练拍",
  blade: "tt-butterfly-30041",
  front: "tt-butterfly-05800",
  back: "tt-butterfly-06020",
  grip: "横拍",
  style: styles[1],
  level: "业余进阶",
  stance: "近台",
  strength: "正反手均衡",
  prefer: "控制优先",
  budget: 600,
  gap: 8,
  tape: false,
  actual: 0,
  date: "",
  notes: "",
  color: "#c53538",
  handle: "FL",
  limit: 195,
  masses: [0, 0, 0],
  frontHardness: "",
  backHardness: "",
  frontThickness: "",
  backThickness: "",
};
export type Build = typeof initial;
export function estimate(b: Build) {
  const parts = [b.blade, b.front, b.back].map(find);
  // Fallback dimensions describe a demonstration head in millimetres.
  const width = parts[0]?.headWidth ?? 150;
  const height = parts[0]?.headHeight ?? 157;
  const area = (Math.PI * width * height) / 400;
  const gapArea =
    b.grip === "直拍" ? Math.min(area, (width * Math.max(0, b.gap)) / 100) : 0;
  const masses = parts.map((p, i) => {
    if (!p) return 0;
    if (b.masses[i] > 0) return b.masses[i];
    if (!i) return p.averageWeight ?? 0;
    const density =
      p.weightPerArea ?? (p.referenceCutWeight ?? p.averageWeight ?? 0) / area;
    return density * (area - gapArea);
  });
  const weight = Math.round(
    masses.reduce((a, v) => a + v, 0) +
      (b.tape ? 1 : 0) +
      parts.slice(1).filter(Boolean).length * 2,
  );
  const uncertainty = parts.reduce(
    (n, p, i) => n + (p && !b.masses[i] ? 3 : 0),
    0,
  );
  return {
    parts,
    price: parts.reduce((a, p) => a + (p?.referencePrice || 0), b.tape ? 8 : 0),
    weight,
    effectiveWeight: b.actual > 0 ? b.actual : (parts.every((p, i) => !p || b.masses[i] > 0 || p.averageWeight !== null) && ![b.blade, b.front, b.back].some(id => id && !find(id)) ? weight : null),
    range: b.actual
      ? b.actual + " g（实测）"
      : parts.some((p, i) => p && !b.masses[i] && p.averageWeight === null) ||
          [b.blade, b.front, b.back].some((id) => id && !find(id))
        ? "暂无完整重量资料"
        : Math.max(0, weight - uncertainty) +
          "–" +
          (weight + uncertainty) +
          " g",
    priceComplete:
      !parts.some((p) => p && p.referencePrice === null) &&
      ![b.blade, b.front, b.back].some((id) => id && !find(id)),
  };
}
export function performance(b: Build) {
  const p = find(b.blade),
    rubbers = [find(b.front), find(b.back)].filter(Boolean);
  const speed = p?.material?.includes("纤维") ? 8 : 6,
    spin =
      rubbers.reduce((n, r) => n + (r?.rubberType?.includes("粘") ? 9 : 6), 0) /
      Math.max(1, rubbers.length);
  return ["速度", "旋转", "控制", "借力能力", "支撑力", "持球感", "容错率"].map(
    (name, i) => ({
      name,
      value: [
        speed,
        spin,
        14 - speed,
        5 + speed / 3,
        speed,
        5 + spin / 3,
        14 - speed,
      ][i],
    }),
  );
}
export function recommend(b: Build, tier: number): Build {
  const push = b.grip === "直拍" && b.style === "传统直拍推挡";
  const bhShare =
    b.strength === "反手更强" ? 0.3 : b.strength === "正手更强" ? 0.2 : 0.25;
  function pick(kind: string, budget: number, back = false) {
    const candidates = catalog.filter(
      (p) =>
        p.kind === kind &&
        (kind === "胶皮" ||
          p.handleTypes.includes(b.grip === "横拍" ? "FL" : "CS")) &&
        (p.referencePrice === null || p.referencePrice <= budget),
    );
    function score(p: Part) {
      const speed = p.material?.includes("纤维") || p.rubberType === "涩性反胶";
      const control = b.level === "初学者" || b.prefer === "控制优先";
      const light =
        b.prefer === "重量优先" || b.limit < 180 || (back && b.grip === "直拍");
      return (
        (p.playingStyles.includes(b.style) ? 45 : 0) +
        ((tier - 0.6) * (p.referencePrice ?? 0)) / 4 -
        (light ? (p.averageWeight ?? 0) * 2 : 0) +
        (speed && (b.stance !== "近台" || b.prefer === "速度优先") ? 16 : 0) +
        (!speed && control ? 14 : 0) +
        (p.rubberType?.includes("粘") && b.prefer === "旋转优先" ? 20 : 0) +
        (back && b.style.includes("横打") && speed ? 25 : 0)
      );
    }
    return candidates.sort((a, c) => score(c) - score(a))[0]?.id || "";
  }
  const blade = pick("底板", b.budget * (push ? 0.55 : 0.45));
  const front = pick("胶皮", b.budget * (push ? 0.45 : 0.55 - bhShare));
  const back = push
    ? ""
    : pick(
        "胶皮",
        b.budget -
          (find(blade)?.referencePrice || 0) -
          (find(front)?.referencePrice || 0),
        true,
      );
  return {
    ...b,
    name: ["性价比优先", "综合性能优先", "进阶性能优先"][tier],
    blade,
    front,
    back,
    tape: false,
    masses: [0, 0, 0],
    frontHardness: "",
    backHardness: "",
    frontThickness: "",
    backThickness: "",
    actual: 0,
    date: "", notes: "",
  };
}



