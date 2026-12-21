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

function render({ stage, limit, label }) {
  $("#demo b").textContent = label;
  const { items, count, total, paid } = snapshot(order, stage, limit);
  const remaining = items.length - count;
  const hasInvoice =
    total === order.totalKopecks && count === order.processedCount;
  const positionWord = (n) =>
    n === 1 ? "позицию" : n <= 4 ? "позиции" : "позиций";

  const [heading, description] = [
    [
      "Заявка получена",
      "Скоро начнём искать товары у поставщиков. От вас пока ничего не требуется.",
    ],
    [
      `Подобрано ${count} из ${items.length} позиций`,
      remaining === 1
        ? "Ищем тройник DN160/110 у поставщиков. Пока оплачивать не нужно."
        : "Уточняем цены и сроки у поставщиков. Пока оплачивать не нужно.",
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
  $("#summary").innerHTML = `<section class="panel progress" data-stage="${stage}">
 <div class="status"><i></i>${stages[stage]}</div>
 <h2>${heading}</h2><p>${description}</p>
 ${stage === 1 ? `<button id="pending">Показать ${remaining} ${positionWord(remaining)} в подборе ${icon("down")}</button>` : ""}
 <ol>${stages.map((s, i) => `<li class="${i < stage ? "done" : i === stage ? "now" : ""}" ${i === stage ? 'aria-current="step"' : ""}><b>${i < stage ? "✓" : ""}</b>${s}</li>`).join("")}</ol>
 </section>
 <section class="panel bill">
 <div class="flex"><h2>${stage < 2 ? "Предварительный итог" : "Итого по счёту"}</h2>${hasInvoice ? `<span class="${paid ? "paid" : "unpaid"}">${paid ? "Оплачен" : "Не оплачен"}</span>` : ""}</div>
 <strong>${stage ? money(total) : "Цена уточняется"}</strong>
 <p>${stage === 0 ? "Счёт появится после подбора товаров." : stage === 1 ? `За ${count} ${positionWord(count)}. По мере подбора товаров сумма может измениться.` : "За 9 позиций. Недоступный товар в счёт не включён."}</p>
 ${hasInvoice ? `<a href="./${order.invoice.filename}" download>${icon("download")}Скачать счёт <small>PDF</small></a><aside>Учебный счёт, не для оплаты</aside>` : stage ? `<div class="notice">Счёт пока не выставлен</div>` : ""}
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
  if (stage === 1)
    $("#pending").onclick = () => {
      const filter = buttons[buttons.length - 1];
      filter.click();
      filter.focus({ preventScroll: true });
      $(".products").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    };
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
const scenarios = [
  { stage: 0, label: stages[0] },
  { stage: 1, label: "Подбор · 4 из 10", limit: 4 },
  { stage: 1, label: "Подбор · 9 из 10" },
  { stage: 2, label: stages[2] },
  { stage: 3, label: stages[3] },
];
const menu = $("#scenarios");
function choose(scenario) {
  Array.from(menu.querySelectorAll("button")).forEach((button, index) => {
    button.setAttribute("aria-pressed", String(scenario === scenarios[index]));
  });
  render(scenario);
}
for (const scenario of scenarios) {
  const option = document.createElement("button");
  option.textContent = scenario.label;
  option.onclick = () => {
    choose(scenario);
    closeDropdown(true);
  };
  menu.append(option);
}

let active;
function closeDropdown(restore = false) {
  if (!active) return;
  const trigger = active.querySelector("button");
  trigger.setAttribute("aria-expanded", "false");
  active.querySelector(".popup").inert = true;
  active = null;
  if (restore) trigger.focus({ preventScroll: true });
}
for (const box of document.querySelectorAll(".dropdown")) {
  const trigger = box.querySelector("button");
  trigger.onclick = () => {
    const open = active === box;
    closeDropdown();
    if (open) return;
    active = box;
    trigger.setAttribute("aria-expanded", "true");
    box.querySelector(".popup").inert = false;
  };
}
document.addEventListener("click", (event) => {
  if (active && !active.contains(event.target)) closeDropdown();
});
document.addEventListener("focusin", (event) => {
  if (active && !active.contains(event.target)) closeDropdown();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeDropdown(true);
});
$("#demo").parentElement.addEventListener("keydown", (event) => {
  if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  if (menu.inert) $("#demo").click();
  const options = Array.from(menu.querySelectorAll("button"));
  const index = options.indexOf(document.activeElement);
  const next =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? options.length - 1
        : index < 0
          ? options.findIndex((b) => b.getAttribute("aria-pressed") === "true")
          : index + (event.key === "ArrowUp" ? -1 : 1);
  options.at(next % options.length).focus();
});
choose(scenarios[2]);
