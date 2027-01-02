// The country of a device, its currency and its city; and the long lists they are chosen from.
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const c = await load('export * from "./utils/country.js"; export * from "./utils/currencies.js"; export { offered, accept } from "./modules/kit/commands.js"; export { cityFor, cities, ids } from "./modules/lab/timezones.logic.js"; export { PLACES } from "./modules/lab/visual/places.data.js";');

test("the country: the time zone first, then the language's region", () => {
  for (const [zone, tags, country] of [["Europe/Istanbul", ["en-US"], "TR"], ["Asia/Calcutta", ["en"], "IN"], ["Asia/Kolkata", ["en"], "IN"], ["Europe/Kyiv", [], "UA"], ["America/Chicago", ["es-MX"], "US"], ["UTC", ["de-AT"], "AT"], ["UTC", ["tr"], null], [null, ["es-419"], null]]) assert.equal(c.knownCountry(zone, tags), country, `${zone} ${tags}`);
  for (const zone of Intl.supportedValuesOf("timeZone").filter((one) => !/^Antarctica|^Arctic|^Etc|^Indian|^Australia|^UTC|^[A-Z]+$/.test(one))) assert.ok(c.knownCountry(zone, []), zone);
  assert.equal(c.knownCountry("Australia/Sydney", []), "AU");
});
test("currencies: every country has one, and only one", () => {
  const all = c.currencyIds.flatMap((id) => c.CURRENCIES[id].countries);
  assert.equal(new Set(all).size, all.length, all.filter((id, n) => all.indexOf(id) !== n).join());
  const without = Object.keys(c.PLACES).filter((id) => !id.startsWith("x-") && !c.currencyOf(id));
  assert.deepEqual(without, []);
  assert.deepEqual(["TR", "DE", "JP", "GB", "US", "BG"].map(c.currencyOf), ["TRY", "EUR", "JPY", "GBP", "USD", "EUR"]);
});
test("the choice of a currency: found by country, and short for an older phone", () => {
  const item = c.currencyChoice("cur", "Para Birimi", "KWD", "tr");
  assert.ok(item.options.find(({ id }) => id === "EUR").find.includes("Almanya"));
  assert.ok(item.options.find(({ id }) => id === "TRY").label.startsWith("Türk Lirası"));
  const [sent] = c.offered([item]);
  assert.ok(sent.options.length <= 12 && sent.options.some(({ id }) => id === "KWD"));
  assert.equal(sent.all.length, c.currencyIds.length);
  assert.ok(c.accept([item], "cur", "THB"));
  assert.equal(c.accept([item], "cur", "XXX"), null);
});
test("the city of a device", () => {
  assert.equal(c.cityFor("Europe/Istanbul", "TR"), "istanbul");
  assert.equal(c.cityFor("Europe/Paris", "FR"), "c-FR");
  assert.equal(c.cityFor("America/Chicago", "US"), "newyork");
  assert.ok(c.ids.length > 150);
  for (const id of c.ids) assert.doesNotThrow(() => new Intl.DateTimeFormat("en", { timeZone: c.cities[id][0] }), id);
});
test("money: every currency asks sound questions in every activity and level", async () => {
  const { def, levelsOf, CURRENCIES, fewest } = await load('export { def } from "./modules/lab/Money.jsx"; export * from "./modules/lab/moneyData.js";');
  const w = Object.assign((key) => key, { lang: "tr" });
  for (const cur of Object.keys(CURRENCIES)) for (const mode of ["make", "sum", "change"]) {
    let s = def.reduce(def.reduce({ ...def.initial("tr"), cur: cur === "TRY" ? "USD" : "TRY", pieces: [], level: "whole" }, "cur", cur), "mode", mode);
    for (const level of levelsOf(cur)) {
      s = def.reduce(s, "level", level);
      for (let n = 0; n < 5; n += 1) {
        s = def.reduce(s, "new");
        assert.ok(def.check(s), `${cur} ${mode} ${level}: ${s.p1} ${s.p2}`);
        const want = { make: s.p1, sum: s.p1 + s.p2, change: s.p2 - s.p1 }[mode];
        assert.ok(want > 0 && fewest(cur, want), `${cur} ${mode} ${level}: ${want}`);
      }
      for (const item of def.controls(s, w)) if (item.type === "step") assert.ok(item.min <= item.value && item.value <= item.max, `${cur} ${item.id}`);
    }
  }
});
