import { getRates } from "./api.js";
import {
  currencyFlag,
  escapeHtml,
  formatRate,
  loadCurrencies,
  populateCurrencySelect,
  readPreferences,
  savePreference,
} from "./common.js";

const baseSelect = document.querySelector("#base-currency");
const searchInput = document.querySelector("#currency-search");
const body = document.querySelector("#rates-body");
const updated = document.querySelector("#rates-updated");
const count = document.querySelector("#rates-count");
let currencies = [];
let rows = [];
let sortMode = "";
let sortDirection = 1;
let requestSequence = 0;
const preferences = readPreferences();

function renderTable() {
  const base = baseSelect.value;
  const query = searchInput.value.trim().toLocaleLowerCase();
  let visible = rows.filter((row) => {
    const currency = currencies.find((item) => item.code === row.quote);
    return (
      row.quote !== base &&
      currency &&
      (!query ||
        row.quote.toLocaleLowerCase().includes(query) ||
        currency.name.toLocaleLowerCase().includes(query))
    );
  });
  visible.sort((a, b) =>
    sortMode === "rate"
      ? (a.rate - b.rate) * sortDirection
      : (
          currencies.find((item) => item.code === a.quote)?.name || a.quote
        ).localeCompare(
          currencies.find((item) => item.code === b.quote)?.name || b.quote,
        ) * sortDirection,
  );
  if (!visible.length) {
    body.innerHTML =
      '<tr><td colspan="4" class="table-message">No currencies match your search.</td></tr>';
    count.textContent = "No matching currencies";
    return;
  }
  const currencyByCode = new Map(currencies.map((item) => [item.code, item]));
  body.innerHTML = visible
    .map((row) => {
      const currency = currencyByCode.get(row.quote);
      const name = currency ? currency.name : row.quote;
      return `<tr><td><span class="currency-name-cell"><span class="rate-flag" aria-hidden="true">${currencyFlag(row.quote)}</span><span class="rate-currency-name">${escapeHtml(name)}</span></span></td><td class="code-cell">${escapeHtml(row.quote)}</td><td class="symbol-cell">${escapeHtml(currency ? currency.symbol || "—" : "—")}</td><td class="numeric">${formatRate(row.rate)}</td></tr>`;
    })
    .join("");
  count.textContent = `Showing ${visible.length} currencies`;
}

async function refreshRates() {
  const sequence = ++requestSequence;
  const base = baseSelect.value;
  document.querySelector("#base-label").textContent = base;
  updated.textContent = `Loading reference rates for ${base}…`;
  body.innerHTML =
    '<tr><td colspan="4" class="table-message">Loading exchange rates…</td></tr>';
  try {
    const results = await getRates(base);
    if (sequence !== requestSequence) return;
    rows = results;
    const date = results.reduce(
      (latest, item) => (item.date > latest ? item.date : latest),
      "",
    );
    updated.textContent = `Reference data returned by Frankfurter · Most recent observation: ${date}`;
    renderTable();
  } catch (error) {
    if (sequence !== requestSequence) return;
    rows = [];
    updated.textContent = error.message;
    body.replaceChildren();
    const errorRow = body.insertRow();
    const errorCell = errorRow.insertCell();
    errorCell.colSpan = 4;
    errorCell.className = "table-message";
    errorCell.textContent = error.message;
    count.textContent = "";
  }
}

searchInput.addEventListener("input", renderTable);
baseSelect.addEventListener("change", () => {
  savePreference("ratesBase", baseSelect.value);
  refreshRates();
});
document
  .querySelector("#refresh-rates")
  .addEventListener("click", refreshRates);
document.querySelectorAll(".sort-button").forEach((button) =>
  button.addEventListener("click", () => {
    const nextMode = button.dataset.sort;
    sortDirection = nextMode === sortMode ? sortDirection * -1 : 1;
    sortMode = nextMode;
    renderTable();
  }),
);

loadCurrencies()
  .then((available) => {
    currencies = available;
    populateCurrencySelect(
      baseSelect,
      currencies,
      preferences.ratesBase || "GBP",
    );
    refreshRates();
  })
  .catch((error) => {
    updated.textContent = error.message;
    body.replaceChildren();
    const errorRow = body.insertRow();
    const errorCell = errorRow.insertCell();
    errorCell.colSpan = 4;
    errorCell.className = "table-message";
    errorCell.textContent = error.message;
  });
