/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { PiCheckCircleFill, PiTargetBold, PiXBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { filters, ink, nameOf, nearness, targets, things, through } from "./colorlight.logic";
import { oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, Spot, T } from "./scienceParts";

const words = {
  topic: ["Deney", "Experiment"], mix: ["Işıkları Karıştır", "Mix Lights"], objects: ["Filtre Ve Cisimler", "Filters And Objects"], shadows: ["Renkli Gölgeler", "Coloured Shadows"],
  r: ["Kırmızı Işık (%)", "Red Light (%)"], g: ["Yeşil Işık (%)", "Green Light (%)"], b: ["Mavi Işık (%)", "Blue Light (%)"], filter: ["Filtre", "Filter"], thing: ["Cisim", "Object"], wall: ["Duvara Uzaklık", "Distance From The Wall"],
  all: ["Üçünü De Aç", "All Three On"], aim: ["Hedef Renk Ver", "Give A Target Colour"], endAim: ["Hedefi Kaldır", "Remove The Target"], target: ["Hedef", "Target"], yours: ["Sizin Işığınız", "Your Light"], near: ["Benzerlik", "Likeness"], found: ["Tam Tuttu!", "You Matched It!"],
  none: ["Filtresiz", "No Filter"], tomato: ["Domates", "Tomato"], leaf: ["Yaprak", "Leaf"], banana: ["Muz", "Banana"], ball: ["Mavi Top", "Blue Ball"], shirt: ["Beyaz Tişört", "White T-Shirt"], hat: ["Siyah Şapka", "Black Hat"],
  red: ["Kırmızı", "Red"], green: ["Yeşil", "Green"], blue: ["Mavi", "Blue"], yellow: ["Sarı", "Yellow"], cyan: ["Camgöbeği", "Cyan"], magenta: ["Macenta", "Magenta"], white: ["Beyaz", "White"], grey: ["Gri", "Grey"], black: ["Siyah", "Black"], orange: ["Turuncu", "Orange"], pink: ["Pembe", "Pink"], purple: ["Mor", "Purple"], sky: ["Gök Mavisi", "Sky Blue"],
  seen: ["Ortada Görülen Renk", "Colour In The Middle"], looks: ["Görünen Renk", "Colour It Looks"], lightOn: ["Cisme Gelen Işık", "Light On The Object"], back: ["Göze Yansıyan", "Thrown Back To The Eye"], nothing: ["Yok", "None"],
  mixText: ["Işıklar üst üste gelince parlaklık artar. Kırmızı + yeşil = sarı, yeşil + mavi = camgöbeği, kırmızı + mavi = macenta, üçü birlikte beyazdır.", "Where lights overlap it gets brighter. Red + green = yellow, green + blue = cyan, red + blue = magenta, and all three make white."],
  aimText: ["Hedefteki rengi üç ışığın gücünü ayarlayarak oluşturun.", "Make the target colour by setting how strong each light is."],
  objectText: ["{thing}: gelen ışıktan yansıttığı kısmı görürüz. Gözümüze ulaşan: {back}.", "{thing}: we see the part of the light it throws back. What reaches the eye: {back}."], darkText: ["{thing} bu ışıkta siyah görünür: gelen ışığı yansıtamaz, soğurur.", "{thing} looks black in this light: it throws none of it back but absorbs it."],
  shadowText: ["Her lambanın gölgesine öbür iki ışık ulaşır: kırmızı ışığın gölgesi camgöbeği, yeşilinki macenta, mavininki sarıdır.", "The other two lights still reach the shadow of each lamp: the shadow of red is cyan, of green magenta, of blue yellow."],
  scene: ["Karanlık duvarda üst üste binen kırmızı, yeşil ve mavi ışık", "Red, green and blue light overlapping on a dark wall"], objectScene: ["Beyaz ışık, filtre, cisim ve göz", "White light, a filter, an object and an eye"], shadowScene: ["Üç renkli lambanın önündeki ağacın duvardaki gölgeleri", "Shadows on a wall of a tree in front of three coloured lamps"], whiteLight: ["Beyaz Işık", "White Light"],
  hint: ["Cisimlerden birine dokunarak seçin.", "Tap one of the objects to choose it."],
  note: ["Beyaz ışık aslında bütün renkleri içerir; burada gözün algıladığı üç ana ışık rengiyle (kırmızı, yeşil, mavi) gösterilir. Boyaların karışımı farklıdır: boyalar ışığı soğurur, karıştıkça koyulaşır. Filtreler kusursuz kabul edilir. Ekranın renkleri gerçek lambalarınkinden biraz farklıdır.", "White light really holds all colours; here it is shown by the three the eye is built for (red, green, blue). Paints mix differently: they absorb light and get darker. The filters are taken to be perfect. Colours on a screen differ a little from those of real lamps."],
};
const fields = settings({ topic: oneOf("mix", "objects", "shadows"), r: range(0, 100, 5), g: range(0, 100, 5), b: range(0, 100, 5), filter: oneOf(...Object.keys(filters)), thing: oneOf(...Object.keys(things)), wall: range(1, 5) });
export const def = {
  id: "colorlight",
  words,
  initial: () => ({ topic: "mix", r: 100, g: 100, b: 100, filter: "green", thing: "tomato", wall: 3, aim: null }),
  check: (s) => (fields.check(s) && (s.aim === null || (Number.isInteger(s.aim) && within(s.aim, 0, targets.length - 1))) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "aim": return { ...s, topic: "mix", aim: s.aim === null ? Math.floor(Math.random() * targets.length) : (s.aim + 1 + Math.floor(Math.random() * (targets.length - 1))) % targets.length, r: 0, g: 0, b: 0 };
      case "endAim": return s.aim === null ? s : { ...s, aim: null, r: 100, g: 100, b: 100 };
      case "all": return { ...s, r: 100, g: 100, b: 100 };
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]),
    s.topic !== "objects" && s.aim === null && { id: "all", type: "button", label: w("all"), disabled: s.r + s.g + s.b === 300 },
    s.topic === "mix" && { id: "aim", type: "button", label: w("aim"), icon: PiTargetBold },
    s.topic === "mix" && s.aim !== null && { id: "endAim", type: "button", label: w("endAim"), icon: PiXBold },
    ...(s.topic === "objects" ? fields.controls(s, w, ["filter", "thing"]) : fields.controls(s, w, ["r", "g", "b", s.topic === "shadows" && "wall"])),
  ].filter(Boolean),
};

const pure = (n, part = 1) => ink([0, 0, 0].map((_, m) => (m === n ? part : 0)));
const shown = ["#ff4d4d", "#3ddc6b", "#5b8cff"];
function Torch({ x, y, turn, n, part }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-11 0H11V46Q11 54 0 54T-11 46Z" fill="#475569" stroke="#94a3b8" strokeWidth="1.5" /><path d="M-11 0L-20 -20H20L11 0Z" fill="#64748b" stroke="#94a3b8" strokeWidth="1.5" /><ellipse cy="-20" rx="20" ry="6" fill={part ? pure(n, 0.35 + part * 0.65) : "#1e293b"} stroke="#cbd5e1" strokeWidth="1.5" />
    </g>
  );
}
function Mixing({ s, w, light, percent }) {
  const spots = [[360, 124, 0], [292, 236, 1], [428, 236, 2]];
  const aim = s.aim === null ? null : targets[s.aim];
  const pairs = [[316, 176, [light[0], light[1], 0]], [404, 176, [light[0], 0, light[2]]], [360, 272, [0, light[1], light[2]]]];
  const dark = (one) => (one[0] * 0.3 + one[1] * 0.6 + one[2] * 0.1 > 0.45 ? "#0f172a" : "#fff");
  return (
    <Canvas width={720} height={384} label={w("scene")}>
      <defs>{[0, 1, 2].map((n) => <radialGradient key={n} id={`lab-fi-spot${n}`}><stop offset="0" stopColor={pure(n, light[n])} /><stop offset=".9" stopColor={pure(n, light[n])} /><stop offset="1" stopColor={pure(n, light[n])} stopOpacity="0" /></radialGradient>)}</defs>
      <rect width="720" height="384" fill="#0b1020" />
      <g className="lab-fi-mix"><rect width="720" height="384" fill="#0b1020" />{spots.map(([x, y, n]) => <circle key={n} className="lab-fi-screen" cx={x} cy={y} r="112" fill={`url(#lab-fi-spot${n})`} />)}</g>
      <g data-pull="r"><Torch x={150} y={60} turn={104} n={0} part={light[0]} /></g><g data-pull="g"><Torch x={92} y={318} turn={66} n={1} part={light[1]} /></g><g data-pull="b"><Torch x={628} y={318} turn={-66} n={2} part={light[2]} /></g>
      {!aim && <>
        {[["red", 360, 62, 0], ["green", 226, 268, 1], ["blue", 494, 268, 2]].map(([name, x, y, n]) => light[n] > 0.25 && <T key={name} x={x} y={y} color={n === 1 ? "#05240f" : "#fff"} style={{ fontWeight: 700 }}>{w(name)}</T>)}
        {light.every((one) => one > 0.25) && pairs.map(([x, y, one], n) => <T key={n} x={x} y={y} size="s" className="lab-sc-wide" color={dark(one)} style={{ fontWeight: 700 }}>{w(nameOf(one))}</T>)}
        {Math.max(...light) > 0.1 && <T x="360" y="222" color={dark(light)} style={{ fontWeight: 800 }}>{w(nameOf(light))}</T>}
      </>}
      {aim && <g transform="translate(594 24)"><rect width="110" height="128" rx="14" fill="#1e293b" stroke="#475569" /><rect x="10" y="10" width="45" height="74" rx="8" fill={ink(aim.map((one) => one / 100))} /><rect x="55" y="10" width="45" height="74" rx="8" fill={ink(light)} /><T x="55" y="112" size="l" color="#fff">{percent(nearness(aim, [s.r, s.g, s.b]))}</T></g>}
    </Canvas>
  );
}

// The things, drawn around 0,0 about 120 wide, in the colour the eye gets.
function Thing({ id, light }) {
  const seen = through(light, things[id]);
  const main = ink(seen);
  const deep = ink(seen, 0.62);
  const shine = ink(light, 1);
  const other = (part, shade = 1) => ink(through(light, part), shade);
  return {
    tomato: () => <><path d="M0 -40C44 -58 66 -26 62 6C58 42 28 56 0 54C-28 56 -58 42 -62 6C-66 -26 -44 -58 0 -40Z" fill={main} /><path d="M18 50C46 44 62 24 62 -4C50 26 34 40 -6 54Z" fill={deep} /><ellipse cx="-30" cy="-16" rx="13" ry="8" transform="rotate(-30 -30 -16)" fill={shine} opacity=".45" /><path d="M0 -40L-22 -50L-8 -38L-26 -26L-4 -33L4 -18L9 -34L30 -30L12 -40L20 -54L4 -44L8 -62L-2 -60Z" fill={other(things.leaf)} /></>,
    leaf: () => <><path d="M-60 34C-58 -24 -10 -56 62 -54C66 10 30 54 -34 44Z" fill={main} /><path d="M-60 34C-20 18 20 -14 62 -54C66 10 30 54 -34 44Z" fill={deep} /><path d="M-72 50C-40 20 10 -14 50 -44M-26 16L-30 -16M-2 -4L-2 -36M-14 8L22 20M10 -14L44 -6" fill="none" stroke={other([0.75, 0.95, 0.55])} strokeWidth="4" strokeLinecap="round" /></>,
    banana: () => <><path d="M-58 -34C-44 26 10 46 60 10L66 22C22 72 -62 50 -72 -30Z" fill={main} /><path d="M-66 -12C-46 44 20 54 64 18L66 22C22 72 -62 50 -72 -30Z" fill={deep} /><path d="M-72 -30L-70 -46L-60 -48L-58 -34ZM60 10L70 10L66 22Z" fill={other([0.35, 0.25, 0.1])} /></>,
    ball: () => <><circle r="56" fill={main} /><path d="M36 -43A56 56 0 0 1 -43 36A70 70 0 0 0 36 -43Z" fill={deep} /><path d="M-54 -14Q0 18 54 -14M-16 -54Q-34 0 -10 55" fill="none" stroke={other([1, 1, 1], 0.9)} strokeWidth="6" /><ellipse cx="-24" cy="-28" rx="12" ry="8" transform="rotate(-38 -24 -28)" fill={shine} opacity=".6" /></>,
    shirt: () => <><path d="M-22 -52Q0 -34 22 -52L64 -32L50 2L34 -6V54H-34V-6L-50 2L-64 -32Z" fill={main} /><path d="M34 -6V54H-10Q24 30 24 -30Z" fill={deep} opacity=".4" /><path d="M-22 -52Q0 -34 22 -52" fill="none" stroke={deep} strokeWidth="5" /></>,
    hat: () => <><ellipse cy="36" rx="68" ry="14" fill={main} /><path d="M-40 34L-34 -44Q0 -56 34 -44L40 34Q0 48 -40 34Z" fill={ink(seen, 1.5)} /><path d="M-39 14Q0 30 39 14L40 32Q0 46 -40 32Z" fill={other([0.75, 0.1, 0.12])} /></>,
  }[id]();
}
const Ray = ({ from, to, n, on, dash = false }) => { const long = Math.hypot(to[0] - from[0], to[1] - from[1]); const [x, y] = [(to[0] - from[0]) / long, (to[1] - from[1]) / long]; return on && <g><line x1={from[0]} y1={from[1]} x2={to[0] - x * 10} y2={to[1] - y * 10} stroke={shown[n]} strokeWidth="6" strokeDasharray={dash ? "4 9" : undefined} strokeLinecap="round" /><path d={`M${to}L${to[0] - x * 16 - y * 9} ${to[1] - y * 16 + x * 9}L${to[0] - x * 16 + y * 9} ${to[1] - y * 16 - x * 9}Z`} fill={shown[n]} /></g>; };
function Objects({ s, act, w, watching }) {
  const light = filters[s.filter];
  const part = things[s.thing];
  const gel = s.filter !== "none";
  return (
    <Canvas width={720} height={388} label={w("objectScene")}>
      <defs><linearGradient id="lab-fi-beam" x1="0" x2="1"><stop offset="0" stopColor={ink(light)} stopOpacity=".42" /><stop offset="1" stopColor={ink(light)} stopOpacity=".1" /></linearGradient><linearGradient id="lab-fi-white" x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity=".25" /></linearGradient><radialGradient id="lab-fi-glow"><stop offset="0" stopColor={ink(light)} stopOpacity=".4" /><stop offset="1" stopColor={ink(light)} stopOpacity="0" /></radialGradient></defs>
      <rect width="720" height="388" fill="#141a2b" />
      <path d={`M84 ${gel ? 106 : 106}L196 88V192L84 172Z`} fill="url(#lab-fi-white)" /><path d="M196 88L430 46V234L196 192Z" fill="url(#lab-fi-beam)" /><ellipse cx="404" cy="140" rx="130" ry="118" fill="url(#lab-fi-glow)" />
      <path d="M16 112H52L84 100V178L52 166H16Z" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" /><ellipse cx="84" cy="139" rx="9" ry="39" fill="#fffbe6" />
      <T x="18" y="210" anchor="start" size="s" color="#e2e8f0">{w("whiteLight")}</T>
      {[0, 1, 2].map((n) => <g key={n}><Ray from={[102, 112 + n * 27]} to={[gel ? 186 : 216, 112 + n * 27]} n={n} on /><Ray from={[gel ? 214 : 222, 112 + n * 27]} to={[330, 116 + n * 24]} n={n} on={light[n] > 0} /><Ray from={[462, 126 - n * 4 + 8]} to={[588 + n * 6, 74 + n * 12]} n={n} on={light[n] * part[n] > 0.15} /></g>)}
      {gel && <><rect x="190" y="74" width="20" height="132" rx="6" fill={ink(light)} opacity=".8" stroke="#fff" strokeWidth="2.5" /><T x="200" y="230" color="#fff">{w(s.filter)}</T></>}
      <g transform="translate(400 140) scale(1.06)"><Thing id={s.thing} light={light} /></g>
      <g transform="translate(640 74)"><path d="M-36 0Q0 -38 38 0Q0 34 -36 0Z" fill="#fff" stroke="#94a3b8" strokeWidth="3" /><circle cx="-4" r="16" fill="#7c5a3a" /><circle cx="-7" r="8" fill="#0f172a" /></g>
      <T x="640" y="140" size="l" color="#fff">{w(nameOf(through(light, part)))}</T>
      <rect y="260" width="720" height="128" fill="#0d1220" /><rect y="368" width="720" height="20" fill={ink(through(light, [0.6, 0.45, 0.3]))} />
      {Object.keys(things).map((id, n) => <g key={id} transform={`translate(${62 + n * 119} 318)`}><Spot label={w(id)} pressed={s.thing === id} onPress={watching ? null : () => act("thing", id)}><rect x="-55" y="-52" width="110" height="98" rx="12" fill={s.thing === id ? "#26314d" : "transparent"} stroke={s.thing === id ? "#e2e8f0" : "none"} strokeWidth="2.5" /><g transform="scale(.66)"><Thing id={id} light={light} /></g></Spot></g>)}
    </Canvas>
  );
}

const TREE = "M-9 88V44C-44 50 -60 20 -44 0C-62 -22 -40 -50 -18 -46C-10 -72 24 -70 28 -46C56 -46 66 -14 46 0C62 24 38 50 9 44V88Z";
function Shadows({ s, w, light }) {
  const shift = 16 + s.wall * 17;
  const places = [[1, 0], [0, 1], [-1, 2]]; // the lamp on the left throws its shadow to the right
  return (
    <Canvas width={720} height={384} label={w("shadowScene")}>
      <defs>{places.map(([side, n]) => <mask key={n} id={`lab-fi-shade${n}`} maskUnits="userSpaceOnUse" x="0" y="0" width="720" height="290"><rect width="720" height="290" fill="#fff" /><path d={TREE} transform={`translate(${360 + side * shift} 146) scale(1.5)`} fill="#000" /></mask>)}<linearGradient id="lab-fi-floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#334155" /><stop offset="1" stopColor="#0f172a" /></linearGradient></defs>
      <rect width="720" height="384" fill="#0b1020" />
      <g className="lab-fi-mix"><rect width="720" height="290" fill="#05070d" />{places.map(([, n]) => <rect key={n} className="lab-fi-screen" width="720" height="290" fill={pure(n, light[n])} mask={`url(#lab-fi-shade${n})`} />)}</g>
      <rect y="278" width="720" height="106" fill="url(#lab-fi-floor)" />
      <g transform="translate(360 272) scale(.62)"><path d={TREE} fill="#64748b" stroke="#e2e8f0" strokeWidth="4" /><ellipse cy="90" rx="44" ry="10" fill="#94a3b8" /></g>
      <g data-pull="r"><Torch x={190} y={338} turn={38} n={0} part={light[0]} /></g><g data-pull="g"><Torch x={360} y={360} turn={0} n={1} part={light[1]} /></g><g data-pull="b"><Torch x={530} y={338} turn={-38} n={2} part={light[2]} /></g>
    </Canvas>
  );
}

export default function Colorlight() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const light = [s.r, s.g, s.b].map((one) => one / 100);
  const names = (list) => list.map((one, n) => one > 0.15 && w(["red", "green", "blue"][n])).filter(Boolean).join(" + ") || w("nothing");
  const coming = filters[s.filter];
  const back = through(coming, things[s.thing]);
  const aim = s.aim === null ? null : targets[s.aim];
  const percent = (value) => new Intl.NumberFormat(tool.locale, { style: "percent" }).format(value / 100);
  const like = aim ? nearness(aim, [s.r, s.g, s.b]) : 0;
  const text = s.topic === "mix" ? w(aim ? "aimText" : "mixText") : s.topic === "shadows" ? w("shadowText") : w(nameOf(back) === "black" ? "darkText" : "objectText", { thing: w(s.thing), back: names(back) });
  return (
    <Lab tool={tool} drag={{ parts: Object.fromEntries(["r", "g", "b"].map((id) => [id, { y: { id, span: 200 } }])), x: s.topic === "shadows" ? "wall" : undefined }} without={s.topic === "objects" ? ["thing"] : []} hint={s.topic === "objects" ? w("hint") : null} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={aim && like === 100 ? "good" : undefined}>{aim && like === 100 ? <b><PiCheckCircleFill aria-hidden="true" style={{ display: "inline", verticalAlign: "-3px" }} />{` ${w("found")} ${w(nameOf(light))}`}</b> : <span>{text}</span>}</p>
      {s.topic === "mix" && <Mixing percent={percent} s={s} w={w} light={light} />}
      {s.topic === "objects" && <Objects s={s} act={act} w={w} watching={tool.watching} />}
      {s.topic === "shadows" && <Shadows s={s} w={w} light={light} />}
      {s.topic === "objects" && <Facts items={[{ label: w("lightOn"), value: names(coming) }, { label: w("back"), value: names(back) }, { label: w("looks"), value: w(nameOf(back)), color: ink(back) }]} />}
      {s.topic === "mix" && <Facts items={aim ? [{ label: w("near"), value: percent(like) }, { label: w("target"), value: w(nameOf(aim.map((one) => one / 100))), color: ink(aim.map((one) => one / 100)) }, { label: w("yours"), value: w(nameOf(light)), color: ink(light) }] : [{ label: w("seen"), value: w(nameOf(light)), color: ink(light) }, { label: "RGB", value: light.map((one) => Math.round(one * 255)).join(", ") }]} />}
    </Lab>
  );
}
