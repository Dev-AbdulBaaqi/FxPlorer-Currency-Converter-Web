import { getCurrencies } from "./api.js";

let currenciesPromise;
const PREFERENCES_KEY = "fxplorer-preferences";

export function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(PREFERENCES_KEY) || "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  } catch {
    return {};
  }
}

export function savePreference(name, value) {
  try {
    const preferences = readPreferences();
    preferences[name] = value;
    localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
    return true;
  } catch {
    return false;
  }
}

export function loadCurrencies() {
  if (!currenciesPromise) currenciesPromise = getCurrencies();
  return currenciesPromise;
}

export function populateCurrencySelect(select, currencies, preferredCode) {
  select.replaceChildren();
  currencies.forEach((currency) => {
    const option = document.createElement("option");
    option.value = currency.code;
    option.textContent = `${currencyFlag(currency.code)} ${currency.code} — ${currency.name}`;
    select.append(option);
  });
  if (
    preferredCode &&
    currencies.some((currency) => currency.code === preferredCode)
  )
    select.value = preferredCode;
}

export function formatNumber(value, currency, maximumFractionDigits) {
  const digits =
    maximumFractionDigits === undefined ? 2 : maximumFractionDigits;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: digits,
    }).format(value);
  } catch {
    return `${new Intl.NumberFormat(undefined, { maximumFractionDigits: digits }).format(value)} ${currency}`;
  }
}

export function formatRate(value) {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 6 }).format(
    value,
  );
}

export function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

export function currencyFlag(code) {
  const territories = {
    AED: "AE",
    AFN: "AF",
    ALL: "AL",
    AMD: "AM",
    ANG: "CW",
    AOA: "AO",
    ARS: "AR",
    AUD: "AU",
    AZN: "AZ",
    BAM: "BA",
    BDT: "BD",
    BGN: "BG",
    BHD: "BH",
    BIF: "BI",
    BND: "BN",
    BOB: "BO",
    BRL: "BR",
    BSD: "BS",
    BWP: "BW",
    BYN: "BY",
    BZD: "BZ",
    CAD: "CA",
    CDF: "CD",
    CHF: "CH",
    CLP: "CL",
    CNY: "CN",
    COP: "CO",
    CRC: "CR",
    CUP: "CU",
    CVE: "CV",
    CZK: "CZ",
    DJF: "DJ",
    DKK: "DK",
    DOP: "DO",
    DZD: "DZ",
    EGP: "EG",
    ERN: "ER",
    ETB: "ET",
    EUR: "EU",
    FJD: "FJ",
    GBP: "GB",
    GEL: "GE",
    GHS: "GH",
    GMD: "GM",
    GNF: "GN",
    GTQ: "GT",
    HKD: "HK",
    HNL: "HN",
    HUF: "HU",
    IDR: "ID",
    ILS: "IL",
    INR: "IN",
    IQD: "IQ",
    IRR: "IR",
    ISK: "IS",
    JMD: "JM",
    JOD: "JO",
    JPY: "JP",
    KES: "KE",
    KGS: "KG",
    KHR: "KH",
    KRW: "KR",
    KWD: "KW",
    KZT: "KZ",
    LAK: "LA",
    LBP: "LB",
    LKR: "LK",
    MAD: "MA",
    MDL: "MD",
    MGA: "MG",
    MKD: "MK",
    MMK: "MM",
    MNT: "MN",
    MOP: "MO",
    MRU: "MR",
    MUR: "MU",
    MVR: "MV",
    MWK: "MW",
    MXN: "MX",
    MYR: "MY",
    MZN: "MZ",
    NAD: "NA",
    NGN: "NG",
    NIO: "NI",
    NOK: "NO",
    NPR: "NP",
    NZD: "NZ",
    OMR: "OM",
    PAB: "PA",
    PEN: "PE",
    PHP: "PH",
    PKR: "PK",
    PLN: "PL",
    QAR: "QA",
    RON: "RO",
    RSD: "RS",
    RUB: "RU",
    RWF: "RW",
    SAR: "SA",
    SEK: "SE",
    SGD: "SG",
    SOS: "SO",
    STN: "ST",
    SYP: "SY",
    THB: "TH",
    TJS: "TJ",
    TMT: "TM",
    TND: "TN",
    TRY: "TR",
    TTD: "TT",
    TWD: "TW",
    TZS: "TZ",
    UAH: "UA",
    UGX: "UG",
    USD: "US",
    UYU: "UY",
    UZS: "UZ",
    VES: "VE",
    VND: "VN",
    XAF: "CM",
    XCD: "AG",
    XOF: "SN",
    XPF: "PF",
    YER: "YE",
    ZAR: "ZA",
    ZMW: "ZM",
  };
  const region = territories[code];
  if (!region) return "¤";
  return String.fromCodePoint(
    ...[...region].map((char) => char.charCodeAt(0) + 127397),
  );
}

export function initNavigation() {
  const button = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");
  if (!button || !nav) return;
  button.addEventListener("click", () => {
    const isOpen = button.getAttribute("aria-expanded") !== "true";
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation",
    );
    nav.classList.toggle("open", isOpen);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      nav.classList.remove("open");
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
    }
  });
}

initNavigation();
