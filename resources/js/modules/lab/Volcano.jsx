/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiFireBold, PiPauseBold, PiPlayBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { mix, noise, on, runs, smooth } from "./earth.logic";
import { elapsed, flag, goodClock, range, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runWords, T, useNumber, useRedraw } from "./scienceParts";
import { ashKm, END, examples, heat, kindOf, silica } from "./volcano.logic";

const words = {
  ...runWords,
  erupt: ["Patlat", "Erupt"], go: ["Sürdür", "Continue"], gas: ["Magmadaki Gaz", "Gas In The Magma"], flow: ["Magmanın Akışkanlığı", "How Runny The Magma Is"], labels: ["Adları Göster", "Show Names"],
  example: ["Örnek", "Example"], kilauea: ["Kilauea", "Kilauea"], etna: ["Etna", "Etna"], stromboli: ["Stromboli", "Stromboli"], helens: ["St. Helens (2004)", "St. Helens (2004)"], vesuvius: ["Vezüv (79)", "Vesuvius (79)"],
  flowKind: ["Sakin Lav Akıntısı", "Quiet Lava Flow"], flowText: ["Akışkan magmadan gaz kolayca çıkar; lav patlamadan uzaklara akar.", "Gas escapes easily from runny magma; the lava flows far without exploding."],
  fountainKind: ["Lav Fıskiyesi", "Lava Fountain"], fountainText: ["Gaz bol, magma akışkan: gaz lavı havaya püskürtür, ardından lav akar.", "Plenty of gas in runny magma: the gas sprays the lava up, then it flows."],
  strombolianKind: ["Ara Ara Patlama", "Repeated Small Blasts"], strombolianText: ["Büyük gaz kabarcıkları yüzeyde patlar; kızgın parçalar fırlar.", "Large gas bubbles burst at the top and throw out glowing pieces."],
  domeKind: ["Lav Kubbesi", "Lava Dome"], domeText: ["Koyu lav akıp gidemez; krateri tıkayan bir kubbe oluşturur.", "Thick lava cannot flow away; it piles up as a dome that plugs the crater."],
  plinianKind: ["Şiddetli Patlama", "Violent Explosion"], plinianText: ["Koyu magmada sıkışan gaz birden kurtulur; kül ve taş göğe yükselir.", "Gas trapped in thick magma breaks free at once; ash and rock shoot into the sky."],
  rising: ["Basınç Artıyor", "Pressure Is Rising"], risingText: ["Magma bacada yükseliyor, içindeki gaz kabarcıkları büyüyor.", "Magma rises in the conduit and its gas bubbles grow."],
  silica: ["Silis Oranı", "Silica"], heat: ["Magma Sıcaklığı", "Magma Temperature"], ash: ["Kül Sütunu", "Ash Column"], shape: ["Dağın Biçimi", "Shape Of The Mountain"], shield: ["Kalkan (Yayvan)", "Shield (Flat)"], strato: ["Tabakalı (Dik)", "Layered (Steep)"],
  chamber: ["Magma Odası", "Magma Chamber"], conduit: ["Baca", "Conduit"], crater: ["Krater", "Crater"], lava: ["Lav", "Lava"], cloud: ["Kül Bulutu", "Ash Cloud"], surge: ["Kızgın Kül Akıntısı", "Hot Ash Flow"], scene: ["Yanardağın kesiti", "Section of a volcano"],
  note: ["Bu bir benzetimdir; evde patlama deneyi yapmayın. Kesit ve zaman ölçekli değildir: gerçek patlamalar saatlerce, hatta yıllarca sürebilir. Patlamanın türü gaz ve akışkanlıktan başka su, baca biçimi ve magma miktarına da bağlıdır. Sayılar yaklaşıktır. Türkiye’deki Ağrı, Erciyes, Hasan ve Nemrut da yanardağdır; Türkiye’de en son 1855’te Tendürek’te volkanik etkinlik bildirilmiştir.", "This is a simulation; do not try eruptions at home. The section and the time are not to scale: real eruptions can last hours or even years. The kind of eruption also depends on water, the shape of the conduit and the amount of magma. Numbers are approximate. Ağrı (Ararat), Erciyes, Hasan and Nemrut in Türkiye are volcanoes too."],
};
const fields = settings({ gas: range(1, 10), flow: range(1, 10), labels: flag });
const timeOf = (s, now) => Math.min(END, elapsed(s.clock, now));
const again = (s) => ({ ...s, clock: started(stopped(), serverNow()) });
export const def = {
  id: "volcano",
  words,
  initial: () => ({ gas: 9, flow: 2, labels: true, clock: started(stopped(2), serverNow()) }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= END ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "erupt": return again(s);
      case "start": return timeOf(s, now) < END ? runs(s, action, now) : s;
      case "pause": return timeOf(s, now) < END ? runs(s, action, now) : s.clock.since === null ? s : { ...s, clock: stopped(END) };
      case "example": return Object.hasOwn(examples, value) ? again({ ...s, gas: examples[value][0], flow: examples[value][1] }) : s;
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const t = timeOf(s, serverNow());
    const going = t > 0 && t < END;
    return [
      { id: "erupt", type: "button", label: w("erupt"), icon: PiFireBold, main: true },
      going && { id: on(s) ? "pause" : "start", type: "button", label: w(on(s) ? "pause" : "go"), icon: on(s) ? PiPauseBold : PiPlayBold },
      { id: "example", type: "choice", label: w("example"), value: Object.keys(examples).find((id) => examples[id][0] === s.gas && examples[id][1] === s.flow) ?? "", options: Object.keys(examples).map((id) => ({ id, label: w(id) })) },
      ...fields.controls(s, w, ["gas", "flow", "labels"]),
    ];
  },
};

const [CX, GROUND] = [390, 262];
// The mountain's outline on one side: how high it is `far` from the middle.
function mountain(flow) {
  const k = smooth(2, 9, flow);
  const [high, wide] = [mix(150, 88, k), mix(210, 345, k)];
  const mouth = 20;
  const at = (far) => { const u = Math.min(1, Math.max(0, (far - mouth) / (wide - mouth))); return GROUND - high * mix((1 - u) ** 1.55, 1 - u ** 1.7, k); };
  const side = (way, scale = 1) => Array.from({ length: 21 }, (_, n) => { const far = mouth + ((wide - mouth) * n) / 20; return `${(CX + way * far * scale).toFixed(1)},${(GROUND - (GROUND - at(far)) * scale).toFixed(1)}`; });
  const outline = (scale = 1) => `M${side(-1, scale).reverse().join("L")}L${side(1, scale).join("L")}Z`;
  return { high, wide, mouth, at, outline, top: GROUND - high };
}
const Tree = ({ x, y, k = 1, dark }) => <g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-2" y="-6" width="4" height="9" fill="#6b4a2b" /><path d="M0 -34L11 -5H-11Z" fill={dark ? "#4b5d4c" : "#2f7a3e"} /></g>;

function Scene({ s, t, w, kind }) {
  const m = mountain(s.flow);
  const vent = m.top + 6;
  const burst = smooth(3, 4, t) * (1 - smooth(21, 24, t));
  const level = smooth(0, 3, t); // the magma's height in the conduit
  const gone = (born) => born < 3 || born > 21;
  const ash = { plinian: 1, strombolian: 0.3, fountain: 0, dome: 0.05, flow: 0 }[kind];
  const grey = ash * smooth(4, 12, t) * (1 - 0.5 * smooth(20, END, t));
  const puffs = [];
  if (ash) {
    const count = Math.round(14 + ash * 62);
    const life = 9;
    const high = kind === "plinian" ? vent - 34 : 46 + ash * 120;
    for (let n = 0; n < count; n += 1) {
      const age = (t + (n * life) / count) % life;
      if (gone(t - age)) continue;
      const u = age / life;
      const [a, b] = [noise(n), noise(n + 300)];
      const up = 1 - Math.exp(-4.2 * u);
      // At the top the cloud spreads to both sides, more with the wind.
      const out = smooth(0.25, 1, u) * (kind === "plinian" ? 250 : 60) * (a * 2 - 0.85) + (a - 0.5) * 34 * up;
      puffs.push({ n, x: CX + out, y: vent - high * up + (b - 0.5) * 26 * up, r: 13 + (kind === "plinian" ? 50 : 30) * Math.sqrt(u) * (0.7 + b * 0.5), o: (1 - smooth(0.75, 1, u)) * (kind === "plinian" ? 0.92 : 0.6), shade: Math.round(mix(62, 150, u * 0.6 + b * 0.4)) });
    }
  }
  const bombs = [];
  const thrown = { fountain: 70, strombolian: 34, plinian: 22 }[kind] ?? 0;
  for (let n = 0; n < thrown; n += 1) {
    const life = 2.6;
    const age = (t + (n * life * 1.618) % life + (kind === "strombolian" ? 0 : n * 0.037)) % life;
    const born = t - age;
    // Small blasts come in bursts.
    if (gone(born) || (kind === "strombolian" && Math.sin(born * 2.4) < 0.1)) continue;
    const side = (noise(n) - 0.5) * (kind === "fountain" ? 54 : 150);
    const up = (kind === "fountain" ? 150 + noise(n + 50) * 90 : 130 + noise(n + 50) * 80);
    const [x, y] = [CX + side * age, vent - up * age + 62 * age * age * 1.6];
    if (y < m.at(Math.abs(x - CX)) + 3) bombs.push({ n, x, y, r: 2.5 + noise(n + 9) * 3.5, hot: age < 1.6 });
  }
  const runny = { flow: 1, fountain: 0.95, strombolian: 0.45 }[kind] ?? 0;
  const along = runny * smooth(3.5, 20, t);
  const cool = smooth(21, END, t);
  const stream = (way, k) => Array.from({ length: 25 }, (_, n) => { const far = 8 + (m.wide * 0.96 - 8) * along * k * (n / 24); return `${(CX + way * far).toFixed(1)},${(m.at(far) - 1).toFixed(1)}`; }).join("L");
  const surge = kind === "plinian" ? smooth(8, 17, t) : 0;
  const dome = kind === "dome" ? smooth(3, 22, t) : 0;
  const tag = (x, y, tx, ty, key, anchor = "start") => <g key={key} className="lab-sc-wide"><line x1={x} y1={y} x2={tx} y2={ty} stroke="#fff" strokeWidth="2" /><circle cx={x} cy={y} r="3.5" fill="#fff" /><rect x={anchor === "start" ? tx : tx - w(key).length * 7.9 - 18} y={ty - 13} width={w(key).length * 7.9 + 18} height="26" rx="13" fill="#0f172a" opacity=".82" /><T x={tx + (anchor === "start" ? 1 : -1) * (w(key).length * 3.95 + 9)} y={ty + 5} size="s" color="#fff">{w(key)}</T></g>;
  return (
    <Canvas width={780} height={366} label={`${w("scene")}: ${w(`${kind}Kind`)}`}>
      <linearGradient id="ea-vo-sky" x2="0" y2="1"><stop offset="0" stopColor="#7fc4ec" /><stop offset="1" stopColor="#fdeccf" /></linearGradient>
      <linearGradient id="ea-vo-deep" x2="0" y2="1"><stop offset="0" stopColor="#8a6a4f" /><stop offset="1" stopColor="#4a2f28" /></linearGradient>
      <radialGradient id="ea-vo-magma"><stop offset="0" stopColor="#fff3b0" /><stop offset=".45" stopColor="#fb923c" /><stop offset="1" stopColor="#c2260c" /></radialGradient>
      <linearGradient id="ea-vo-lava" x2="0" y2="1"><stop offset="0" stopColor="#fde047" /><stop offset="1" stopColor="#dc2626" /></linearGradient>
      {[0, 1, 2, 3, 4].map((n) => <radialGradient key={n} id={`ea-vo-puff${n}`} cx=".46" cy=".42" r=".56"><stop offset="0" stopColor={`rgb(${108 + n * 24} ${106 + n * 24} ${110 + n * 24})`} /><stop offset=".62" stopColor={`rgb(${66 + n * 22} ${64 + n * 22} ${70 + n * 22})`} /><stop offset="1" stopColor={`rgb(${52 + n * 20} ${50 + n * 20} ${56 + n * 20})`} stopOpacity="0" /></radialGradient>)}
      <radialGradient id="ea-vo-glow"><stop offset="0" stopColor="#fdba74" stopOpacity=".95" /><stop offset="1" stopColor="#fb923c" stopOpacity="0" /></radialGradient>
      <linearGradient id="ea-vo-jet" x2="0" y2="1"><stop offset="0" stopColor="#f97316" stopOpacity="0" /><stop offset="1" stopColor="#fde047" /></linearGradient>
      <rect width="780" height={GROUND} fill="url(#ea-vo-sky)" /><rect width="780" height={GROUND} fill="#4b5563" opacity={grey * 0.55} />
      <path d={`M0 ${GROUND}V218Q90 190 190 224T390 214T600 222T780 204V${GROUND}Z`} fill="#8fb39a" opacity=".75" />
      <circle cx={CX} cy={vent} r="170" fill="url(#ea-vo-glow)" opacity={0.6 * burst * (kind === "dome" ? 0.5 : 1)} />
      {puffs.filter(({ n }) => n % 3 === 0).map(({ n, x, y, r, o, shade }) => <circle key={n} cx={x} cy={y} r={r} fill={`url(#ea-vo-puff${Math.round((shade - 62) / 22)})`} opacity={o} />)}
      <rect y={GROUND} width="780" height={366 - GROUND} fill="url(#ea-vo-deep)" />
      <path d={`M0 ${GROUND + 34}Q200 ${GROUND + 20} 390 ${GROUND + 38}T780 ${GROUND + 30}M0 ${GROUND + 70}Q200 ${GROUND + 58} 390 ${GROUND + 76}T780 ${GROUND + 66}`} fill="none" stroke="#2f1d18" strokeWidth="2" opacity=".35" />
      <path d={m.outline()} fill="#6d5748" />
      {[0.86, 0.72, 0.58, 0.44, 0.3].map((k, n) => <path key={k} d={m.outline(k)} fill={n % 2 ? "#7d6350" : "#59443a"} />)}
      <path d={m.outline()} fill="none" stroke={s.flow < 6 ? "#a8b29c" : "#5d8a5a"} strokeWidth="6" strokeLinejoin="round" />
      <rect y={GROUND - 2} width={CX - m.wide + 4} height="9" fill="#6ca65c" /><rect x={CX + m.wide - 4} y={GROUND - 2} width={784 - CX - m.wide} height="9" fill="#6ca65c" />
      {[28, 62, 96, 700, 734, 764].map((x, n) => (Math.abs(x - CX) > m.wide + 6 ? <Tree key={x} x={x} y={GROUND} k={0.8 + (n % 3) * 0.15} dark={grey > 0.45} /> : null))}
      <ellipse cx={CX} cy="326" rx="142" ry="34" fill="#3b1a12" /><ellipse cx={CX} cy="326" rx="136" ry="29" fill="url(#ea-vo-magma)" />
      <path d={`M${CX - 11} 312L${CX - 8} ${vent + 8}L${CX - 15} ${m.top - 2}H${CX + 15}L${CX + 8} ${vent + 8}L${CX + 11} 312Z`} fill="#2b1712" />
      <clipPath id="ea-vo-rise"><rect x="200" width="400" y={mix(300, vent - 8, level) + 12 * smooth(23, END, t)} height="300" /></clipPath>
      <path clipPath="url(#ea-vo-rise)" d={`M${CX - 9} 316L${CX - 6} ${vent + 8}L${CX - 13} ${m.top}H${CX + 13}L${CX + 6} ${vent + 8}L${CX + 9} 316Z`} fill={cool > 0.6 ? "#b4371a" : "#fb7a26"} />
      {Array.from({ length: s.gas * 4 }, (_, n) => {
        const u = (t * (0.18 + s.flow * 0.012) + noise(n)) % 1;
        const deep = u < 0.35;
        const y = deep ? mix(344, 308, u / 0.35) : mix(308, vent, (u - 0.35) / 0.65);
        return !deep && y < mix(300, vent, level) ? null : <circle key={n} cx={CX + (noise(n + 70) - 0.5) * (deep ? 190 * (1 - u * 2.2) : 9)} cy={y} r={1.5 + u * 3.2} fill="#fff7d6" opacity=".85" />;
      })}
      {dome > 0 && <path d={`M${CX - 17 - 14 * dome} ${m.top + 8}Q${CX - 20 - 10 * dome} ${m.top - 42 * dome} ${CX} ${m.top - 46 * dome}T${CX + 17 + 14 * dome} ${m.top + 8}Z`} fill="#5b4038" stroke="#f97316" strokeWidth={3 - cool * 2} />}
      {dome > 0 && <path d={`M${CX - 16} ${m.top - 10 * dome}l9 ${-16 * dome}l6 8l10 ${-14 * dome}M${CX + 8} ${m.top}l7 ${-14 * dome}`} fill="none" stroke="#fdba74" strokeWidth="2.5" opacity={1 - cool * 0.7} />}
      {along > 0 && [[-1, 1], [1, 0.82]].map(([way, k]) => <g key={way} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={`M${stream(way, k)}`} stroke={cool > 0.5 ? "#7f2a1a" : "#c2260c"} strokeWidth="14" /><path d={`M${stream(way, k)}`} stroke="#fb923c" strokeWidth="8" opacity={1 - cool * 0.8} /><path d={`M${stream(way, k)}`} stroke="#fef08a" strokeWidth="3" strokeDasharray="10 16" strokeDashoffset={-t * 22} opacity={1 - cool} /></g>)}
      {surge > 0 && [-1, 1].flatMap((way) => Array.from({ length: 15 }, (_, n) => { const far = 16 + surge * (m.wide + 70) * ((n + 1) / 15); return <circle key={`${way}${n}`} cx={CX + way * far} cy={m.at(far) - 6 - noise(n + way) * 8} r={14 + noise(n + 40) * 12 + n * 0.6} fill={`url(#ea-vo-puff${2 + (n % 2)})`} opacity={0.85 * (1 - 0.75 * cool)} />; }))}
      {kind === "fountain" && burst > 0 && <path d={`M${CX - 8} ${vent}Q${CX - 11} ${vent - 74} ${CX} ${vent - 104 - 10 * Math.sin(t * 6)}Q${CX + 11} ${vent - 74} ${CX + 8} ${vent}Z`} fill="url(#ea-vo-lava)" opacity={burst * 0.9} />}
      {puffs.filter(({ n }) => n % 3).map(({ n, x, y, r, o, shade }) => <circle key={n} cx={x} cy={y} r={r} fill={`url(#ea-vo-puff${Math.round((shade - 62) / 22)})`} opacity={o} />)}
      {kind === "plinian" && burst > 0 && <path d={`M${CX - 11} ${vent}Q${CX - 8} ${vent - 40} ${CX - 16} ${vent - 74}H${CX + 16}Q${CX + 8} ${vent - 40} ${CX + 11} ${vent}Z`} fill="url(#ea-vo-jet)" opacity={0.9 * burst} />}
      {bombs.map(({ n, x, y, r, hot }) => <circle key={n} cx={x} cy={y} r={r} fill={hot ? "#fbbf24" : "#ea580c"} stroke="#9a3412" strokeWidth="1" />)}
      {s.labels && (
        <>
          {tag(CX + 96, 326, 566, 326, "chamber")}{tag(CX + 6, 268, 566, 290, "conduit")}{t < 5 && tag(CX + 10, m.top + 2, 520, m.top - 24, "crater")}
          {along > 0.15 && tag(CX - m.wide * along * 0.6, m.at(m.wide * along * 0.6) - 2, 170, 150, "lava", "end")}{kind === "plinian" && t > 7 && tag(CX - 70, 52, 176, 100, "cloud", "end")}{surge > 0.5 && tag(CX + m.wide * surge * 0.8, m.at(m.wide * surge * 0.8) - 6, 590, 176, "surge")}
        </>
      )}
    </Canvas>
  );
}

export default function Volcano() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const t = timeOf(s, serverNow());
  useRedraw(on(s) && t < END);
  const kind = kindOf(s.gas, s.flow);
  const early = t > 0 && t < 3;
  return (
    <Lab tool={tool} drag={{ x: "gas", y: "flow" }} more={["labels"]} note={w("note")}>
      <p className="lab-sc-say" role="status"><b>{w(early ? "rising" : `${kind}Kind`)}</b><span>{w(early ? "risingText" : `${kind}Text`)}</span></p>
      <Scene s={s} t={t} w={w} kind={kind} />
      <Facts items={[{ label: w("silica"), value: tool.lang === "tr" ? `%${silica(s.flow)}` : `${silica(s.flow)}%` }, { label: w("heat"), value: `${number(heat(s.flow), 0)} °C` }, { label: w("ash"), value: `${number(ashKm(s.gas, s.flow))} km` }, { label: w("shape"), value: w(s.flow >= 6 ? "shield" : "strato") }]} />
    </Lab>
  );
}
