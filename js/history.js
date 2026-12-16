import { getHistoricalRates } from "./api.js";
import {
  formatNumber,
  formatRate,
  loadCurrencies,
  populateCurrencySelect,
  readPreferences,
  savePreference,
} from "./common.js";

const fromSelect = document.querySelector("#history-from");
const toSelect = document.querySelector("#history-to");
const chartMessage = document.querySelector("#chart-message");
let chart;
let selectedDays = 7;
let requestSequence = 0;
const preferences = readPreferences();
if ([7, 30, 90, 365].includes(preferences.historyDays))
  selectedDays = preferences.historyDays;

function dateOffset(days) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - (days - 1));
  return date.toISOString().slice(0, 10);
}

function setMessage(message) {
  chartMessage.textContent = message;
  chartMessage.classList.add("visible");
  if (chart) chart.destroy();
  chart = undefined;
}

function renderChart(rows, base, quote) {
  if (!globalThis.Chart)
    throw new Error(
      "The chart library did not load. Check your connection and refresh the page.",
    );
  chartMessage.classList.remove("visible");
  const context = document.querySelector("#history-chart").getContext("2d");
  chart = new Chart(context, {
    type: "line",
    data: {
      labels: rows.map((row) => row.date),
      datasets: [
        {
          data: rows.map((row) => row.rate),
          borderColor: "#ff4d00",
          backgroundColor: "rgba(255, 77, 0, .08)",
          fill: true,
          tension: 0.28,
          pointRadius: rows.length > 50 ? 0 : 2,
          pointHoverRadius: 5,
          borderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: "index" },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (item) => ` ${formatRate(item.parsed.y)} ${quote}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { maxTicksLimit: 7, color: "#8a847b", font: { size: 9 } },
        },
        y: {
          grid: { color: "#f0ece7" },
          ticks: {
            color: "#8a847b",
            font: { size: 9 },
            callback: (value) => formatRate(value),
          },
        },
      },
    },
  });
}

async function updateHistory() {
  const sequence = ++requestSequence;
  const base = fromSelect.value;
  const quote = toSelect.value;
  const today = new Date().toISOString().slice(0, 10);
  const from = dateOffset(selectedDays);
  document.querySelector("#pair-label").textContent = `${base} / ${quote}`;
  document.querySelector("#history-rate").textContent = "Loading…";
  document.querySelector("#history-as-of").textContent =
    "Fetching available observations";
  document.querySelector("#period-change").textContent = "—";
  document
    .querySelectorAll(".stats-grid strong")
    .forEach((item) => (item.textContent = "—"));
  setMessage("Loading historical observations…");
  try {
    const rows = await getHistoricalRates(base, quote, from, today);
    if (sequence !== requestSequence) return;
    const first = rows[0];
    const latest = rows[rows.length - 1];
    const values = rows.map((row) => row.rate);
    const high = Math.max(...values);
    const low = Math.min(...values);
    const change =
      first.rate === 0 ? 0 : ((latest.rate - first.rate) / first.rate) * 100;
    document.querySelector("#history-rate").textContent =
      `${formatRate(latest.rate)} ${quote}`;
    document.querySelector("#history-as-of").textContent =
      `Latest observation · ${latest.date}`;
    const changeElement = document.querySelector("#period-change");
    changeElement.textContent = `${change > 0 ? "+" : ""}${change.toFixed(2)}%`;
    changeElement.classList.toggle("negative", change < 0);
    document.querySelector("#stat-start").textContent = formatNumber(
      first.rate,
      quote,
      6,
    );
    document.querySelector("#stat-high").textContent = formatNumber(
      high,
      quote,
      6,
    );
    document.querySelector("#stat-low").textContent = formatNumber(
      low,
      quote,
      6,
    );
    document.querySelector("#stat-latest").textContent = formatNumber(
      latest.rate,
      quote,
      6,
    );
    renderChart(rows, base, quote);
  } catch (error) {
    if (sequence !== requestSequence) return;
    document.querySelector("#history-rate").textContent = "Unavailable";
    document.querySelector("#history-as-of").textContent = "";
    setMessage(error.message);
  }
}

document.querySelectorAll(".range-button").forEach((button) =>
  button.addEventListener("click", () => {
    selectedDays = Number(button.dataset.days);
    savePreference("historyDays", selectedDays);
    document.querySelectorAll(".range-button").forEach((item) => {
      const active = item === button;
      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    updateHistory();
  }),
);
fromSelect.addEventListener("change", () => {
  savePreference("historyFrom", fromSelect.value);
  updateHistory();
});
toSelect.addEventListener("change", () => {
  savePreference("historyTo", toSelect.value);
  updateHistory();
});

loadCurrencies()
  .then((currencies) => {
    populateCurrencySelect(
      fromSelect,
      currencies,
      preferences.historyFrom || "GBP",
    );
    populateCurrencySelect(
      toSelect,
      currencies,
      preferences.historyTo || "USD",
    );
    const selectedButton = document.querySelector(
      `.range-button[data-days="${selectedDays}"]`,
    );
    document.querySelectorAll(".range-button").forEach((button) => {
      const active = button === selectedButton;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateHistory();
  })
  .catch((error) => setMessage(error.message));
