/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { memo, useEffect } from "react";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiBirdBold, PiFastForwardBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { colourAt, mixed, pseudo } from "./chem.logic";
import { Graph, line, Say, useIds } from "./chemParts";
import { BINS, bins, COUNT, founders, grounds, HEIGHT, hunted, mean, offspring, spreadOf, TAKEN, WIDTH } from "./naturalselection.logic";
import { moths, usePainted } from "./nsTexture";
import { oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, Spot, T, useNumber } from "./scienceParts";

const words = {
  start: ["Kendi Kendine Oynat", "Play By Itself"], pause: runWords.pause, ground: ["Ortam", "Surroundings"], lichen: ["Likenli Ağaç", "Lichen On Bark"], sand: ["Kum", "Sand"], soil: ["Toprak", "Soil"], soot: ["İsli Ağaç", "Sooty Bark"], vary: ["Kalıtsal Çeşitlilik", "Inherited Variation"],
  hunt: ["Kuş Avlansın", "Let The Bird Hunt"], next: ["Sonraki Kuşak", "Next Generation"], jump: ["10 Kuşak Atla", "Skip 10 Generations"], again: ["Yeni Topluluk", "New Population"],
  generation: ["Kuşak", "Generation"], shade: ["Ortalama Koyuluk", "Average Darkness"], left: ["Hayatta Kalan", "Survivors"], spread: ["Çeşitlilik (Sapma)", "Variation (Deviation)"],
  histogram: ["Renklerin dağılımı", "How the colours are spread"], colours: ["Açık  →  Koyu", "Light  →  Dark"], count: ["Kelebek Sayısı", "Number Of Moths"], history: ["Kuşaklar boyunca ortalama koyuluk", "Average darkness over the generations"], first: ["İlk Kuşak", "First Generation"], darkness: ["Koyuluk (%)", "Darkness (%)"],
  you: ["Kuş Sizsiniz", "You Are The Bird"], youText: ["Gördüğünüz kelebeklere hızla dokunun. En kolay hangilerini buluyorsunuz?", "Quickly tap the moths you see. Which are easiest to find?"],
  hunted: ["{n} Kelebek Avlandı", "{n} Moths Were Caught"], huntedText: ["Ortama uymayanlar daha çok avlandı. Hayatta kalanlar ürer, rengini yavrularına aktarır.", "Those that stand out were caught more often. The survivors breed and pass on their colour."],
  moved: ["Topluluk Değişiyor", "The Population Is Changing"], movedText: ["Renk değiştiren tek tek kelebekler değil, kuşaklar boyunca topluluktur.", "No single moth changes its colour; the population does, over generations."],
  fitted: ["Topluluk Ortama Uyum Sağladı", "The Population Has Adapted"], fittedText: ["Ortamı değiştirin: aynı renk şimdi bir dezavantaj olabilir.", "Change the surroundings: the same colour may now be a drawback."],
  stuck: ["Değişim Çok Yavaş", "Hardly Any Change"], stuckText: ["Çeşitlilik azsa seçilecek farklı renk de yoktur; topluluk uyum sağlayamaz.", "Without variation there is nothing to select from, and the population cannot adapt."],
  moth: ["Kelebek, koyuluk %{n}", "Moth, darkness {n}%"], scene: ["{name} üzerinde {n} kelebek", "{n} moths on: {name}"],
  hint: ["Kelebeklere dokunarak ya da kuşla avlanın, sonra sonraki kuşağa geçin. Topluluk uyum sağlayınca ortamı değiştirin.", "Hunt by tapping or with the bird, then go to the next generation. When the population has adapted, change the surroundings."],
  note: ["Örnek, İngiltere’de sanayi isiyle kararan ağaçlarda koyu biçimi artan biber güvesine (Biston betularia) benzetilmiştir; orada rengi başlıca bir gen belirler, burada renk pek çok genin etkisiyle kademeli değişir. Kuşun avlama olasılığı kelebeğin zemine göre ne kadar göze çarptığına bağlıdır; her kuşakta 30 kelebekten yaklaşık 15’i avlanır, kalanlar eşeysiz ürer gibi sayıyı 30’a tamamlar. Yavruların rengi ana babadan rastgele, ortama göre yönlenmeden sapar. Küçük topluluklarda rastlantı da (genetik sürüklenme) etkilidir.", "Modelled on the peppered moth (Biston betularia), whose dark form spread in England where soot had blackened the trees; there one gene decides, here many genes change the shade by steps. How likely the bird catches a moth depends on how much it stands out; about 15 of 30 are caught in each generation and the rest breed back to 30, drawn as having one parent. The young differ at random, never towards what would be useful. In small populations chance (genetic drift) matters too."],
};
const ids = Object.keys(grounds);
const fields = settings({ ground: oneOf(...ids), vary: range(0, 10) });
const PAUSE = 750; // ms between two steps when it plays by itself
const begin = (ground, vary) => { const list = founders(); return { ground, vary, list, generation: 0, first: bins(list), history: [[Math.round(mean(list) * 1000) / 1000, ground]], play: null }; };
const eatenOf = (list) => list.filter((one) => one.eaten).length;
function bred(s) {
  const list = offspring(s.list, s.vary);
  return { ...s, list, generation: s.generation + 1, history: [...s.history, [Math.round(mean(list) * 1000) / 1000, s.ground]].slice(-61) };
}
const caught = (s) => ({ ...s, list: hunted(s.list, s.ground, Math.max(0, TAKEN - eatenOf(s.list))) });
export const def = {
  id: "naturalselection",
  words,
  quiet: ["tick"],
  initial: () => begin("soot", 4),
  check: (s) => (fields.check(s) && Array.isArray(s.list) && s.list.length === COUNT && s.list.every((one) => within(one.x, 0, WIDTH) && within(one.y, 0, HEIGHT) && within(one.turn, 0, 360) && within(one.c, 0, 1) && typeof one.eaten === "boolean") && Number.isInteger(s.generation) && within(s.generation, 0, 1e6)
    && Array.isArray(s.first) && s.first.length === BINS && s.first.every((n) => within(n, 0, COUNT)) && Array.isArray(s.history) && s.history.length > 0 && s.history.length <= 61 && s.history.every(([m, g]) => within(m, 0, 1) && ids.includes(g)) && (s.play === null || within(s.play, 0, 1e15)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "eat": return Number.isInteger(value) && s.list[value] && !s.list[value].eaten && eatenOf(s.list) < COUNT - 4 ? { ...s, list: s.list.map((one, n) => (n === value ? { ...one, eaten: true } : one)) } : s;
      case "hunt": return eatenOf(s.list) < TAKEN ? caught(s) : s;
      case "next": return eatenOf(s.list) ? bred(s) : s;
      case "jump": { let out = s; for (let n = 0; n < 10; n += 1) out = bred(caught(out)); return { ...out, play: null }; }
      case "again": return begin(s.ground, s.vary);
      case "start": return s.play === null ? { ...s, play: serverNow() } : s;
      case "pause": return s.play === null ? s : { ...s, play: null };
      // `value`: the step it was meant for, so that two devices do not both take it.
      case "tick": return s.play !== null && value === s.play ? { ...(eatenOf(s.list) < TAKEN ? caught(s) : bred(s)), play: s.play + PAUSE } : s;
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => {
    const eaten = eatenOf(s.list);
    return [
      ...fields.controls(s, w, ["ground"]),
      { id: "hunt", type: "button", label: w("hunt"), icon: PiBirdBold, main: eaten < TAKEN && s.play === null, disabled: eaten >= TAKEN || s.play !== null },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: eaten >= TAKEN && s.play === null, disabled: !eaten || s.play !== null },
      runButton(w, s.play !== null, s.play !== null), { id: "jump", type: "button", label: w("jump"), icon: PiFastForwardBold }, { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      ...fields.controls(s, w, ["vary"]),
    ];
  },
};

const SHADES = [[0, "#f3efe4"], [0.08, "#eeeadd"], [0.36, "#d6b685"], [0.66, "#77502f"], [0.95, "#2f2a27"], [1, "#211d1b"]];
const shadeOf = (c) => colourAt(SHADES, c);
// A moth at rest, seen from above, wings spread; its head points up.
const Moth = memo(function Moth({ x, y, turn, c, eaten, seed }) {
  const base = shadeOf(c), dark = mixed(base, "#120d0a", 0.34), pale = mixed(base, "#fffaf0", c > 0.8 ? 0.16 : 0.3);
  const wing = "M-1 -8C-9 -15 -22 -17 -29 -13C-29 -5 -24 2 -17 5C-10 6 -4 3 -1 0Z", hind = "M-1 -1C-7 3 -14 5 -18 5C-19 12 -12 17 -6 14C-3 11 -1 7 -1 4Z";
  const dots = Array.from({ length: 7 }, (_, n) => [-5 - pseudo(seed + n, 2) * 18, -11 + pseudo(seed + n, 3) * 12, 0.7 + pseudo(seed + n, 4) * 1.3]);
  return (
    <g className="lab-ns-moth" data-eaten={eaten || undefined} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <ellipse cx="1.500" cy="2" rx="24" ry="11" fill="#0b0705" opacity=".13" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={hind} fill={mixed(base, dark, 0.25)} stroke={dark} strokeWidth=".6" /><path d={wing} fill={base} stroke={dark} strokeWidth=".7" />
          <path d="M-26 -12C-20 -7 -15 -3 -14 4M-18 -15C-13 -9 -9 -4 -8 4" fill="none" stroke={dark} strokeWidth="1.100" opacity=".65" /><path d="M-22 -14C-17 -8 -12 -3 -11 4" fill="none" stroke={pale} strokeWidth="1.200" opacity=".8" />
          {dots.map(([a, b, r], n) => <circle key={n} cx={a} cy={b} r={r} fill={n % 3 ? dark : pale} opacity=".75" />)}
        </g>
      ))}
      <path d="M-1 -12q-3 -6 -7 -8M1 -12q3 -6 7 -8" stroke={dark} strokeWidth=".9" fill="none" /><ellipse cy="-1" rx="2.800" ry="10.500" fill={dark} /><ellipse cy="-8.500" rx="3.400" ry="3.600" fill={mixed(base, dark, 0.55)} />
    </g>
  );
});

export default function Naturalselection() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const id = useIds();
  const url = usePainted(`moth-${s.ground}`, WIDTH, HEIGHT, moths[s.ground]);
  const { play } = s;
  useEffect(() => {
    if (play === null || tool.watching) return undefined;
    const timer = setTimeout(() => act("tick", play), Math.max(120, Math.min(PAUSE, play + PAUSE - serverNow())));
    return () => clearTimeout(timer);
  }, [play, act, tool.watching]);
  const eaten = eatenOf(s.list);
  const living = s.list.filter((one) => !one.eaten);
  const now = bins(living), average = mean(living);
  const near = Math.abs(average - grounds[s.ground]) < 0.13 && spreadOf(living) < 0.2;
  const head = eaten && play === null ? "hunted" : near ? "fitted" : s.generation === 0 ? "you" : s.generation > 3 && spreadOf(living) < 0.045 ? "stuck" : "moved";
  const tallest = Math.max(8, ...now, ...s.first);
  const top = Math.ceil(tallest / 4) * 4;
  const from = s.generation - s.history.length + 1;
  return (
    <Lab tool={tool} drag={{ x: "vary" }} hint={w("hint")} note={w("note")}>
      <Say head={w(head, { n: eaten })} tone={head === "fitted" ? "good" : undefined}>{w(`${head}Text`)}</Say>
      <div className="lab-ns-two" style={{ "--side": "18rem" }}>
        <Canvas width={WIDTH} height={HEIGHT} label={w("scene", { name: w(s.ground), n: living.length })} className="lab-ns-own">
          <defs><clipPath id={id("c")}><rect width={WIDTH} height={HEIGHT} rx="14" /></clipPath></defs>
          <g clipPath={`url(#${id("c")})`}>
            <rect width={WIDTH} height={HEIGHT} fill={shadeOf(grounds[s.ground])} />
            {url && <image href={url} width={WIDTH} height={HEIGHT} preserveAspectRatio="none" />}
            {s.list.map((one, n) => (
              <Spot key={`${s.generation}-${n}`} label={w("moth", { n: Math.round(one.c * 100) })} onPress={tool.watching || one.eaten ? null : () => act("eat", n)}>
                {!one.eaten && <circle cx={one.x} cy={one.y} r="25" fill="transparent" />}<Moth {...one} seed={n * 11 + s.generation} />
              </Spot>
            ))}
          </g>
        </Canvas>
        <div className="lab-ns-side">
          <Facts items={[{ label: w("generation"), value: number(s.generation, 0) }, { label: w("left"), value: `${living.length} / ${COUNT}` }, { label: w("shade"), value: new Intl.NumberFormat(tool.locale, { style: "percent" }).format(average), color: shadeOf(average) }, { label: w("spread"), value: number(spreadOf(living) * 100) }]} />
          <Canvas width={290} height={176} label={w("histogram")} className="lab-ns-own">
            <T x="34" y="18" anchor="start" size="s">{w("count")}</T>
            {[0, 0.5, 1].map((part) => <g key={part}><path d={`M34 ${136 - part * 106}H280`} stroke="#e6ecf3" /><T x="28" y={140 - part * 106} anchor="end" size="s" soft>{top * part}</T></g>)}
            {now.map((n, k) => { const x = 36 + k * 24.4; return <g key={k}><rect x={x + 1.500} y={136 - (n / top) * 106} width="21.400" height={(n / top) * 106} rx="3" fill={shadeOf((k + 0.5) / BINS)} stroke="#64748b" strokeWidth="1" style={{ transition: "all .4s" }} />{s.generation > 0 && <path d={`M${x} ${136 - (s.first[k] / top) * 106}h24.400`} stroke="#dc2626" strokeWidth="2.500" strokeDasharray="4 3" />}</g>; })}
            <path d="M34 136H282" stroke="#64748b" strokeWidth="2" /><path d={`M${36 + grounds[s.ground] * 244} 139l6 9h-12Z`} fill="rgb(var(--brand-600))" />
            <T x="158" y="164" size="s">{w("colours")}</T>{s.generation > 0 && <T x="280" y="18" anchor="end" size="s" color="#dc2626">{`- - ${w("first")}`}</T>}
          </Canvas>
          <Canvas width={290} height={150} label={w("history")} className="lab-ns-own">
            <Graph x={34} y={30} w={244} h={74} x0={from} x1={Math.max(s.generation, from + 10)} y1={100} stepX={Math.max(5, Math.ceil(Math.max(10, s.history.length) / 25) * 5)} stepY={50} nameX={w("generation")} nameY={w("darkness")} number={(v) => number(v, 0)}>
              {(X, Y) => (
                <>
                  {s.history.map(([, g], n) => n > 0 && <path key={n} d={`M${X(from + n - 1)} ${Y(grounds[g] * 100)}H${X(from + n)}`} stroke={shadeOf(grounds[g])} strokeWidth="7" opacity=".5" />)}
                  <polyline points={line(s.history.map(([m], n) => [X(from + n), Y(m * 100)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="3" /><circle cx={X(s.generation)} cy={Y(s.history.at(-1)[0] * 100)} r="5.500" fill="#dc2626" stroke="#fff" strokeWidth="2" />
                </>
              )}
            </Graph>
          </Canvas>
        </div>
      </div>
    </Lab>
  );
}
