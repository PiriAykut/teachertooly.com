/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiMinusCircleBold, PiPlayBold, PiPlusCircleBold, PiTrashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { Say, useIds } from "./chemParts";
import { equals, fieldAt, fieldLines, flight, HEIGHT, layouts, MOST, SIZE, WIDTH } from "./electricfield.logic";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, started, stopped, within } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  layout: ["Düzen", "Layout"], dipole: ["Zıt Yükler", "Opposite Charges"], single: ["Tek Yük", "One Charge"], same: ["Aynı İşaretli", "Equal Charges"], uneven: ["Farklı Büyüklükte", "Unequal Charges"], plates: ["Paralel Levhalar", "Parallel Plates"], own: ["Kendi Düzenim", "My Own"],
  plus: ["Artı Yük Ekle", "Add A Positive"], minus: ["Eksi Yük Ekle", "Add A Negative"], remove: ["Seçileni Sil", "Delete Selected"], q: ["Seçili Yük (nC)", "Selected Charge (nC)"],
  lines: ["Alan Çizgileri", "Field Lines"], colours: ["Potansiyel Renkleri", "Potential Colours"], equal: ["Eş Potansiyel", "Equipotentials"], arrows: ["Alan Vektörleri", "Field Vectors"], test: ["Deneme Yükü", "Test Charge"], tp: ["+1 nC", "+1 nC"], tn: ["−1 nC", "−1 nC"], drop: ["Deneme Yükünü Bırak", "Release The Test Charge"], back: ["Başa Al", "Put It Back"],
  E: ["Elektrik Alan (E)", "Electric Field (E)"], F: ["Kuvvet (F = q·E)", "Force (F = q·E)"], V: ["Potansiyel (V)", "Potential (V)"], U: ["Potansiyel Enerji (q·V)", "Potential Energy (q·V)"], speed: ["Hız", "Speed"],
  plusText: ["Artı deneme yüküne alan yönünde kuvvet etki eder: artıdan eksiye.", "A positive test charge is pushed along the field: from plus to minus."], minusText: ["Eksi deneme yüküne alana zıt yönde kuvvet etki eder.", "A negative test charge is pushed against the field."], zero: ["Alan Sıfır", "No Field Here"], zeroText: ["Bu noktada yüklerin etkileri birbirini götürür.", "At this point the charges cancel each other."],
  head: ["Kuvvet Ve Alan", "Force And Field"], even: ["Düzgün Alan", "Uniform Field"], evenText: ["Levhaların arasında çizgiler paralel ve eşit aralıklıdır: alan ortada hemen hemen her yerde aynıdır.", "Between the plates the lines are parallel and evenly spaced: in the middle the field is almost the same everywhere."],
  charge: ["{n}. yük: {q} nC", "Charge {n}: {q} nC"], probe: ["Deneme yükü", "Test charge"], scene: ["Yükler, aralarındaki alan çizgileri ve deneme yükü", "Charges, the field lines between them and a test charge"], ruler: ["10 cm", "10 cm"],
  hint: ["Yükleri ve yeşil deneme yükünü sürükleyin. Çizgiler sıklaştıkça alan güçlenir.", "Drag the charges and the green test charge. Where the lines are closer together, the field is stronger."],
  note: ["E = k·q / r², V = k·q / r, k = 8,99·10⁹ N·m²/C². Çizgi sayısı yük miktarıyla orantılıdır; çizgiler düzlemde çizildiği için sıklık alanın büyüklüğünü yaklaşık gösterir. Çizgiler artı yükten çıkar, eksi yükte biter ya da sonsuza gider, hiç kesişmez. Kuvvet oku, çok farklı büyüklükler sığsın diye logaritmik ölçeklidir. Bırakılan deneme yükünün kütlesi 1 mg alınır, yerçekimi ve sürtünme yok sayılır, hareket 5 kat yavaş gösterilir; deneme yükünün öteki yükleri etkilemediği kabul edilir.", "E = k·q / r², V = k·q / r, k = 8.99·10⁹ N·m²/C². The number of lines is proportional to the charge; drawn in a plane, their density shows the strength only roughly. Lines leave positive charges, end on negative ones or run to infinity, and never cross. The force arrow has a logarithmic scale so that very different sizes fit. The released test charge has a mass of 1 mg, without gravity or friction, shown 5 times slower; it is taken not to disturb the other charges."],
};
const fields = settings({ lines: flag, colours: flag, equal: flag, arrows: flag, test: oneOf("tp", "tn") });
const place = (p) => ({ x: Math.round(clamp(p.x, 20, WIDTH - 20)), y: Math.round(clamp(p.y, 20, HEIGHT - 20)) });
const goodPlace = (p) => within(p.x, 20, WIDTH - 20) && within(p.y, 20, HEIGHT - 20);
const charge = range(-8, 8);
const index = (value, length) => Number.isInteger(value) && value >= 0 && value < length;
export const def = {
  id: "electricfield",
  words,
  quiet: ["pick"],
  initial: () => ({ charges: layouts.dipole, layout: "dipole", pick: 0, probe: { x: 330, y: 105 }, test: "tp", lines: true, colours: true, equal: false, arrows: false, drop: null }),
  check: (s) => (fields.check(s) && Array.isArray(s.charges) && s.charges.length <= MOST && s.charges.every((one) => charge.good(one.q) && goodPlace(one)) && (s.layout === "own" || Object.hasOwn(layouts, s.layout)) && (s.pick === null || index(s.pick, s.charges.length)) && goodPlace(s.probe) && (s.drop === null || goodClock(s.drop)) ? s : null),
  reduce(s, action, value) {
    const own = (charges, pick = s.pick) => ({ ...s, charges, pick, layout: "own", drop: null });
    switch (action) {
      case "layout": return Object.hasOwn(layouts, value) && value !== s.layout ? { ...s, layout: value, charges: layouts[value], pick: null, drop: null, probe: value === "plates" ? { x: 360, y: 150 } : s.probe } : s;
      case "plus": case "minus": {
        if (s.charges.length >= MOST) return s;
        // Somewhere free.
        const spots = Array.from({ length: 24 }, (_, n) => ({ x: 120 + (n % 6) * 96, y: 210 + [0, -110, 110, -60][Math.floor(n / 6)] }));
        const free = spots.find((at) => s.charges.every((one) => Math.hypot(one.x - at.x, one.y - at.y) > 60)) ?? spots[0];
        return own([...s.charges, { q: action === "plus" ? 4 : -4, ...free }], s.charges.length);
      }
      case "remove": return s.pick === null ? s : own(s.charges.filter((_, n) => n !== s.pick), null);
      case "pick": return (value === null || index(value, s.charges.length)) && value !== s.pick ? { ...s, pick: value } : s;
      case "q": { const one = s.charges[s.pick]; const q = one && charge.fit(Math.round(value), one.q); return !one || q === one.q ? s : own(s.charges.map((old, n) => (n === s.pick ? { ...old, q } : old))); }
      case "move": { if (!index(value?.n, s.charges.length) || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return s; return own(s.charges.map((old, n) => (n === value.n ? { ...old, ...place(value) } : old)), value.n); }
      case "probe": return Number.isFinite(value?.x) && Number.isFinite(value?.y) ? { ...s, probe: place(value), drop: null } : s;
      case "drop": return { ...s, drop: started(stopped(0), serverNow()) };
      case "back": return s.drop ? { ...s, drop: null } : s;
      default: { const next = fields.put(s, action, value); return next !== s && action === "test" ? { ...next, drop: null } : next; }
    }
  },
  controls: (s, w) => [
    { id: "layout", type: "choice", label: w("layout"), value: s.layout, options: [...Object.keys(layouts), ...(s.layout === "own" ? ["own"] : [])].map((id) => ({ id, label: w(id) })) },
    s.drop ? { id: "back", type: "button", label: w("back"), icon: PiArrowCounterClockwiseBold, main: true } : { id: "drop", type: "button", label: w("drop"), icon: PiPlayBold, main: true, disabled: !s.charges.length },
    { id: "plus", type: "button", label: w("plus"), icon: PiPlusCircleBold, disabled: s.charges.length >= MOST }, { id: "minus", type: "button", label: w("minus"), icon: PiMinusCircleBold, disabled: s.charges.length >= MOST },
    { id: "remove", type: "button", label: w("remove"), icon: PiTrashBold, disabled: s.pick === null },
    s.pick !== null && { id: "q", type: "step", label: w("q"), value: s.charges[s.pick].q, min: -8, max: 8, step: 1 },
    ...fields.controls(s, w, ["test", "lines", "colours", "equal", "arrows"]),
  ].filter(Boolean),
};

const RATE = 0.2, DT = 0.002;
// The potential as colours: red above zero, blue below.
function useColours(charges, on) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!on) return;
    const [w, h] = [144, 84];
    const sheet = document.createElement("canvas");
    sheet.width = w; sheet.height = h;
    const pen = sheet.getContext("2d"), data = pen.createImageData(w, h);
    for (let y = 0, k = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, k += 4) {
      const { V } = fieldAt(charges, ((x + 0.5) * WIDTH) / w, ((y + 0.5) * HEIGHT) / h);
      const u = 1 - Math.exp(-Math.abs(V) / 320), to = V > 0 ? [248, 113, 113] : [96, 165, 250];
      for (let c = 0; c < 3; c += 1) data.data[k + c] = 250 + (to[c] - 250) * u;
      data.data[k + 3] = 255;
    }
    pen.putImageData(data, 0, 0);
    setUrl(sheet.toDataURL());
  }, [charges, on]);
  return on ? url : null;
}
const text = (points) => points.map(([x, y], n) => `${n ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
// Arrow heads on a line, about every 130 units, pointing along it.
function heads(points) {
  const out = [];
  let far = 70;
  for (let n = 1; n < points.length; n += 1) {
    const [[a, b], [x, y]] = [points[n - 1], points[n]];
    far += Math.hypot(x - a, y - b);
    if (far > 135 && x > 0 && x < WIDTH && y > 0 && y < HEIGHT) { out.push([x, y, (Math.atan2(y - b, x - a) * 180) / Math.PI]); far = 0; }
  }
  return out;
}

export default function Electricfield() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const { charges } = s;
  const held = useRef(null);
  const url = useColours(charges, s.colours);
  const lines = useMemo(() => (s.lines ? fieldLines(charges) : []), [charges, s.lines]);
  const levels = useMemo(() => (s.equal ? equals(charges) : []), [charges, s.equal]);
  const q = s.test === "tp" ? 1 : -1;
  const way = useMemo(() => (s.drop ? flight(charges, { ...s.probe, q }, DT) : null), [s.drop, charges, s.probe, q]);
  const step = way ? Math.min(way.length - 1, Math.floor(elapsed(s.drop, serverNow(), RATE) / DT)) : 0;
  useRedraw(way !== null && step < way.length - 1);
  const spot = way ? way[step] : { ...s.probe, v: 0 };
  const at = fieldAt(charges, spot.x, spot.y);
  const long = at.E > 0.5 ? 22 + 30 * Math.log10(1 + at.E / 150) : 0;
  const [ux, uy] = at.E > 0 ? [(at.ex / at.E) * q, (at.ey / at.E) * q] : [0, 0];
  const point = (kind, p) => {
    if (kind === "down") {
      const near = [[Math.hypot(spot.x - p.x, spot.y - p.y) - 6, "probe"], ...charges.map((one, n) => [Math.hypot(one.x - p.x, one.y - p.y), n])].sort((a, b) => a[0] - b[0])[0];
      held.current = near[0] < 34 ? near[1] : null;
      if (held.current === null) { act("pick", null); return false; }
      if (held.current !== "probe") act("pick", held.current);
      return true;
    }
    if (kind === "up") { held.current = null; return undefined; }
    if (held.current === "probe") act("probe", p);
    else if (held.current !== null) act("move", { n: held.current, ...p });
    return undefined;
  };
  const signed = (value, digits) => number(value, digits).replace("-", "−");
  const zero = at.E < 40;
  const head = zero ? "zero" : s.layout === "plates" && !s.drop ? "even" : "head";
  return (
    <Lab tool={tool} drag={{ y: "q" }} more={["equal", "arrows"]} hint={w("hint")} note={w("note")}>
      <Say head={w(head)}>{w(head === "head" ? (q > 0 ? "plusText" : "minusText") : `${head}Text`)}</Say>
      <Canvas width={WIDTH} height={HEIGHT} label={w("scene")} onPoint={tool.watching ? undefined : point}>
        <defs>
          <clipPath id={id("clip")}><rect width={WIDTH} height={HEIGHT} rx="14" /></clipPath>
          {[["plus", "#fca5a5", "#dc2626", "#991b1b"], ["minus", "#93c5fd", "#2563eb", "#1e3a8a"], ["zero", "#e2e8f0", "#94a3b8", "#64748b"], ["test", "#bbf7d0", "#16a34a", "#14532d"]].map(([key, a, b, c]) => <radialGradient key={key} id={id(key)} cx=".35" cy=".3" r=".85"><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></radialGradient>)}
        </defs>
        <g clipPath={`url(#${id("clip")})`}>
          <rect width={WIDTH} height={HEIGHT} fill="#fafbfd" />
          {url && <image href={url} width={WIDTH} height={HEIGHT} preserveAspectRatio="none" />}
          {levels.map(({ level, pieces }) => <path key={level} d={pieces.map(([a, b, c, d]) => `M${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${d.toFixed(1)}`).join("")} fill="none" stroke={level > 0 ? "#b45309" : level < 0 ? "#6d28d9" : "#334155"} strokeWidth="1.800" strokeDasharray="7 5" />)}
          {lines.map((points, n) => <g key={n}><path d={text(points)} fill="none" stroke="#334155" strokeWidth="1.900" opacity=".72" />{heads(points).map(([x, y, turn], k) => <path key={k} d="M6 0L-5 -5L-2.500 0L-5 5Z" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`} fill="#1e293b" />)}</g>)}
          {s.arrows && charges.length > 0 && Array.from({ length: 84 }, (_, n) => {
            const [x, y] = [30 + (n % 12) * 60, 30 + Math.floor(n / 12) * 60], f = fieldAt(charges, x, y);
            if (f.E < 1 || charges.some((one) => Math.hypot(one.x - x, one.y - y) < SIZE + 12)) return null;
            const size = clamp(5 * Math.log10(1 + f.E / 30), 3, 15);
            return <Arrow key={n} x1={x - (f.ex / f.E) * size} y1={y - (f.ey / f.E) * size} x2={x + (f.ex / f.E) * size} y2={y + (f.ey / f.E) * size} color="#0f766e" width={2.6} head={9} />;
          })}
          {way && <path d={text(way.slice(0, step + 1).filter((_, n) => n % 3 === 0 || n === step).map((p) => [p.x, p.y]))} fill="none" stroke="#15803d" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 8" />}
          {charges.map((one, n) => (
            <Handle key={n} x={one.x} y={one.y} label={w("charge", { n: n + 1, q: one.q })} onPress={() => act("pick", n)} onKey={tool.watching ? undefined : (dx, dy) => act("move", { n, x: one.x + dx * 10, y: one.y + dy * 10 })}>
              {n === s.pick && !tool.watching && <circle r={SIZE + 8} fill="none" stroke="#f59e0b" strokeWidth="4" />}
              <circle r={SIZE + 1} cx="2" cy="3" fill="#0f172a" opacity=".22" /><circle r={SIZE} fill={`url(#${id(one.q > 0 ? "plus" : one.q < 0 ? "minus" : "zero")})`} />
              <path d={one.q > 0 ? "M-8 0h16M0 -8v16" : one.q < 0 ? "M-8 0h16" : ""} stroke="#fff" strokeWidth="4" strokeLinecap="round" />
              <T y={SIZE + 19} size="s" halo>{`${signed(one.q, 0)} nC`}</T>
            </Handle>
          ))}
          {long > 0 && <Arrow x1={spot.x} y1={spot.y} x2={spot.x + ux * long} y2={spot.y + uy * long} color="#15803d" width={6} head={16} />}
          {long > 0 && <T x={spot.x + ux * (long + 15)} y={spot.y + uy * (long + 15) + 6} color="#14532d" halo size="l">F</T>}
          <Handle x={spot.x} y={spot.y} label={w("probe")} onKey={tool.watching ? undefined : (dx, dy) => act("probe", { x: s.probe.x + dx * 10, y: s.probe.y + dy * 10 })}>
            <circle r="12" fill={`url(#${id("test")})`} stroke="#fff" strokeWidth="2.500" /><path d={q > 0 ? "M-5 0h10M0 -5v10" : "M-5 0h10"} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          </Handle>
          <path d={`M${WIDTH - 120} ${HEIGHT - 18}v-7M${WIDTH - 120} ${HEIGHT - 21}h100M${WIDTH - 20} ${HEIGHT - 18}v-7`} stroke="#334155" strokeWidth="2.500" fill="none" /><T x={WIDTH - 70} y={HEIGHT - 29} size="s" halo>{w("ruler")}</T>
        </g>
      </Canvas>
      <Facts items={[{ label: w("F"), value: `${number(at.E / 1000, 2)} µN`, color: "#15803d" }, { label: w("E"), value: `${number(at.E, 0)} N/C` }, { label: w("V"), value: `${signed(at.V, 0)} V`, color: at.V > 0 ? "#dc2626" : "#2563eb" }, { label: w("U"), value: `${signed((at.V * q) / 1000, 2)} µJ` }, s.drop && { label: w("speed"), value: `${number(spot.v, 2)} m/s` }]} />
    </Lab>
  );
}
