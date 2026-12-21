import test from "node:test";
import assert from "node:assert/strict";
import order from "./order.json" with { type: "json" };
import { snapshot } from "./model.js";

test("Полученная заявка не содержит предложений", () => {
  const state = snapshot(order, 0);
  assert.equal(state.count, 0);
  assert.ok(
    state.items.every(
      (item) => item.status === "pending" && item.unitPriceKopecks == null,
    ),
  );
});
test("Цены, суммы и итог совпадают с учебной заявкой", () => {
  const state = snapshot(order, 1);
  assert.equal(state.items.length, 10);
  assert.equal(state.count, 9);
  assert.equal(state.total, 13178600);
  for (const i of state.items) {
    if (i.status === "matched")
      assert.equal(i.quantity * i.unitPriceKopecks, i.lineTotalKopecks);
    else assert.equal(i.lineTotalKopecks, null);
  }
});
test("После завершения подбора состав счёта сохраняется", () => {
  for (const stage of [2, 3]) {
    const state = snapshot(order, stage);
    assert.equal(state.items.at(-1).status, "unavailable");
    assert.equal(state.total, order.totalKopecks);
    assert.equal(state.paid, stage === 3);
  }
  assert.equal(order.items.at(-1).status, "pending");
});
test("Промежуточный подбор скрывает предложения для оставшихся строк", () => {
  const state = snapshot(order, 1, 4);
  assert.equal(state.count, 4);
  assert.equal(state.total, 5473400);
  assert.ok(
    state.items
      .slice(4)
      .every(
        (i) =>
          i.status === "pending" &&
          !i.supplierName &&
          i.unitPriceKopecks == null,
      ),
  );
});

test("Счёт доступен с готового предложения и сохраняется после отгрузки", () => {
  assert.equal(snapshot(order, 0).hasInvoice, false);
  assert.equal(snapshot(order, 1, 4).hasInvoice, false);
  assert.equal(snapshot(order, 1).hasInvoice, false);
  assert.equal(snapshot(order, 2).hasInvoice, true);
  assert.equal(snapshot(order, 3).hasInvoice, true);
});
