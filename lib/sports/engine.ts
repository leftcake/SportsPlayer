import {
  estimate,
  initial,
  recommend as ttRecommend,
  performance,
} from "../table-tennis/engine.ts";
import type {
  EquipmentProduct,
  GearBuild,
  RecommendationRule,
  SportId,
  SportProfile,
} from "./domain.ts";
import { sportById } from "./registry.ts";
import { equipment, numericSpec } from "../equipment/repository.ts";
export const products: EquipmentProduct[] = equipment;
export const options = (s: SportId, c: string) =>
  products.filter((p) => p.sportId === s && p.categoryId === c);
export const part = (id: string) => products.find((p) => p.id === id);
export const builderConfigs = {
  badminton: {
    steps: [
      ["拍框", "拍框"],
      ["球线", "球线"],
      ["手胶", "手胶"],
    ],
    filters: ["重量等级", "平衡点", "中杆硬度"],
  },
  tennis: {
    steps: [
      ["拍框", "拍框"],
      ["竖线", "球线"],
      ["横线", "球线"],
      ["配件", "配件"],
    ],
    filters: ["拍面 in²", "线床", "空拍重量 g"],
  },
  tt: {
    steps: [
      ["底板", "底板"],
      ["正手胶皮", "胶皮"],
      ["反手胶皮", "胶皮"],
    ],
    filters: ["握拍方式", "打法"],
  },
};
export const slots = (id: SportId): string[][] =>
  id === "tt" || id === "tennis" || id === "badminton"
    ? builderConfigs[id].steps
    : [];
export function createBuild(sportId: SportId): GearBuild {
  const build = {
    sportId,
    id: "",
    name: sportById(sportId).name + "训练配置",
    items: slots(sportId).map(([slot, c]) => ({
      slot,
      productId: options(sportId, c)[0]?.id || "",
    })),
    settings: Object.fromEntries(
      sportById(sportId).fields.map((f) => [f.label, f.options[0]]),
    ),
  };
  return selectProduct(build, 0, build.items[0]?.productId || "");
}
export function selectProduct(
  b: GearBuild,
  index: number,
  id: string,
): GearBuild {
  const items = b.items.map((x, i) =>
    i === index ? { ...x, productId: id } : x,
  );
  const p = part(id),
    s = { ...b.settings };
  if (index === 0 && p) {
    const spec = p.specifications;
    if (b.sportId === "badminton") {
      s["重量等级"] =
        String(spec["Weight & Grip"] || "").match(/[2-7]U/)?.[0] || "";
      s["握柄"] =
        String(spec["Weight & Grip"] || "").match(/G[1-6]/)?.[0] || "";
      s["平衡点"] = String(spec.Balance || "");
      s["中杆硬度"] = String(spec["Shaft Flex"] || "");
    }
    if (b.sportId === "tennis") {
      s["拍面 in²"] = String(spec["Head Size"] || "");
      s["空拍重量 g"] = p.weight === null ? "" : String(p.weight);
      const balance = String(spec.Balance || "").match(/^(\d+(?:\.\d+)?)\s*mm/);
      s["空拍平衡 cm"] = balance ? String(Number(balance[1]) / 10) : "";
      s["空拍挥重 kg·cm²"] = "";
      s["拍框厚度 mm"] = String(spec["Racquet Width"] || "");
      s["线床"] = String(spec["String Pattern"] || "");
    }
  }
  return { ...b, items, settings: s };
}
export const profile: SportProfile = {
  height: 170,
  weight: 65,
  budget: 900,
  level: "初学",
  comfort: "无特别要求",
  style: "均衡",
  preference: "容错",
  stroke: "均衡",
  strength: "一般",
  breakage: "偶尔",
  hand: "双反",
};
export function metrics(b: GearBuild): Record<string, string> {
  if (b.legacy) {
    const e = estimate(b.legacy);
    return {
      参考总价: e.priceComplete ? "¥" + e.price : "暂无价格，无法确认预算",
      重量: e.range,
      ...Object.fromEntries(
        performance(b.legacy)
          .slice(0, 3)
          .map((p) => [p.name, p.value + "（系统估算）"]),
      ),
    };
  }
  const frame = part(b.items[0]?.productId || ""),
    s = b.settings;
  const complete = b.items.every(
    (i) => part(i.productId)?.referencePrice != null,
  );
  const total = b.items.reduce(
    (n, i) => n + (part(i.productId)?.referencePrice || 0),
    0,
  );
  const common = {
    参考总价: complete ? "¥" + total : "暂无价格，无法确认预算",
    磅数: s["竖线磅数"] + " / " + s["横线磅数"] + " lb",
  };
  if (b.sportId === "badminton")
    return {
      ...common,
      总重量: "暂无裁剪球线与手胶重量，需实测",
      重量等级: s["重量等级"] || "暂无数据",
      平衡点: String(frame?.specifications.Balance || "暂无数据"),
      中杆硬度: String(frame?.specifications["Shaft Flex"] || "暂无数据"),
      倾向: String(frame?.specifications.Performance || "暂无数据"),
    };
  const extra = Number(s["配重 g"]) || 0,
    pos = Number(s["配重位置 cm（距柄底）"]) || 0,
    weight = frame?.weight;
  const balanceText = String(frame?.specifications.Balance || ""),
    balanceMatch = balanceText.match(/^(\d+(?:\.\d+)?)\s*mm/);
  const balance = balanceMatch ? Number(balanceMatch[1]) / 10 : null;
  const mass = weight == null ? null : weight + extra;
  const updated =
    mass && weight != null && balance !== null
      ? (weight * balance + extra * pos) / mass
      : null;
  const delta = (extra * (pos - 10) ** 2) / 1000;
  return {
    ...common,
    拍面: String(frame?.specifications["Head Size"] || "暂无数据") + " in²",
    静态重量:
      mass === null ? "暂无数据" : mass + " g（空拍 + 配重，未含线及手胶）",
    平衡:
      updated === null
        ? "暂无数据"
        : "约 " + updated.toFixed(1) + " cm（空拍 + 配重）",
    挥重: "配重增量约 +" + Math.round(delta) + " kg·cm²（估算，基础挥重未知）",
    线床: String(frame?.specifications["String Pattern"] || "暂无数据"),
  };
}
export function buildWarnings(b: GearBuild): string[] {
  const messages: string[] = [];
  const frame = part(b.items[0]?.productId || "");
  if (b.items.some((i) => i.productId && !part(i.productId)))
    messages.push("旧演示部件已停用，请重新选择真实型号。");
  const advice = String(frame?.specifications["Stringing Advice"] || "");
  const numbers = advice.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
  if (numbers.length === 2) {
    const min = Math.min(...numbers),
      max = Math.max(...numbers);
    for (const key of ["竖线磅数", "横线磅数"]) {
      const tension = Number(b.settings[key]);
      if (tension < min || tension > max)
        messages.push(
          key + "超出此型号官网建议 " + advice + "，请由穿线师确认。",
        );
    }
  } else messages.push("官网建议磅数请按具体重量/握柄变体向穿线师确认。");
  if (b.items.some((i) => part(i.productId)?.referencePrice == null))
    messages.push("部分价格未知，当前无法确认是否在预算内。");
  return messages;
}
export const recommended =
  (sportId: SportId): RecommendationRule =>
  (p, tier) => {
    let build = createBuild(sportId);
    const comfort =
      p.level === "初学" || p.strength === "较弱" || p.comfort !== "无特别要求";
    if (sportId === "tt") {
      build.legacy = ttRecommend(
        {
          ...initial,
          budget: p.budget,
          style: p.style,
          grip: p.style.includes("直拍") ? "直拍" : "横拍",
        },
        tier,
      );
      build.items = [];
      build.name = ["性价比方案", "均衡方案", "性能方案"][tier];
      return {
        build,
        reasons: [
          "根据握拍方式匹配真实底板及胶皮。",
          "器材价格未知，预算 ¥" + p.budget + " 需另行核价。",
        ],
        tradeoff: "裁剪重量与实际手感需要实测。",
      };
    }
    const frames = options(sportId, "拍框");
    function score(item: EquipmentProduct) {
      const s = item.specifications;
      let result = 0;
      if (sportId === "badminton") {
        if (comfort && /flexible|medium/i.test(String(s["Shaft Flex"])))
          result += 30;
        if (
          !comfort &&
          p.style.includes("后场") &&
          /head heavy/i.test(String(s.Balance))
        )
          result += 25;
        if (
          p.style.includes("前场") &&
          /head light|even/i.test(String(s.Balance))
        )
          result += 25;
        if (comfort && /5U|4U/.test(String(s["Weight & Grip"]))) result += 8;
      } else {
        const head = numericSpec(s["Head Size"]) || 0;
        if (comfort) result += head / 10 - (item.weight || 300) / 20;
        if (
          p.preference === "控制" &&
          /18\s*[x×]\s*20/.test(String(s["String Pattern"]))
        )
          result += 12;
        if (
          p.stroke === "上旋" &&
          /16\s*[x×]\s*19/.test(String(s["String Pattern"]))
        )
          result += 12;
        if (
          p.style.includes("上网") &&
          item.weight !== null &&
          item.weight < 300
        )
          result += 10;
      }
      return result;
    }
    const ranked = [...frames].sort(
      (a, b) => score(b) - score(a) || a.model.localeCompare(b.model),
    );
    const selected = ranked[Math.min(tier, Math.max(0, ranked.length - 1))];
    if (selected) build = selectProduct(build, 0, selected.id);
    const strings = options(sportId, "球线");
    const string =
      (sportId === "badminton"
        ? strings.find((s) =>
            p.breakage === "频繁"
              ? /BG65/.test(s.model)
              : /EXBOLT|BG66/.test(s.model),
          )
        : strings.find((s) =>
            comfort ? /REXIS/.test(s.model) : /SPIN|REV/.test(s.model),
          )) || strings[0];
    if (string) build = selectProduct(build, 1, string.id);
    if (sportId === "tennis" && strings.length)
      build = selectProduct(
        build,
        2,
        (strings.find((s) => /REXIS/.test(s.model)) || string).id,
      );
    const advice =
      String(selected?.specifications["Stringing Advice"] || "")
        .match(/\d+(?:\.\d+)?/g)
        ?.map(Number) || [];
    let tension =
      sportId === "badminton" ? (comfort ? 20 : 24) : comfort ? 46 : 50;
    if (advice.length === 2)
      tension = Math.max(
        Math.min(...advice),
        Math.min(Math.max(...advice), tension),
      );
    build.settings["竖线磅数"] = build.settings["横线磅数"] = String(tension);
    build.name = ["性价比方案", "均衡方案", "性能方案"][tier];
    return {
      build,
      reasons: [
        (selected?.model || "待选型号") +
          " 的官网参数与" +
          p.style +
          "、" +
          p.level +
          "条件进行规则匹配。",
        comfort
          ? "优先匹配较易挥动的规格与舒适型球线。"
          : "根据击球场景匹配线材和拍框。",
        (string?.model || "球线") + " 的线径与材质可在来源页核对。",
        "预算 ¥" + p.budget + " 已记录，价格未知时无法确认预算可行性。",
        "建议磅数 " + tension + " lb，须核对具体型号变体。",
      ],
      tradeoff: "此方案属于规则估算；价格、个体重量与舒适度需要线下核对。",
    };
  };
