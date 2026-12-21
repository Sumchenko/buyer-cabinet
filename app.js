import { stages, snapshot } from "./model.js";
import order from "./order.json" with { type: "json" };

const $ = (selector) => document.querySelector(selector);
const rubles = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 0,
});
const money = (value) => rubles.format(value / 100);
const icon = (id) =>
  `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
const payer = order.payer;
$("#title").textContent = "Заявка № " + order.number;
$("#payer span").textContent = payer.name;
$("#payer").onclick = () => $("dialog").showModal();
for (const [key, value] of Object.entries({
  "Покупатель и плательщик": payer.name,
  ИНН: payer.inn,
  КПП: payer.kpp,
  Адрес: payer.address,
  "Электронная почта": payer.email,
})) {
  for (const [tag, str] of [
    ["dt", key],
    ["dd", value],
  ]) {
    const el = document.createElement(tag);
    el.textContent = str;
    $("dl").append(el);
  }
}

function render() {
  const stage = $("#demo").selectedIndex;
  document.querySelector("label").dataset.stage = stages[stage];
  const { items, count, total, paid } = snapshot(order, stage);
  const [heading, description] = [
    [
      "Заявка получена",
      "Скоро начнём искать товары у поставщиков. От вас пока ничего не требуется.",
    ],
    [
      `Подобрано ${count} из ${items.length} позиций`,
      "Ищем тройник DN160/110 у поставщиков. Дождитесь готового предложения перед оплатой.",
    ],
    [
      "Предложение готово",
      "Тройник DN160/110 недоступен. Проверьте предложение по остальным позициям. После оплаты отгрузим товары.",
    ],
    [
      "Товары отгружены",
      "Передали перевозчику все 9 оплаченных позиций. При получении сверьте товары со списком.",
    ],
  ][stage];
  $("#summary").innerHTML = `<section class="panel progress">
 <div class="status"><i></i>${stages[stage]}</div>
 <h2>${heading}</h2><p>${description}</p>
 <ol>${stages.map((s, i) => `<li class="${i < stage ? "done" : i === stage ? "now" : ""}" ${i === stage ? 'aria-current="step"' : ""}><b>${i < stage ? "✓" : ""}</b>${s}</li>`).join("")}</ol>
 </section>
 <section class="panel bill">
 <div class="flex"><h2>${stage < 2 ? "Предварительный итог" : "Итого по счёту"}</h2>${stage ? `<span class="${paid ? "paid" : "unpaid"}">${paid ? "Оплачен" : "Не оплачен"}</span>` : ""}</div>
 <strong>${stage ? money(total) : "Цена уточняется"}</strong>
 <p>${stage === 0 ? "Счёт появится после подбора товаров." : stage === 1 ? "За 9 позиций. После подбора последней позиции сумма может измениться." : "За 9 позиций. Недоступный товар в счёт не включён."}</p>
 ${stage ? `<a href="./${order.invoice.filename}" download>${icon("download")}Скачать счёт <small>PDF</small></a><aside>Учебный счёт, не для оплаты</aside>` : ""}
 </section>`;
  const groups = [
    ["Все", items],
    ["Подобраны", items.filter((i) => i.status === "matched")],
    [
      stage >= 2 ? "Нет в наличии" : stage ? "В подборе" : "Ожидают",
      items.filter((i) => i.status !== "matched"),
    ],
  ].filter(([, rows]) => rows.length);
  if (groups.length === 2 && !count) groups.pop();
  $("#filters").innerHTML = groups
    .map(
      ([label, rows]) =>
        `<button>${label} <span>${rows.length}</span></button>`,
    )
    .join("");
  const buttons = document.querySelectorAll("#filters button");
  buttons.forEach((button, index) => {
    button.onclick = () => {
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b === button)),
      );
      $("#list").innerHTML =
        `<table><thead><tr><th>№</th><th>Товар в заявке / Предложение поставщика</th><th>Количество</th><th>Отгрузка</th><th>Цена за ед.</th><th>Сумма</th></tr></thead><tbody>${groups[index][1].map((item) => row(item, stage)).join("")}</tbody></table>`;
    };
  });
  buttons[0].click();
}

function row(item, stage) {
  const matched = item.status === "matched";
  const missing =
    stage >= 2
      ? "Нет в наличии"
      : stage
        ? "Ожидает подбора"
        : "Подбор не начат";
  const eta = matched
    ? stage === 3
      ? "Отгружено"
      : item.shippingEta
          .replace("-", "–")
          .replace(" после оплаты", "<br>после оплаты")
    : "—";
  return `<tr>
 <td>${item.id}</td>
 <td>${item.clientName}<div class="offer">${icon("arrow")}${matched ? item.supplierName : `<em>${missing}</em>`}</div></td>
 <td data-label="Количество">${item.quantity} ${item.unit}</td>
 <td data-label="Отгрузка">${eta}</td>
 <td data-label="Цена за ед.">${matched ? money(item.unitPriceKopecks) : "—"}</td>
 <td data-label="Сумма">${matched ? money(item.quantity * item.unitPriceKopecks) : "—"}</td>
 </tr>`;
}
$("#demo").onchange = render;
render();
