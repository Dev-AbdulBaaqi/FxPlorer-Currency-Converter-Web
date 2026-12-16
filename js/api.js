const API_ROOT = "https://api.frankfurter.dev/v2";

async function requestJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(
      "Could not reach the exchange rate service. Check your connection and try again.",
    );
  }
  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body.message || "";
    } catch {
      detail = "";
    }
    throw new Error(
      detail ||
        `The exchange rate service returned an error (${response.status}).`,
    );
  }
  try {
    return await response.json();
  } catch {
    throw new Error("The exchange rate service returned unreadable data.");
  }
}

export async function getCurrencies() {
  const data = await requestJson(`${API_ROOT}/currencies`);
  if (!Array.isArray(data))
    throw new Error("Currency list response was not in the expected format.");
  return data
    .filter(
      (item) =>
        item &&
        item.type === "currency" &&
        typeof item.iso_code === "string" &&
        typeof item.name === "string",
    )
    .map((item) => ({
      code: item.iso_code,
      name: item.name,
      symbol: item.symbol || "",
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getPairRate(base, quote) {
  if (base === quote)
    return {
      date: new Date().toISOString().slice(0, 10),
      base,
      quote,
      rate: 1,
    };
  const data = await requestJson(
    `${API_ROOT}/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}`,
  );
  if (
    !data ||
    data.base !== base ||
    data.quote !== quote ||
    !Number.isFinite(data.rate) ||
    typeof data.date !== "string"
  ) {
    throw new Error("The exchange rate response was incomplete or invalid.");
  }
  return data;
}

export async function getRates(base) {
  const data = await requestJson(
    `${API_ROOT}/rates?base=${encodeURIComponent(base)}`,
  );
  if (!Array.isArray(data))
    throw new Error("Exchange rate response was not in the expected format.");
  const rates = data.filter(
    (item) =>
      item &&
      item.base === base &&
      typeof item.quote === "string" &&
      Number.isFinite(item.rate) &&
      typeof item.date === "string",
  );
  if (!rates.length)
    throw new Error(`No exchange rates are currently available for ${base}.`);
  return rates;
}

export async function getHistoricalRates(base, quote, from, to) {
  if (base === quote) {
    return [
      { date: from, rate: 1 },
      { date: to, rate: 1 },
    ];
  }
  const params = new URLSearchParams({ from, to, base, quotes: quote });
  const data = await requestJson(`${API_ROOT}/rates?${params.toString()}`);
  if (!Array.isArray(data))
    throw new Error("Historical response was not in the expected format.");
  const rows = data
    .filter(
      (item) =>
        item &&
        item.base === base &&
        item.quote === quote &&
        Number.isFinite(item.rate) &&
        typeof item.date === "string",
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!rows.length)
    throw new Error(
      `No historical ${base}/${quote} rates were returned for this period.`,
    );
  return rows;
}
