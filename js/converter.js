import { getPairRate, getRates } from "./api.js";
import {
  currencyFlag,
  escapeHtml,
  formatNumber,
  formatRate,
  loadCurrencies,
  populateCurrencySelect,
  readPreferences,
  savePreference,
} from "./common.js";

const form = document.querySelector("#converter-form");
const amountInput = document.querySelector("#amount");
const fromSelect = document.querySelector("#from-currency");
const toSelect = document.querySelector("#to-currency");
const output = document.querySelector("#conversion-output");
const rateOutput = document.querySelector("#rate-output");
const status = document.querySelector("#converter-status");
const popularContainer = document.querySelector("#popular-currencies");
const recentContainer = document.querySelector("#recent-conversions");
const popularCodes = ["USD", "GBP", "EUR", "NGN", "CAD", "JPY"];
const RECENT_KEY = "fxplorer-recent-conversions";
let currencies = [];
let conversionSequence = 0;
const preferences = readPreferences();
if (Number.isFinite(preferences.amount) && preferences.amount >= 0)
  amountInput.value = String(preferences.amount);

async function updateConversion(event) {
  if (event) event.preventDefault();
  const sequence = ++conversionSequence;
  const amount = Number(amountInput.value);
  if (
    !Number.isFinite(amount) ||
    amount < 0 ||
    amountInput.value.trim() === ""
  ) {
    status.textContent = "Enter a valid amount of zero or more.";
    output.textContent = "—";
    rateOutput.textContent = "";
    return;
  }
  const base = fromSelect.value;
  const quote = toSelect.value;
  status.textContent = "";
  output.textContent = "Calculating…";
  rateOutput.textContent = "Fetching reference rate";
  try {
    const result = await getPairRate(base, quote);
    if (sequence !== conversionSequence) return;
    output.textContent = `${formatNumber(amount * result.rate, quote)} ${quote}`;
    rateOutput.textContent = `1 ${base} = ${formatRate(result.rate)} ${quote} · Rate date ${result.date}`;
    saveRecent({
      amount,
      base,
      quote,
      converted: amount * result.rate,
      date: result.date,
    });
    renderRecent();
  } catch (error) {
    if (sequence !== conversionSequence) return;
    output.textContent = "Unavailable";
    rateOutput.textContent = "";
    status.textContent = error.message;
  }
}

function saveRecent(conversion) {
  try {
    const previous = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    const next = [
      conversion,
      ...previous.filter(
        (item) =>
          !(
            item.base === conversion.base &&
            item.quote === conversion.quote &&
            item.amount === conversion.amount
          ),
      ),
    ].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    status.textContent =
      "Conversion succeeded, but recent history could not be saved in this browser.";
  }
}

function renderRecent() {
  if (!recentContainer) return;
  let items = [];
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    if (Array.isArray(stored))
      items = stored.filter(
        (item) =>
          item &&
          Number.isFinite(item.amount) &&
          Number.isFinite(item.converted),
      );
  } catch {
    items = [];
  }
  if (!items.length) {
    recentContainer.innerHTML =
      '<p class="empty-note">Your recent conversions will appear here.</p>';
    return;
  }
  recentContainer.innerHTML = items
    .map(
      (item) =>
        `<div class="recent-row"><span class="recent-pair">${escapeHtml(item.base)} → ${escapeHtml(item.quote)}</span><span class="recent-amount">${formatNumber(item.amount, item.base)} = ${formatNumber(item.converted, item.quote)}</span><span class="recent-date">${escapeHtml(item.date)}</span></div>`,
    )
    .join("");
}

async function renderPopular() {
  popularContainer.innerHTML =
    '<p class="loading-note">Loading reference rates…</p>';
  try {
    const rates = await getRates("USD");
    const byCode = new Map(rates.map((item) => [item.quote, item]));
    const currencyByCode = new Map(
      currencies.map((currency) => [currency.code, currency]),
    );
    const latestDate = rates.reduce(
      (latest, item) => (item.date > latest ? item.date : latest),
      "",
    );
    const chosen = popularCodes.filter(
      (code) => code === "USD" || byCode.has(code),
    );
    popularContainer.innerHTML = chosen
      .map((code) => {
        const currency = currencyByCode.get(code);
        const rate =
          code === "USD" ? { rate: 1, date: latestDate } : byCode.get(code);
        return `<article class="popular-card"><div class="popular-card-top"><span class="currency-badge">${currencyFlag(code)}</span><span class="popular-code">${escapeHtml(code)}</span></div><p class="popular-name">${escapeHtml(currency ? currency.name : code)}</p><p class="popular-rate">${formatRate(rate.rate)}</p><p class="popular-foot">per 1 USD · ${escapeHtml(rate.date)}</p></article>`;
      })
      .join("");
  } catch (error) {
    popularContainer.textContent = error.message;
  }
}

function updateTargetSymbol() {
  const currency = currencies.find((item) => item.code === toSelect.value);
  document.querySelector("#to-symbol").textContent = currency
    ? currency.symbol || currencyFlag(currency.code)
    : "";
}

document.querySelector("#swap-currencies").addEventListener("click", () => {
  const oldFrom = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = oldFrom;
  savePreference("converterFrom", fromSelect.value);
  savePreference("converterTo", toSelect.value);
  updateTargetSymbol();
  updateConversion();
});
form.addEventListener("submit", updateConversion);
amountInput.addEventListener("input", () => {
  savePreference(
    "amount",
    amountInput.value === "" ? null : Number(amountInput.value),
  );
  updateConversion();
});
fromSelect.addEventListener("change", () => {
  savePreference("converterFrom", fromSelect.value);
  updateConversion();
});
toSelect.addEventListener("change", () => {
  savePreference("converterTo", toSelect.value);
  updateTargetSymbol();
  updateConversion();
});

renderRecent();
loadCurrencies()
  .then((available) => {
    currencies = available;
    populateCurrencySelect(
      fromSelect,
      currencies,
      preferences.converterFrom || "GBP",
    );
    populateCurrencySelect(
      toSelect,
      currencies,
      preferences.converterTo || "USD",
    );
    updateTargetSymbol();
    updateConversion();
    renderPopular();
  })
  .catch((error) => {
    status.textContent = error.message;
    output.textContent = "Unavailable";
    popularContainer.textContent = error.message;
  });
