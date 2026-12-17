import test from "node:test";
import assert from "node:assert/strict";
import {
  createBuild,
  metrics,
  options,
  profile,
  recommended,
  products,
  selectProduct,
} from "../lib/sports/engine.ts";
import { addComparison, loadStore } from "../lib/sports/storage.ts";
import { initial } from "../lib/table-tennis/engine.ts";
test("racket studio inventories include frame, string and accessory options", () => {
  for (const id of ["badminton", "tennis"]) {
    assert.ok(options(id, "拍框").length >= 10);
    assert.ok(options(id, "球线").length >= 7);
    assert.ok(options(id, id === "tennis" ? "配件" : "手胶").length >= 5);
  }
});
test("official records keep traceable sources and verified status", () => {
  const official = options("badminton", "拍框").find(
    (p) => p.model === "ASTROX 100ZZ",
  );
  assert.equal(official.dataSource, "Official Manufacturer");
  assert.equal(official.verificationStatus, "Verified");
  assert.equal(official.specifications["Stringing Advice"], "21-29lbs");
  assert.match(official.sourceUrl, /yonex\.com/);
});
test("added tip mass increases tennis balance and inertia", () => {
  let b = createBuild("tennis");
  const before = metrics(b);
  b.settings["配重 g"] = "6";
  const after = metrics(b);
  assert.notEqual(before.静态重量, after.静态重量);
  assert.notEqual(before.平衡, after.平衡);
  assert.notEqual(before.挥重, after.挥重);
});
test("badminton setup responds to comfort, court position and breakage", () => {
  const rule = recommended("badminton"),
    a = rule(
      { ...profile, level: "熟练", style: "单打后场进攻", breakage: "频繁" },
      2,
    ).build,
    c = rule({ ...profile, comfort: "手腕敏感" }, 2).build;
  assert.notEqual(a.items[0].productId, c.items[0].productId);
  assert.notEqual(a.items[1].productId, c.items[1].productId);
});
test("unknown prices never claim a budget is feasible", () => {
  const rule = recommended("tennis");
  assert.match(
    metrics(rule({ ...profile, budget: 1200 }, 2).build).参考总价,
    /暂无价格/,
  );
  assert.ok(
    rule({ ...profile, budget: 50 }, 0).reasons.some((x) =>
      x.includes("无法确认预算"),
    ),
  );
});
test("every published product is real, sourced, pictured and covers all ten sports", () => {
  for (const sport of [
    "tt",
    "badminton",
    "tennis",
    "bike",
    "skate",
    "inline",
    "golf",
    "run",
    "football",
    "snow",
  ])
    assert.ok(
      products.some((p) => p.sportId === sport),
      sport,
    );
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  for (const p of products) {
    assert.equal(p.dataSource, "Official Manufacturer");
    assert.ok(p.imageUrl?.startsWith("https://"));
    assert.ok(p.sourceUrl?.startsWith("https://"));
    assert.ok(Object.values(p.specifications).some((v) => v !== null));
    assert.equal(p.referencePrice, null);
    assert.ok(!/demo|paddlelab/i.test(p.brand));
  }
});
test("changing a real frame refreshes official weight and never reuses the previous swingweight", () => {
  let b = createBuild("tennis");
  b.settings["空拍挥重 kg·cm²"] = "999";
  const next = selectProduct(
    b,
    0,
    options("tennis", "拍框").find((p) => p.id !== b.items[0].productId).id,
  );
  assert.equal(next.settings["空拍挥重 kg·cm²"], "");
  assert.match(metrics(next).挥重, /基础挥重未知/);
});
test("comparison guards sport and count", () => {
  const b = createBuild("tennis");
  assert.throws(() => addComparison([b], createBuild("badminton")));
  assert.throws(() => addComparison([b, b, b], b));
});
test("v1 migration preserves IDs and leaves stored data untouched across reloads", () => {
  const rows = JSON.stringify([{ ...initial, id: "old" }]),
    store = new Map([["pl.v1.saved", rows]]),
    storage = { getItem: (k) => store.get(k) || null };
  const a = loadStore(storage);
  store.set("pl.v2.gear", JSON.stringify(a));
  const b = loadStore(storage);
  assert.equal(b.builds.length, 1);
  assert.equal(b.builds[0].id, "tt-old");
  assert.equal(store.get("pl.v1.saved"), rows);
});
