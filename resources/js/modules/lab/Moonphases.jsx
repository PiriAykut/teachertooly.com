/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo, useRef } from "react";
import { PiMoonStarsBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import useTool from "../kit/useTool";
import "./space3d.css";
import { mod, on, runs } from "./earth.logic";
import { MoonFace } from "./earthParts";
import MoonDisc from "./moonDisc";
import { eclipseNow, heightAt, litPart, MONTH, nameOf, names, nextEclipse, phaseAt, WINDOW } from "./moonphases.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, useNumber, useRedraw } from "./scienceParts";

const Flat = lazy(() => import("./MoonphasesFlat"));

const words = {
  ...runWords,
  jump: ["Evreye Git", "Go To Phase"], newMoon: ["Yeni Ay", "New Moon"], waxingCrescent: ["Hilal (Büyüyen)", "Waxing Crescent"], firstQuarter: ["İlk Dördün", "First Quarter"], waxingGibbous: ["Şişkin Ay (Büyüyen)", "Waxing Gibbous"], fullMoon: ["Dolunay", "Full Moon"], waningGibbous: ["Şişkin Ay (Küçülen)", "Waning Gibbous"], lastQuarter: ["Son Dördün", "Last Quarter"], waningCrescent: ["Hilal (Küçülen)", "Waning Crescent"],
  next: ["Sıradaki Tutulma", "Next Eclipse"], age: ["Yeni Aydan Sonraki Gün", "Days After New Moon"], rate: ["1 Saniyede Geçen Süre", "Time Passing In 1 Second"], "1": ["1 Gün", "1 Day"], "3": ["3 Gün", "3 Days"], "10": ["10 Gün", "10 Days"], tilted: ["Yörünge 5° Eğik", "Orbit Tilted By 5°"],
  above: ["Kuzey Kutbu’nun Üstünden", "From Above The North Pole"], seen: ["Dünya’dan Görünüş", "Seen From Earth"], side: ["Yandan Görünüş", "Seen From The Side"], sunlight: ["Güneş Işığı", "Sunlight"], earth: ["Dünya", "Earth"], moon: ["Ay", "Moon"],
  phase: ["Evre", "Phase"], lit: ["Aydınlık Görünen Bölüm", "Part Seen Lit"], height: ["Yörünge Düzlemine Açısı", "Angle To The Orbit Plane"], wait: ["Tutulmaya Kalan", "Until An Eclipse"], days: ["{n} gün", "{n} days"],
  phaseText: ["Ay’ın hep yarısı aydınlıktır; biz bu yarının değişen bir bölümünü görürüz.", "Half of the Moon is always lit; we see a changing part of that half."],
  missNew: ["Ay’ın gölgesi Dünya’nın üstünden ya da altından geçiyor; bu ay Güneş tutulması yok.", "The Moon’s shadow passes above or below the Earth, so there is no solar eclipse this month."], missFull: ["Ay, Dünya’nın gölgesinin üstünden ya da altından geçiyor; bu ay Ay tutulması yok.", "The Moon passes above or below the Earth’s shadow, so there is no lunar eclipse this month."],
  solarTotal: ["Güneş Tutulması", "Solar Eclipse"], solarTotalText: ["Ay, Güneş ile Dünya’nın arasında. Tam gölgenin düştüğü dar şeritte Güneş bütünüyle örtülür.", "The Moon is between Sun and Earth. In the narrow strip where its full shadow falls the Sun is covered completely."], solarPart: ["Parçalı Güneş Tutulması", "Partial Solar Eclipse"], solarPartText: ["Ay’ın tam gölgesi Dünya’yı ıskalıyor; yalnızca yarı gölge düşüyor.", "The full shadow misses the Earth; only the half-shadow falls on it."],
  lunarTotal: ["Tam Ay Tutulması", "Total Lunar Eclipse"], lunarTotalText: ["Dünya, Güneş ile Ay’ın arasında. Ay, Dünya’nın gölgesinde kızıl görünür.", "The Earth is between Sun and Moon. In the Earth’s shadow the Moon looks red."], lunarPart: ["Parçalı Ay Tutulması", "Partial Lunar Eclipse"], lunarPartText: ["Ay’ın bir bölümü Dünya’nın gölgesine giriyor.", "Part of the Moon enters the Earth’s shadow."],
  look: ["Bakış", "Look From"], space: ["Uzaydan", "Space"], top: ["Üstten", "Above"], beside: ["Yandan", "The Side"],
  hint: ["Ay’ı yörüngesinde, boş yeri ise bakışı çevirmek için sürükleyin. Yandan bakınca Ay yörüngesinin eğikliği görülür.", "Drag the Moon around its orbit, or the empty space to look from elsewhere. From the side the tilt of the Moon’s orbit can be seen."],
  note: ["Boyutlar ve uzaklıklar ölçekli değildir; Ay yörüngesinin 5°’lik eğikliği çok büyütülerek çizilmiştir. Yörünge ile sarı çizginin kesiştiği yerler düğüm noktalarıdır. Yörünge daire kabul edilmiş, tarihler gerçek takvime bağlanmamıştır. Tutulmalar gerçekte yalnızca birkaç saat sürer. Ay, Dünya’dan uzaktayken Güneş’i tam örtemez ve halkalı tutulma olur. Evreler kuzey yarım küreden görüldüğü gibidir; güneyde sağ ve sol yer değiştirir. Güneş’e asla korumasız bakmayın.", "Sizes and distances are not to scale, and the 5° tilt of the Moon’s orbit is drawn much larger. Where the orbit crosses the yellow line are its nodes. The orbit is taken as a circle and the days are not tied to the real calendar. Real eclipses last only a few hours. When the Moon is far from the Earth it cannot cover the whole Sun, which gives a ring-shaped eclipse. Phases are drawn as seen from the northern hemisphere; in the south left and right change places. Never look at the Sun without protection."],
};
const fields = settings({ rate: oneOf(1, 3, 10), tilted: flag });
const age = range(0, 29.5, 0.5);
const VIEWS = { space: 0.5, top: 1.5, beside: 0.03 };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 20));
const lookOf = (view) => Object.keys(VIEWS).find((id) => Math.abs(VIEWS[id] - (view?.[1] ?? VIEWS.space)) < 0.12) ?? "";
const main = ["newMoon", "firstQuarter", "fullMoon", "lastQuarter"];
const daysOf = (s, now) => elapsed(s.clock, now, s.rate);
export const def = {
  id: "moonphases",
  words,
  initial: () => ({ clock: started(stopped(3.5), serverNow()), rate: 1, tilted: true, view: null }),
  quiet: ["view", "look"],
  check(saved) {
    const s = { view: null, ...saved };
    return fields.check(s) && goodView(s.view) && goodClock(s.clock) && s.clock.at >= 0 ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const days = daysOf(s, now);
    const month = Math.floor(days / MONTH) * MONTH;
    switch (action) {
      case "start": case "pause": return runs(s, action, now, s.rate);
      case "rate": { const next = fields.put(s, action, value); return next === s || !on(s) ? next : { ...next, clock: started(stopped(days), now) }; }
      case "jump": return names.includes(value) ? { ...s, clock: stopped(month + (names.indexOf(value) * MONTH) / 8) } : s;
      case "view": return goodView(value) ? { ...s, view: value } : s;
      case "look": return Object.hasOwn(VIEWS, value) ? { ...s, view: value === "space" ? null : [0, VIEWS[value], 1, ...home.at] } : s;
      case "age": return age.good(value) ? { ...s, clock: stopped(month + Math.min(value, MONTH - 0.01)) } : s;
      case "next": return { ...s, clock: stopped(nextEclipse(days, s.tilted)) };
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const days = daysOf(s, serverNow());
    const name = nameOf(phaseAt(days));
    return [
      runButton(w, on(s)), { id: "next", type: "button", label: w("next"), icon: PiMoonStarsBold },
      { id: "jump", type: "choice", label: w("jump"), value: main.includes(name) ? name : "", options: main.map((id) => ({ id, label: w(id) })) },
      { id: "age", type: "step", label: w("age"), value: clamp(Math.round(mod(days, MONTH) * 2) / 2, 0, 29.5), min: 0, max: 29.5, step: 0.5 },
      { id: "look", type: "choice", label: w("look"), value: lookOf(s.view), options: Object.keys(VIEWS).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["tilted", "rate"]),
    ];
  },
};

const make = async (stage, THREE) => (await import("./moonphases3d")).default(stage, THREE);
make.warm = () => import("./moonphases3d");
const home = { at: [0.1, 0.05, 0], far: 10.8, turn: 0, tilt: VIEWS.space, wide: 1.9 };

export default function Moonphases() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  useRedraw(on(s));
  const days = daysOf(s, serverNow());
  const phase = phaseAt(days);
  const name = nameOf(phase);
  const { kind, off, height: then } = eclipseNow(days, s.tilted);
  const height = heightAt(days, s.tilted);
  const hand = useRef(null);
  const live = !tool.watching, running = on(s);
  const data = useMemo(() => ({
    read: () => { const d = daysOf(s, serverNow()), at = phaseAt(d); return { phase: at, height: heightAt(d, s.tilted), heightOf: (deg) => heightAt(d, s.tilted, deg), kind: eclipseNow(d, s.tilted).kind }; },
    names: { moon: w("moon"), earth: w("earth") }, tilted: s.tilted, free: live, running, hand,
  }), [s, live, running, tool.lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const drag = (what, point) => { const turn = hand.current?.(point); if (Number.isFinite(turn)) act("age", clamp(Math.round((mod(turn - 180, 360) / 360) * MONTH * 2) / 2, 0, 29.5)); };
  const miss = !kind && Math.abs(off) < WINDOW;
  const text = kind ? `${kind}Text` : miss ? (name === "fullMoon" ? "missFull" : "missNew") : "phaseText";
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  return (
    <Lab tool={tool} drag={{ x: { id: "age", wrap: true } }} without={["jump"]} more={["age", "rate"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(kind ?? name)}</b><span>{w(text)}</span></p>
      <div className="lab-sky">
        <Scene make={make} data={data} home={home} view={s.view} onView={live ? (view) => act("view", view) : undefined} onDrag={live ? drag : undefined} tall={0.5} label={`${w("moon")}: ${w(kind ?? name)}`}
          flat={<Suspense fallback={null}><Flat s={s} act={act} w={w} live={live} days={days} phase={phase} name={name} kind={kind} off={off} then={then} height={height} /></Suspense>}>
          <span className="lab-sky-note" data-side="start">{w("sunlight")} →</span>
          <div className="lab-sky-inset"><MoonDisc phase={phase} kind={kind} off={off} height={then} /><span>{w("seen")}</span></div>
        </Scene>
      </div>
      <div className="lab-sky-strip" role="group" aria-label={w("jump")}>
        {names.map((id, n) => <button key={id} type="button" aria-pressed={id === name} disabled={!live} onClick={() => act("jump", id)}><svg viewBox="-20 -20 40 40" aria-hidden="true"><MoonFace r={17} phase={n * 45} /></svg>{w(id)}</button>)}
      </div>
      <Facts items={[{ label: w("phase"), value: w(name) }, { label: w("lit"), value: percent.format(litPart(phase)) }, { label: w("height"), value: `${number(height)}°` }, { label: w("wait"), value: w("days", { n: number(kind ? 0 : nextEclipse(days, s.tilted) - days, 0) }) }]} />
    </Lab>
  );
}
