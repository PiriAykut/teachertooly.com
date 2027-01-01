/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./studioarts.css";
import { PiCheckCircleFill, PiDropBold, PiFlagBold, PiShuffleBold, PiTrashBold } from "react-icons/pi";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { fixed, hex, hueColor, likeness, mixName, mixRgb, paints, same, schemeOf, schemes, targets, wheel } from "./colorwheel.logic";
import { oneOf, range, settings } from "./science.logic";
import { Lab, Spot, T } from "./scienceParts";

const words = {
  mode: ["Çalışma", "Activity"], circle: ["Renk Çemberi", "Colour Wheel"], mix: ["Boya Karıştır", "Mix Paints"], scheme: ["Renk Grubu", "Colour Group"], sel: ["Seçilen Renk", "Chosen Colour"], random: ["Rastgele Renk", "Random Colour"],
  opposite: ["Zıt Renkler", "Opposite"], near: ["Komşu Renkler", "Neighbours"], triad: ["Üçlü Uyum", "Triad"], primary: ["Ana Renkler", "Primary"], secondary: ["Ara Renkler", "Secondary"], tertiary: ["İkinci Ara Renkler", "Tertiary"], warm: ["Sıcak Renkler", "Warm"], cool: ["Soğuk Renkler", "Cool"],
  oppositeText: ["Çemberde karşı karşıya durur; yan yana gelince birbirini en parlak gösterir.", "They face each other on the wheel and make each other look brightest."], nearText: ["Çemberde yan yana durur; birlikte sakin ve uyumlu görünür.", "They stand side by side on the wheel and look calm together."], triadText: ["Çemberde eşit aralıklarla durur; canlı ama dengelidir.", "Evenly spaced on the wheel: lively but balanced."], primaryText: ["Başka boyalar karıştırılarak elde edilemez; öbür renkler bunlardan yapılır.", "They cannot be mixed from other paints; the other colours are made from them."], secondaryText: ["İki ana rengin eşit karışımıdır: kırmızı + sarı, sarı + mavi, mavi + kırmızı.", "Two primaries in equal parts: red + yellow, yellow + blue, blue + red."], tertiaryText: ["Bir ana renkle yanındaki ara rengin karışımıdır.", "A primary mixed with the secondary next to it."], warmText: ["Güneşi ve ateşi hatırlatır; resimde öne çıkar, yakın görünür.", "They recall sun and fire, and seem to come forward in a picture."], coolText: ["Suyu ve gölgeyi hatırlatır; resimde geride, uzakta görünür.", "They recall water and shade, and seem to lie further back."],
  red: ["Kırmızı", "Red"], redOrange: ["Kırmızı Turuncu", "Red-Orange"], orange: ["Turuncu", "Orange"], yellowOrange: ["Sarı Turuncu", "Yellow-Orange"], yellow: ["Sarı", "Yellow"], yellowGreen: ["Sarı Yeşil", "Yellow-Green"], green: ["Yeşil", "Green"], blueGreen: ["Mavi Yeşil", "Blue-Green"], blue: ["Mavi", "Blue"], blueViolet: ["Mavi Mor", "Blue-Violet"], violet: ["Mor", "Violet"], redViolet: ["Kırmızı Mor", "Red-Violet"],
  white: ["Beyaz", "White"], black: ["Siyah", "Black"], grey: ["Gri", "Grey"], brown: ["Kahverengi", "Brown"], pink: ["Pembe", "Pink"], light: ["Açık {name}", "Light {name}"], dark: ["Koyu {name}", "Dark {name}"], dull: ["Kirli {name}", "Dull {name}"],
  r: ["Kırmızı Boya", "Red Paint"], y: ["Sarı Boya", "Yellow Paint"], b: ["Mavi Boya", "Blue Paint"], w: ["Beyaz Boya", "White Paint"], k: ["Siyah Boya", "Black Paint"], wash: ["Kabı Yıka", "Wash The Bowl"], target: ["Hedef Renk Ver", "Give A Target"], noTarget: ["Hedefi Kaldır", "Remove The Target"],
  empty: ["Boya damlatın", "Drop some paint"], emptyText: ["Tüplere dokunun; renkler kapta karışır.", "Tap the tubes; the colours mix in the bowl."], recipe: ["{list} karıştı.", "{list} mixed."], tint: ["Beyaz rengi açar, siyah koyulaştırır.", "White makes a colour lighter, black darker."], match: ["Benzerlik: %{n}", "Likeness: {n}%"], matchText: ["Hedefteki rengi elde etmeye çalışın.", "Try to make the colour of the target."], hit: ["Tam Tuttu!", "A Perfect Match!"], goal: ["Hedef", "Target"], yours: ["Karışım", "Mixture"],
  wheelScene: ["On iki renkli çember: {list}", "Wheel of twelve colours: {list}"], mixScene: ["Boya tüpleri ve karışım kabı: {name}", "Paint tubes and a mixing bowl: {name}"], picture: ["Bu renklerle boyanmış bir resim", "A picture painted with these colours"],
  hintWheel: ["Çemberde bir renge dokunun; sağdaki resim seçilen gruba göre boyanır.", "Tap a colour on the wheel; the picture is painted with the chosen group."],
  note: ["Bu çember ressamların kırmızı, sarı, mavi boya çemberidir. Ekran ışıkla çalışır ve orada ana renkler kırmızı, yeşil, mavidir; yazıcılarda ise camgöbeği, macenta ve sarıdır. Karışımlar yaklaşıktır: gerçek boyaların sonucu markaya ve miktara göre değişir.", "This is the painters' wheel of red, yellow and blue. Screens work with light and have red, green and blue as primaries; printers use cyan, magenta and yellow. Mixtures are approximate: real paints differ by brand and amount."],
};
const MOST = 6;
const fields = settings({ mode: oneOf("circle", "mix"), scheme: oneOf(...Object.keys(schemes)), sel: range(0, 11) });
const goodParts = (parts) => paints.every((id) => Number.isInteger(parts[id]) && parts[id] >= 0 && parts[id] <= MOST);
const none = { r: 0, y: 0, b: 0, w: 0, k: 0 };
export const def = {
  id: "colorwheel",
  words,
  initial: () => ({ mode: "circle", scheme: "opposite", sel: 8, parts: { ...none, y: 2, b: 1 }, target: null, drop: null }),
  check: (s) => (fields.check(s) && Number.isInteger(s.sel) && goodParts(s.parts) && (s.target === null || goodParts(s.target)) && (s.drop === null || paints.includes(s.drop)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "r": case "y": case "b": case "w": case "k": {
        const amount = Number.isFinite(value) ? Math.min(MOST, Math.max(0, Math.round(value))) : s.parts[action];
        return amount === s.parts[action] ? s : { ...s, parts: { ...s.parts, [action]: amount }, drop: amount > s.parts[action] ? action : null };
      }
      case "wash": return same(s.parts, none) ? s : { ...s, parts: none, drop: null };
      case "target": { const rest = targets.filter((one) => !s.target || !same(one, s.target)); return { ...s, target: rest[Math.floor(Math.random() * rest.length)], parts: none, drop: null }; }
      case "noTarget": return s.target ? { ...s, target: null } : s;
      case "random": return { ...s, sel: (s.sel + 1 + Math.floor(Math.random() * 11)) % 12, scheme: fixed.includes(s.scheme) ? "opposite" : s.scheme };
      case "sel": { const next = fields.put(s, action, Number.isFinite(value) ? Math.round(value) : value); return next !== s && fixed.includes(s.scheme) ? { ...next, scheme: "opposite" } : next; }
      default: return ["mode", "scheme"].includes(action) ? fields.put(s, action, value) : s;
    }
  },
  controls: (s, w) => (s.mode === "circle" ? [
    { id: "random", type: "button", label: w("random"), icon: PiShuffleBold, main: true },
    ...fields.controls(s, w, ["mode"]),
    { id: "scheme", type: "choice", label: w("scheme"), value: s.scheme, options: Object.keys(schemes).map((id) => ({ id, label: w(id) })) },
    { id: "sel", type: "choice", label: w("sel"), value: s.sel, options: wheel.map((name, id) => ({ id, label: w(name) })) },
  ] : [
    { id: "target", type: "button", label: w("target"), icon: PiFlagBold, main: true },
    s.target && { id: "noTarget", type: "button", label: w("noTarget") },
    { id: "wash", type: "button", label: w("wash"), icon: PiTrashBold, disabled: same(s.parts, none) },
    ...fields.controls(s, w, ["mode"]),
    ...paints.map((id) => ({ id, type: "step", label: w(id), value: s.parts[id], min: 0, max: MOST, step: 1 })),
  ]),
};
const shade = { r: "#e6332a", y: "#ffe200", b: "#1d5fb4", w: "#ffffff", k: "#26262b" };
const mixed = (name, w) => (name.tone ? w(name.tone, { name: w(name.base) }) : w(name.base));
const wedge = (r1, r2, n) => { const [a, b] = [(n - 0.5) * 30 - 90, (n + 0.5) * 30 - 90].map((deg) => (deg * Math.PI) / 180); const at = (r, t) => `${(r * Math.cos(t)).toFixed(2)} ${(r * Math.sin(t)).toFixed(2)}`; return `M${at(r1, a)}L${at(r2, a)}A${r2} ${r2} 0 0 1 ${at(r2, b)}L${at(r1, b)}A${r1} ${r1} 0 0 0 ${at(r1, a)}Z`; };

// Hills, a sun and flowers in the chosen colours.
function Picture({ colors, label }) {
  const c = (n) => colors[n % colors.length];
  const slow = { transition: "fill .5s" };
  return (
    <g role="img" aria-label={label}>
      <rect width="250" height="196" rx="14" fill={c(0)} fillOpacity=".22" style={slow} />
      <circle cx="186" cy="56" r="30" fill={c(1)} style={slow} />
      <path d="M0 126Q60 62 128 118T250 96V182q0 14 -14 14H14q-14 0 -14 -14Z" fill={c(0)} style={slow} />
      <path d="M0 158Q84 112 160 152T250 146V182q0 14 -14 14H14q-14 0 -14 -14Z" fill={c(2)} stroke="#fff" strokeWidth="3" style={slow} />
      {[[46, 146, 1], [98, 158, 3], [206, 152, 4]].map(([x, y, n]) => <g key={x} transform={`translate(${x} ${y})`}><path d="M0 0V34" stroke="#fff" strokeWidth="3.5" />{[0, 72, 144, 216, 288].map((deg) => <ellipse key={deg} cy="-10" rx="6.5" ry="9.5" transform={`rotate(${deg})`} fill={c(n)} stroke="#fff" strokeWidth="1.5" style={slow} />)}<circle r="5" fill="#fff" /></g>)}
    </g>
  );
}

function Circle({ s, w, act, watching }) {
  const list = schemeOf(s.scheme, s.sel);
  const point = (n, r) => { const t = ((n * 30 - 90) * Math.PI) / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
  const joined = ["opposite", "triad", "primary", "secondary", "near"].includes(s.scheme);
  return (
    <Canvas width={690} height={384} label={w("wheelScene", { list: list.map((n) => w(wheel[n])).join(", ") })}>
      <g transform="translate(196 192)">
        {wheel.map((name, n) => {
          const on = list.includes(n);
          return <Spot key={name} label={w(name)} pressed={on} onPress={watching ? null : () => act("sel", n)}><path d={wedge(82, 166, n)} fill={hueColor(n)} stroke="#fff" strokeWidth="4" className="lab-ar-wedge" data-on={on || undefined} style={{ "--x": `${point(n, 12)[0]}px`, "--y": `${point(n, 12)[1]}px` }} /></Spot>;
        })}
        {joined && <polygon points={list.map((n) => point(n, 76).join(",")).join(" ")} fill="#334155" fillOpacity=".08" stroke="#334155" strokeWidth="3.5" strokeLinejoin="round" />}
        {joined && list.map((n) => { const [x, y] = point(n, 76); return <circle key={n} cx={x} cy={y} r="7" fill={hueColor(n)} stroke="#334155" strokeWidth="3" />; })}
      </g>
      <g transform="translate(416 20)">
        <Picture colors={list.map(hueColor)} label={w("picture")} />
        {list.slice(0, 6).map((n, k) => { const two = list.length > 3; return <g key={n} transform={`translate(${two ? (k % 2) * 130 : 0} ${220 + (two ? Math.floor(k / 2) : k) * 44})`}><circle cx="15" cy="15" r="14" fill={hueColor(n)} stroke="#cbd5e1" strokeWidth="1.5" /><T x="38" y="21" anchor="start" size={two ? "s" : "m"}>{w(wheel[n])}</T></g>; })}
      </g>
    </Canvas>
  );
}

function Mix({ s, w, act, watching, rgb, name }) {
  const color = rgb ? hex(rgb) : "#f1f5f9";
  const all = paints.reduce((sum, id) => sum + s.parts[id], 0);
  const level = 318 - Math.min(1, all / 12) ** 0.6 * 92;
  return (
    <Canvas width={690} height={350} label={w("mixScene", { name: name ? mixed(name, w) : "—" })}>
      {paints.map((id, n) => (
        <g key={id} transform={`translate(${16 + n * 82} 20)`}>
          <Spot label={w(id)} onPress={watching || s.parts[id] >= MOST ? null : () => act(id, s.parts[id] + 1)}>
            <rect x="0" y="14" width="68" height="94" rx="12" fill={shade[id]} stroke="#64748b" strokeWidth="2.5" />
            <rect x="0" y="36" width="68" height="44" fill="#fff" fillOpacity=".9" stroke="#64748b" strokeWidth="1.5" /><rect x="-2" y="4" width="72" height="13" rx="4" fill="#cbd5e1" stroke="#64748b" strokeWidth="2" />
            <path d="M24 108h20l-4 13h-12Z" fill="#64748b" />
            <text x="34" y="67" textAnchor="middle" style={{ fontSize: 27, fontWeight: 800 }}>{s.parts[id]}</text>
          </Spot>
          {s.drop === id && <path key={`${id}${s.parts[id]}`} className="lab-ar-drop" d="M34 126c-9 13 -11 17 -11 22a11 11 0 0 0 22 0c0 -5 -2 -9 -11 -22Z" fill={shade[id]} stroke="#64748b" strokeWidth="1.5" style={{ "--to": `${(214 - (16 + n * 82 + 34)) * 0.75}px` }} />}
        </g>
      ))}
      <defs><clipPath id="lab-ar-bowl"><path d="M64 212H364C360 300 300 326 214 326S68 300 64 212Z" /></clipPath></defs>
      <path d="M64 212H364C360 300 300 326 214 326S68 300 64 212Z" fill="#fff" />
      <g clipPath="url(#lab-ar-bowl)">
        <rect x="50" y={level} width="330" height="130" fill={color} style={{ transition: "all .7s" }} />
        {all > 0 && <g fill="none" stroke="#fff" strokeOpacity=".32" strokeWidth="5" strokeLinecap="round" key={all} className="lab-ar-in"><path d={`M130 ${level + 22}q40 -14 84 0t84 0`} /><path d={`M160 ${level + 42}q30 -10 60 0t52 0`} /></g>}
      </g>
      <path d="M64 212C68 300 128 326 214 326S360 300 364 212" fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" /><path d="M54 212H374" stroke="#64748b" strokeWidth="7" strokeLinecap="round" /><path d="M170 334H258" stroke="#64748b" strokeWidth="7" strokeLinecap="round" />
      {s.target ? <><path d="M540 74a88 88 0 0 0 0 176Z" fill={hex(mixRgb(s.target))} /><path d="M548 74a88 88 0 0 1 0 176Z" fill={color} style={{ transition: "fill .7s" }} stroke={rgb ? "none" : "#cbd5e1"} strokeWidth="2" /><T x="492" y="52">{w("goal")}</T><T x="598" y="52">{w("yours")}</T></>
        : <><path d="M466 176c-14 -62 32 -112 86 -106s108 34 96 92s-34 84 -86 88s-84 -24 -96 -74Z" fill={color} stroke={rgb ? "none" : "#cbd5e1"} strokeWidth="2" style={{ transition: "fill .7s" }} />{rgb && <><circle cx="452" cy="236" r="13" fill={color} style={{ transition: "fill .7s" }} /><circle cx="648" cy="238" r="9" fill={color} style={{ transition: "fill .7s" }} /></>}</>}
      <T x="546" y="296" size="l">{name && !s.target ? mixed(name, w) : ""}</T>
    </Canvas>
  );
}

export default function Colorwheel() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const parts = { s, w, act, watching: tool.watching };
  if (s.mode === "circle") {
    return (
      <Lab tool={tool} without={["sel"]} drag={{ x: { label: w("sel"), value: s.sel, set: (n) => act("sel", n), min: 0, max: 11, step: 1, span: 12, wrap: true } }} hint={w("hintWheel")} note={w("note")}>
        <p className="lab-sc-say" role="status"><b>{w(s.scheme)}</b><span>{w(`${s.scheme}Text`)}</span></p>
        <Circle {...parts} />
      </Lab>
    );
  }
  const rgb = mixRgb(s.parts);
  const name = mixName(s.parts);
  const like = s.target ? likeness(rgb, mixRgb(s.target)) : null;
  const list = paints.filter((id) => s.parts[id]).map((id) => `${s.parts[id]} ${w(id).split(" ")[0].toLocaleLowerCase(tool.locale)}`).join(" + ");
  return (
    <Lab tool={tool} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={like >= 97 ? "good" : undefined}>{s.target ? <><b>{like >= 97 ? <><PiCheckCircleFill aria-hidden="true" className="lab-ar-tick" />{w("hit")}</> : w("match", { n: like })}</b><span>{like >= 97 ? w("recipe", { list }) : w("matchText")}</span></> : name ? <><b><PiDropBold aria-hidden="true" className="lab-ar-tick" />{mixed(name, w)}</b><span>{`${w("recipe", { list })} ${w("tint")}`}</span></> : <><b>{w("empty")}</b><span>{w("emptyText")}</span></>}</p>
      <Mix {...parts} rgb={rgb} name={name} />
    </Lab>
  );
}
