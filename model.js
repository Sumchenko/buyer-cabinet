export const stages = [
  "Получена",
  "Подбор товаров",
  "Предложение готово",
  "Отгружено",
];
export function snapshot(order, stage, limit = order.items.length) {
  const items = order.items.map((item, index) => {
    if (stage === 0 || (stage === 1 && index >= limit))
      return {
        id: item.id,
        clientName: item.clientName,
        quantity: item.quantity,
        unit: item.unit,
        status: "pending",
      };
    if (stage >= 2 && item.status === "pending")
      return { ...item, status: "unavailable" };
    return item;
  });
  const matched = items.filter((i) => i.status === "matched");
  const total = matched.reduce(
    (sum, i) => sum + i.unitPriceKopecks * i.quantity,
    0,
  );
  return {
    items,
    total,
    count: matched.length,
    hasInvoice: stage >= 2,
    paid: stage === 3,
  };
}
