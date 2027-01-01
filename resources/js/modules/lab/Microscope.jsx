/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { memo, useRef } from "react";
import { PiCrosshairBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { blurOf, glareOf, lenses, REACH, samples, seeded, sharpAt } from "./microscope.logic";
import { clamp, flag, oneOf, range, settings } from "./science.logic";
import { Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  sample: ["Örnek", "Sample"], onion: ["Soğan Zarı", "Onion Skin"], cheek: ["Yanak İçi Hücreleri", "Cheek Cells"], blood: ["Kan Yayması", "Blood Smear"], leaf: ["Yaprak Alt Yüzeyi", "Underside Of A Leaf"], pond: ["Gölet Suyu", "Pond Water"],
  lens: ["Toplam Büyütme", "Total Magnification"], focus: ["Netlik Ayarı", "Focus"], light: ["Işık (%)", "Light (%)"], sharpen: ["Netle", "Sharpen"], ruler: ["Oküler Ölçeği", "Eyepiece Scale"],
  onionText: ["İyotla boyanmış bitki hücreleri: duvarlı, uzun ve düzenli dizilidir. Yeşil değildir, çünkü soğan toprak altındadır ve kloroplastı yoktur.", "Plant cells stained with iodine: long, with walls, in neat rows. Not green, because an onion grows underground and has no chloroplasts."],
  cheekText: ["Metilen mavisiyle boyanmış hayvan hücreleri: duvarı yoktur, biçimi düzensizdir, koyu nokta çekirdektir.", "Animal cells stained with methylene blue: no wall, irregular in shape; the dark dot is the nucleus."],
  bloodText: ["Alyuvarlar ortası soluk diskler gibidir ve çekirdeksizdir. Mor çekirdekli büyük hücreler akyuvar, küçük parçalar trombosittir.", "Red cells look like discs with a pale middle and have no nucleus. Large cells with a purple nucleus are white cells; the small bits are platelets."],
  leafText: ["Fasulye biçimli iki bekçi hücre bir gözenek (stoma) oluşturur; gaz alışverişi ve terleme buradan olur.", "Two bean-shaped guard cells form a pore (stoma), through which gases and water vapour pass."],
  pondText: ["Terliksi hayvan (paramesyum), amip, öglena ve sarmal kloroplastlı su yosunu (spirogira) görülebilir.", "You may find paramecium, amoeba, euglena and the green thread of spirogyra with its spiral chloroplast."],
  field: ["Görüş Alanı Çapı", "Width Of The View"], division: ["Bir Küçük Bölme", "One Small Division"], size: ["Hücre Boyu", "Size Of A Cell"], sizePond: ["Canlıların Boyu", "Size Of The Organisms"], guard: ["Bekçi Hücre Boyu", "Size Of A Guard Cell"],
  blurred: ["Görüntü bulanık: netliği ayarlayın.", "Blurred: adjust the focus."], dark: ["Görüntü karanlık: ışığı artırın.", "Too dark: turn up the light."], bright: ["Işık fazla: biraz kısın.", "Too bright: turn the light down."], clear: ["Görüntü net.", "The picture is sharp."],
  scene: ["Mikroskopta {name}, {n} kat büyütme", "{name} under the microscope, {n} times"], move: ["Lamı hareket ettir", "Move the slide"],
  hint: ["Görüntüyü sürükleyerek lamı gezdirin. Küçük büyütmeyle başlayıp yeri bulun, sonra büyütün.", "Drag the picture to move the slide. Start at a low magnification, find a place, then go higher."],
  note: ["Bunlar gerçek mikroskop fotoğrafı değil, şematik çizimlerdir; hücre boyları gerçeğe yakındır, canlılar hareket etmez ve örnek kendini yineler. Gerçek mikroskopta görüntü ters döner: lam sağa gidince görüntü sola kayar. Büyütme arttıkça görüş alanı daralır, daha çok ışık ve daha ince netlik ayarı gerekir. Bakteriler için genellikle 1000 kat büyütme gerekir. Kan örneği sınıfta alınmaz; hazır preparat kullanılır.", "These are schematic drawings, not real micrographs; cell sizes are close to real, the organisms do not move and the sample repeats itself. In a real microscope the picture is upside down: move the slide right and it goes left. At higher magnification the view is smaller and needs more light and finer focusing. Bacteria usually need 1000 times. Do not take blood in class; use prepared slides."],
};
const place = range(-REACH, REACH);
const fields = settings({ sample: oneOf(...Object.keys(samples)), lens: oneOf(40, 100, 400), focus: range(0, 100), light: range(5, 100, 5), ruler: flag, x: place, y: place });
export const def = {
  id: "microscope",
  words,
  initial: () => ({ sample: "onion", lens: 100, focus: 50, light: 50, ruler: false, x: 0, y: 0 }),
  check: (s) => (fields.check(s) ? s : null),
  reduce(s, action, value) {
    if (action === "sharpen") return fields.put(fields.put(s, "focus", sharpAt(s.sample, s.lens)), "light", lenses[s.lens].light);
    if (action === "move") return fields.put(fields.put(s, "x", value?.x), "y", value?.y);
    if (action === "x" || action === "y") return s;
    return fields.put(s, action, value);
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["lens"], { lens: (id) => `${id}×` }), { id: "sharpen", type: "button", label: w("sharpen"), icon: PiCrosshairBold }, ...fields.controls(s, w, ["ruler", "sample", "focus", "light"]),
  ],
};

// --- The samples, in µm, as a tile that repeats -----------------------------
const made = (count, draw, seed) => { const random = seeded(seed); return Array.from({ length: count }, (_, n) => draw(random, n)); };
// Whatever crosses the edge of a tile comes in again on the other side.
const Wrapped = ({ x, y, r, wide, high, children }) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => [x + i * wide, y + j * high])).filter(([a, b]) => a > -r && a < wide + r && b > -r && b < high + r).map(([a, b]) => <g key={`${a} ${b}`} transform={`translate(${a} ${b})`}>{children}</g>);
const blob = (random, r, points, rough) => {
  const p = Array.from({ length: points }, (_, n) => { const a = (n / points) * 2 * Math.PI; const d = r * (1 - rough * random()); return [d * Math.cos(a), d * Math.sin(a)]; });
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  return `M${mid(p.at(-1), p[0])}${p.map((one, n) => `Q${one[0].toFixed(1)} ${one[1].toFixed(1)} ${mid(one, p[(n + 1) % points])}`).join("")}Z`;
};
const tiles = {
  onion: { wide: 1200, high: 560, ground: "#fbf3d0", draw: () => made(8, (random, row) => {
    const shift = random() * 200;
    const cuts = Array.from({ length: 4 }, (_, n) => shift + n * 300 + random() * 70);
    return <g key={row} transform={`translate(0 ${row * 70})`}><path d="M0 0Q150 7 300 0T600 0T900 0T1200 0" fill="none" stroke="#a16207" strokeWidth="5" />{cuts.map((x, n) => <Wrapped key={n} x={x} y={0} r={300} wide={1200} high={9999}><path d="M0 0L14 35L0 70" fill="none" stroke="#a16207" strokeWidth="5" /><g transform={`translate(${60 + random() * 160} ${22 + random() * 26})`}><ellipse rx="13" ry="10" fill="#d97706" stroke="#92400e" strokeWidth="2" /><circle cx="3" cy="-1" r="3" fill="#78350f" /></g></Wrapped>)}</g>;
  }, 5) },
  cheek: { wide: 620, high: 620, ground: "#eef6fb", draw: () => made(26, (random, n) => {
    const shape = blob(random, 40, 9, 0.35);
    const spots = made(9, (r, k) => <circle key={k} cx={r() * 44 - 22} cy={r() * 44 - 22} r="1.3" fill="#3b82f6" opacity=".6" />, n + 50);
    return <Wrapped key={n} x={(n % 5) * 124 + random() * 90} y={Math.floor(n / 5) * 104 + random() * 60} r={45} wide={620} high={620}><path d={shape} fill="#93c5fd" fillOpacity=".5" stroke="#3b82f6" strokeWidth="1.6" />{spots}<ellipse cx={random() * 12 - 6} cy={random() * 12 - 6} rx="6" ry="5" fill="#1e3a8a" /></Wrapped>;
  }, 11) },
  blood: { wide: 180, high: 180, ground: "#fff7f2", draw: () => [
    ...made(324, (random, n) => { const [x, y] = [(n % 18) * 10 + random() * 4.5, Math.floor(n / 18) * 10 + random() * 4.5]; return random() < 0.2 ? null : <Wrapped key={n} x={x} y={y} r={5} wide={180} high={180}><circle r="3.8" fill="#ee8b84" stroke="#d9655f" strokeWidth=".4" /><circle r="1.5" fill="#f9cdc8" /></Wrapped>; }, 3),
    ...[[52, 64, 0], [132, 140, 1]].map(([x, y, kind]) => <g key={`w${x}`} transform={`translate(${x} ${y})`}><circle r={kind ? 7.5 : 6.2} fill="#e9ddf7" stroke="#b89ad8" strokeWidth=".5" />{kind ? <path d="M-4 -2a2.6 2.6 0 0 1 4 -2a2.6 2.6 0 0 1 4 2a2.6 2.6 0 0 1 -3 4a3 3 0 0 1 -5 -4z" fill="#6b21a8" /> : <circle r="4.9" fill="#6b21a8" />}</g>),
    ...made(14, (random, n) => <circle key={`p${n}`} cx={random() * 176 + 2} cy={random() * 176 + 2} r="1.2" fill="#a855f7" />, 8),
  ] },
  leaf: { wide: 360, high: 360, ground: "#d3ecbd", draw: () => {
    // Cells like the pieces of a jigsaw: waved walls on a grid that is not quite straight.
    const random = seeded(21);
    const wave = (x1, y1, x2, y2) => { const [dx, dy] = [(x2 - x1) / 6, (y2 - y1) / 6]; return `M${x1} ${y1}${Array.from({ length: 6 }, (_, n) => `q${dx / 2 - dy * (n % 2 ? 1 : -1)} ${dy / 2 + dx * (n % 2 ? 1 : -1)} ${dx} ${dy}`).join("")}`; };
    const at = Array.from({ length: 6 }, () => Array.from({ length: 6 }, () => [random() * 34, random() * 34]));
    const p = (i, j) => [i * 60 + at[j % 6][i % 6][0], j * 60 + at[j % 6][i % 6][1]];
    const walls = [];
    for (let j = -1; j < 7; j += 1) for (let i = -1; i < 7; i += 1) {
      const q = (a, b) => { const [x, y] = p((a + 6) % 6, (b + 6) % 6); return [x + (Math.floor(a / 6)) * 360, y + Math.floor(b / 6) * 360]; };
      walls.push(wave(...q(i, j), ...q(i + 1, j)), wave(...q(i, j), ...q(i, j + 1)));
    }
    return <><path d={walls.join("")} fill="none" stroke="#4d7c0f" strokeWidth="2.2" />{[[70, 86, 20], [212, 62, -35], [310, 190, 70], [150, 214, 5], [262, 312, -60], [66, 312, 40]].map(([x, y, turn]) => <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse rx="17" ry="13" fill="#d3ecbd" stroke="#4d7c0f" strokeWidth="1.6" />{[1, -1].map((side) => <g key={side} transform={`scale(1 ${side})`}><path d="M-15 0C-13 -13 13 -13 15 0C8 -5 -8 -5 -15 0Z" fill="#65a30d" stroke="#365314" strokeWidth="1.3" />{[-8, -3, 3, 8].map((dx) => <circle key={dx} cx={dx} cy={-6.4 + Math.abs(dx) * 0.12} r="1.5" fill="#14532d" />)}</g>)}<path d="M-9 0Q0 -4.5 9 0Q0 4.5 -9 0Z" fill="#1a2e05" /></g>)}</>;
  } },
  pond: { wide: 1500, high: 1500, ground: "#eaf5ee", draw: () => <>
    {/* spirogyra */}
    {[[260, 16], [1120, -9]].map(([y, turn]) => <g key={y} transform={`translate(0 ${y})`}><path d={`M0 0Q375 ${turn * 5} 750 0T1500 0`} fill="none" stroke="#4d7c0f" strokeWidth="44" /><path d={`M0 0Q375 ${turn * 5} 750 0T1500 0`} fill="none" stroke="#e3f3cf" strokeWidth="39" />{Array.from({ length: 15 }, (_, n) => { const t = ((n * 100) % 750) / 750; const sag = 2 * t * (1 - t) * turn * 5 * (n * 100 < 750 ? 1 : -1); return <g key={n} transform={`translate(${n * 100} ${sag})`}><path d="M0 -20V20" stroke="#4d7c0f" strokeWidth="3" /><path d="M3 -15L20 15L37 -15L54 15L71 -15L88 15L98 -4" fill="none" stroke="#16a34a" strokeWidth="6" strokeLinejoin="round" /></g>; })}</g>)}
    {/* paramecium */}
    {[[420, 560, 24], [1180, 720, -38], [140, 900, 80], [800, 90, 10]].map(([x, y, turn]) => <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M-105 0C-100 -30 -30 -38 40 -32C90 -28 108 -12 105 2C100 24 50 34 -10 32C-70 30 -102 22 -105 0Z" fill="#cfe3ea" stroke="#64748b" strokeWidth="9" strokeDasharray="1.6 3.4" /><path d="M-105 0C-100 -30 -30 -38 40 -32C90 -28 108 -12 105 2C100 24 50 34 -10 32C-70 30 -102 22 -105 0Z" fill="#d6e7ee" stroke="#475569" strokeWidth="2.5" /><path d="M-60 -24Q-20 -10 4 8" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" /><ellipse cx="26" cy="2" rx="20" ry="11" fill="#7c93a6" /><g fill="#fff" stroke="#64748b" strokeWidth="1.5"><circle cx="-76" cy="4" r="9" /><circle cx="76" cy="0" r="9" /></g><g fill="#84a063">{[[-34, 14], [-12, 20], [52, 18], [50, -18]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="5.5" />)}</g></g>)}
    {/* amoeba */}
    {[[760, 480, 0], [420, 1330, 120]].map(([x, y, turn]) => <g key={x} transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M-60 -40C-90 -90 -50 -120 -30 -70C0 -60 20 -80 60 -110C90 -120 90 -80 60 -50C80 -20 130 -30 140 0C140 30 90 20 62 32C70 70 50 110 26 96C10 80 10 60 -14 54C-50 60 -110 70 -120 40C-120 10 -70 10 -60 -40Z" fill="#dbe4d0" stroke="#5b6b4a" strokeWidth="4" /><circle cx="6" cy="-10" r="18" fill="#8b9c77" /><circle cx="-34" cy="22" r="13" fill="#fff" stroke="#5b6b4a" strokeWidth="1.5" /><circle cx="44" cy="10" r="8" fill="#65a30d" /><circle cx="18" cy="38" r="7" fill="#65a30d" /><g fill="#5b6b4a">{made(24, (r, n) => <circle key={n} cx={r() * 90 - 45} cy={r() * 80 - 42} r="2" />, 4)}</g></g>)}
    {/* euglena */}
    {[[600, 760, 30], [680, 830, 110], [980, 540, -20], [980, 980, 60], [230, 440, 140], [1300, 380, 15], [640, 1260, -50], [1330, 1290, 80], [860, 690, 200]].map(([x, y, turn]) => <g key={x + y} transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M28 0q10 -8 18 0t18 0" fill="none" stroke="#3f6212" strokeWidth="1.5" /><path d="M-32 0Q-10 -11 16 -9Q28 -6 28 0Q28 6 16 9Q-10 11 -32 0Z" fill="#86c94a" stroke="#3f6212" strokeWidth="1.8" /><circle cx="20" cy="-2" r="2.6" fill="#dc2626" /><circle cx="-2" cy="0" r="4.5" fill="#4d7c0f" /></g>)}
    <g fill="#9ca38a" opacity=".6">{made(70, (r, n) => <circle key={n} cx={r() * 1500} cy={r() * 1500} r={2 + r() * 5} />, 77)}</g>
  </> },
};
const Tile = memo(function Tile({ id }) {
  const { wide, high, ground, draw } = tiles[id];
  return <pattern id={`sc-tile-${id}`} patternUnits="userSpaceOnUse" width={wide} height={high}><rect width={wide} height={high} fill={ground} />{draw()}</pattern>;
});

const R = 190;
function View({ s, tool, act, w }) {
  const k = (2 * R) / lenses[s.lens].field;
  const held = useRef(null);
  const drag = (kind, p) => {
    if (kind === "down") { held.current = { p, x: s.x, y: s.y }; return Math.hypot(p.x - 200, p.y - 200) < R; }
    if (kind === "move") act("move", { x: Math.round(clamp(held.current.x - (p.x - held.current.p.x) / k, -REACH, REACH)), y: Math.round(clamp(held.current.y - (p.y - held.current.p.y) / k, -REACH, REACH)) });
    return undefined;
  };
  const blur = blurOf(s);
  const glare = glareOf(s);
  const step = lenses[s.lens].division * k;
  return (
    <Canvas width={400} height={400} label={w("scene", { name: w(s.sample), n: s.lens })} onPoint={tool.watching ? undefined : drag} style={{ background: "#0b1120" }}>
      <defs><Tile id={s.sample} /><clipPath id="sc-view"><circle cx="200" cy="200" r={R} /></clipPath>{blur > 0.3 && <filter id="sc-blur" filterUnits="userSpaceOnUse" x="-40" y="-40" width="480" height="480"><feGaussianBlur stdDeviation={blur.toFixed(1)} /></filter>}<radialGradient id="sc-rim"><stop offset=".8" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></radialGradient></defs>
      <g clipPath="url(#sc-view)">
        <g filter={blur > 0.3 ? "url(#sc-blur)" : undefined}><g transform={`translate(200 200) scale(${k}) translate(${-s.x} ${-s.y})`}><rect x={s.x - 260 / k} y={s.y - 260 / k} width={520 / k} height={520 / k} fill={`url(#sc-tile-${s.sample})`} /></g></g>
        {glare !== 0 && <rect width="400" height="400" fill={glare < 0 ? "#000" : "#fff"} opacity={Math.abs(glare) * (glare < 0 ? 0.95 : 0.85)} />}
        <circle cx="200" cy="200" r={R} fill="url(#sc-rim)" />
        {s.ruler && <g stroke="#000" strokeWidth="1.2"><path d={`M${200 - 50 * step} 200h${100 * step}`} />{Array.from({ length: 101 }, (_, n) => <path key={n} d={`M${200 + (n - 50) * step} 200v${n % 10 ? (n % 5 ? -7 : -11) : -16}`} />)}{Array.from({ length: 6 }, (_, n) => <text key={n} x={200 + (n * 20 - 50) * step} y="176" fontSize="13" textAnchor="middle" stroke="none" style={{ fill: "#000", fontWeight: 700 }}>{n * 20}</text>)}</g>}
      </g>
      <circle cx="200" cy="200" r={R} fill="none" stroke="#334155" strokeWidth="4" />
      {!tool.watching && <Handle x={200} y={200} label={w("move")} onKey={(dx, dy) => act("move", { x: s.x + (dx * 20) / k, y: s.y + (dy * 20) / k })}><circle r="5" fill="transparent" /></Handle>}
      <T x="390" y="24" anchor="end" size="m" color="#fff">{`${s.lens}×`}</T>
    </Canvas>
  );
}

export default function Microscope() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const { field, division } = lenses[s.lens];
  const glare = glareOf(s);
  const sharp = blurOf(s) < 1.6;
  const state = !sharp ? "blurred" : glare < -0.35 ? "dark" : glare > 0.3 ? "bright" : "clear";
  const [from, to] = samples[s.sample].size;
  return (
    <Lab tool={tool} hint={w("hint")} note={w("note")}>
      <div className="lab-sc-split" style={{ "--side": "17rem" }}>
        <View s={s} tool={tool} act={act} w={w} />
        <div className="lab-sc-side">
          <div className="lab-sc-card"><h3>{w(s.sample)}</h3><p>{w(`${s.sample}Text`)}</p></div>
          <p className="lab-sc-say" role="status" data-tone={state === "clear" ? "good" : "bad"}><span>{w(state)}</span></p>
          <Facts items={[{ label: w("field"), value: field < 1000 ? `${field} µm` : `${number(field / 1000)} mm` }, s.ruler ? { label: w("division"), value: `${number(division)} µm` } : { label: w({ pond: "sizePond", leaf: "guard" }[s.sample] ?? "size"), value: `${from}–${to} µm` }]} />
        </div>
      </div>
    </Lab>
  );
}
