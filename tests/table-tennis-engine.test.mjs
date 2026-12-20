import test from "node:test";
import assert from "node:assert/strict";
import { initial, estimate, recommend } from "../lib/table-tennis/engine.ts";
test("accessories and removal affect price", () => {
  assert.equal(
    estimate({ ...initial, tape: true }).price,
    estimate(initial).price + 8,
  );
  assert.equal(
    estimate({ ...initial, blade: "", front: "", back: "" }).price,
    0,
  );
});
test("measured cut weights override missing manufacturer weights", () =>
  assert.equal(estimate({ ...initial, masses: [85, 45, 43] }).weight, 177));
test("traditional penhold prioritizes front rubber within budget", () => {
  const b = recommend({ ...initial, grip: "直拍", style: "传统直拍推挡" }, 1);
  assert.equal(b.back, "");
  assert.ok(b.front && b.blade);
  assert.equal(estimate(b).priceComplete, false);
});
test("missing database weights and prices remain visibly unknown", () => {
  assert.match(estimate(initial).range, /暂无完整重量资料/);
  assert.equal(estimate(initial).priceComplete, false);
});

test("measured racket weight takes precedence for weight limits", () => {
  const result = estimate({ ...initial, actual: 183 });
  assert.equal(result.effectiveWeight, 183);
  assert.match(result.range, /183 g/);
});
