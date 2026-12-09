import { useEffect, useState } from "react";
import { api, proPrices } from "./account";

// What the plans cost today, as the admin set it. The two rules below are the same as the
// server's (app/Code/Services/Pricing.php).

// Shown until the server answers, or when it cannot be reached.
const fallback = {
  currency: proPrices.currency,
  periods: ["yearly"],
  pro: { monthly: proPrices.monthly, yearly: proPrices.yearly, discount: null },
  corporate: null,
};

export const finalPrice = (price, discount) => Math.round(price * (100 - (discount?.percent ?? 0))) / 100;
// How many whole months of the monthly price a year costs less than twelve of them: the yearly
// price "gives away" these. The sites say "2 months free" whenever it is at least two (never
// more than they are sure of); below that they tell the saving in percent.
export const FREE_MONTHS_SHOWN = 2;
export const freeMonths = (yearly, monthly) => (monthly > 0 ? Math.floor(12 - yearly / monthly + 1e-9) : 0);
export const unitOf = (tiers, users) => (tiers.find((tier) => tier.upto === null || users <= tier.upto) ?? tiers.at(-1)).price;
// A discount's last day, written for the reader.
export const lastDay = (day, locale) => new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(new Date(`${day}T12:00:00`));

let known = null;

export function usePricing() {
  const [pricing, setPricing] = useState(known ?? fallback);
  useEffect(() => {
    let stale = false;
    // Asked each time it is shown, so a new price or discount appears without reloading.
    api("/plans/info").then((data) => {
      known = data;
      if (!stale) setPricing(data);
    }).catch(() => {});
    return () => { stale = true; };
  }, []);
  return pricing;
}
