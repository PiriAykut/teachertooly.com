/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newscience.css";
import { useReducer, useRef } from "react";
import { PiFlaskBold, PiPencilSimpleLineBold, PiTrashBold } from "react-icons/pi";
import { Canvas, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { ease, pseudo } from "./chem.logic";
import { Graph, line, Say, useIds } from "./chemParts";
import { enzymes, KI, KM, rate, ruinAt, turnover, unfolded } from "./enzyme.logic";
import { flag, oneOf, range, settings, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, T, useNumber } from "./scienceParts";

const words = {
  ...runWords, kind: ["Enzim", "Enzyme"], amylase: ["Amilaz", "Amylase"], pepsin: ["Pepsin", "Pepsin"], trypsin: ["Tripsin", "Trypsin"], catalase: ["Katalaz", "Catalase"], thermolysin: ["Termolizin", "Thermolysin"],
  amylaseText: ["Tükürükteki amilaz nişastayı maltoza parçalar.", "Amylase in saliva splits starch into maltose."], pepsinText: ["Midedeki pepsin proteinleri parçalar; asit ister.", "Pepsin in the stomach splits proteins; it needs acid."], trypsinText: ["İnce bağırsakta çalışan tripsin proteinleri parçalar; hafif baz ister.", "Trypsin works in the small intestine on proteins; it likes a weak base."], catalaseText: ["Karaciğerdeki katalaz hidrojen peroksidi su ve oksijene ayırır.", "Catalase in the liver splits hydrogen peroxide into water and oxygen."], thermolysinText: ["Sıcak ortamda yaşayan bir bakterinin enzimi: 70 °C’de bile bozulmaz.", "From a heat-loving bacterium: not even 70 °C spoils it."],
  starch: ["Nişasta", "Starch"], maltose: ["Maltoz", "Maltose"], protein: ["Protein", "Protein"], peptide: ["Peptit", "Peptide"], peroxide: ["H₂O₂", "H₂O₂"], water: ["Su + O₂", "Water + O₂"],
  T: ["Sıcaklık (°C)", "Temperature (°C)"], pH: ["pH", "pH"], S: ["Substrat Miktarı", "Amount Of Substrate"], E: ["Enzim Sayısı", "Number Of Enzymes"], block: ["İnhibitör", "Inhibitor"], none: ["Yok", "None"], rival: ["Yarışmalı", "Competitive"], other: ["Yarışmasız", "Non-Competitive"],
  chart: ["Grafik", "Graph"], byT: ["Sıcaklık", "Temperature"], bypH: ["pH", "pH"], byS: ["Substrat", "Substrate"], curve: ["Eğriyi Göster", "Show The Curve"], mark: ["Ölçümü Kaydet", "Record"], wipe: ["Kayıtları Sil", "Clear Records"], fresh: ["Yeni Enzim Koy", "Put In New Enzymes"],
  rate: ["Tepkime Hızı", "Speed Of Reaction"], best: ["En Uygun Sıcaklık", "Best Temperature"], bestPH: ["En Uygun pH", "Best pH"], active: ["Aktif Merkez", "Active Site"], rateAxis: ["Hız", "Speed"],
  well: ["Enzim Çok Hızlı", "The Enzyme Is Fast"], wellText: ["Koşullar en uygun değere yakın.", "The conditions are close to the best."], some: ["Enzim Çalışıyor", "The Enzyme Works"], someText: ["Koşulları değiştirerek hızı artırabilirsiniz.", "Change the conditions to make it faster."],
  cold: ["Çok Soğuk: Enzim Yavaş", "Too Cold: The Enzyme Is Slow"], coldText: ["Tanecikler yavaş, çarpışma az. Enzim bozulmaz; ısınınca yeniden çalışır.", "Particles move slowly and meet rarely. The enzyme is not spoilt; warmed up, it works again."], hot: ["Çok Sıcak: Yapı Bozuluyor", "Too Hot: The Shape Is Going"], hotText: ["Aktif merkezin şekli bozuluyor, substrat oturamıyor.", "The active site loses its shape and the substrate no longer fits."],
  ruined: ["Enzim Bozuldu (Denatürasyon)", "The Enzyme Is Denatured"], ruinedText: ["Soğutsanız da eski şekline dönmez. Yeni enzim koyun.", "Cooling does not bring the shape back. Put in new enzymes."], acid: ["pH Uygun Değil", "The Wrong pH"], acidText: ["Bu enzim pH {n} dolayında çalışır; burada aktif merkezin yükleri ve şekli değişir.", "This enzyme works at about pH {n}; here its active site changes."], empty: ["Substrat Yok", "No Substrate"], emptyText: ["Enzimin parçalayacağı madde kalmadı.", "There is nothing for the enzyme to split."],
  stopped: ["İnhibitör Engelliyor", "The Inhibitor Blocks It"], rivalText: ["İnhibitör substrata benzer, aktif merkeze oturur. Substrat artınca etkisi azalır.", "It resembles the substrate and takes the active site. More substrate weakens its effect."], otherText: ["İnhibitör başka bir yere bağlanıp aktif merkezi bozar. Substratı artırmak işe yaramaz.", "It binds elsewhere and distorts the active site. More substrate does not help."],
  scene: ["Substratlar enzimin aktif merkezine oturup parçalanıyor", "Substrates fit into the active site of an enzyme and are split"], graph: ["Tepkime hızının grafiği", "Graph of the speed of reaction"],
  hint: ["Önce sıcaklığı yavaşça artırın, sonra pH’yi değiştirin. Eğriyi gizleyip ölçümlerinizle kendiniz çizebilirsiniz.", "First raise the temperature slowly, then change the pH. Hide the curve and find it yourself from your measurements."],
  note: ["Şekiller anahtar – kilit uyumunu anlatan bir modeldir; gerçek enzimler substrata göre biraz şekil değiştirir (uyarılmış uyum) ve saniyede yüzlerce, katalazda milyonlarca molekül işler. Sıcaklık eğrisi her 10 °C’de iki kat hızlanma ve en uygun sıcaklıktan sonra bozulma ile, substrat eğrisi Michaelis – Menten denklemiyle (Km = 4 birim) hesaplanır. En uygun değerler ders kitaplarındaki yaklaşık değerlerdir. Hız, doymuş 5 enzimin en yüksek hızının yüzdesidir; substratın azalmadığı kabul edilir. Gerçekte kısa süreli ya da hafif bozulma geri dönebilir.", "The shapes are a lock-and-key model; real enzymes adapt a little to the substrate (induced fit) and handle hundreds, catalase millions, of molecules a second. The temperature curve doubles for every 10 °C and falls as the enzyme unfolds; the substrate curve is Michaelis – Menten with Km = 4 units. The best values are the approximate ones of school books. Speed is a percentage of the top speed of 5 saturated enzymes; the substrate is taken not to run out. Brief or slight unfolding can in reality be undone."],
};
const made = { amylase: ["starch", "maltose", "#f4b942", "#e08e1b"], pepsin: ["protein", "peptide", "#7cc4a4", "#3c9c77"], trypsin: ["protein", "peptide", "#7cc4a4", "#3c9c77"], catalase: ["peroxide", "water", "#f08a8a", "#d14b4b"], thermolysin: ["protein", "peptide", "#7cc4a4", "#3c9c77"] };
const spans = { T: [0, 100, 1, 20], pH: [0, 14, 0.5, 2], S: [0, 20, 1, 5] };
const fields = settings({ kind: oneOf(...Object.keys(enzymes)), T: range(...spans.T.slice(0, 3)), pH: range(...spans.pH.slice(0, 3)), S: range(...spans.S.slice(0, 3)), E: range(1, 5), block: oneOf("none", "rival", "other"), chart: oneOf("T", "pH", "S"), curve: flag, run: flag, ruined: flag });
const goodMark = (m) => ["T", "pH", "S"].includes(m.by) && within(m.x, 0, 100) && within(m.y, 0, 110);
export const def = {
  id: "enzyme",
  words,
  initial: () => ({ kind: "amylase", T: 37, pH: 7, S: 12, E: 4, block: "none", chart: "T", curve: true, run: true, ruined: false, marks: [] }),
  check: (s) => (fields.check(s) && Array.isArray(s.marks) && s.marks.length <= 16 && s.marks.every(goodMark) && (s.ruined || s.T < ruinAt(s.kind)) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      case "start": return s.run ? s : { ...s, run: true };
      case "pause": return s.run ? { ...s, run: false } : s;
      case "fresh": return s.ruined ? { ...s, ruined: false, T: Math.min(s.T, enzymes[s.kind].T) } : s;
      case "mark": return { ...s, marks: [...s.marks, { by: s.chart, x: s[s.chart], y: Math.round(rate(s) * 10) / 10 }].slice(-16) };
      case "wipe": return s.marks.length ? { ...s, marks: [] } : s;
      case "run": case "ruined": return s;
      default: {
        const next = fields.put(s, action, value);
        if (next === s) return s;
        // Another enzyme comes at its own best place.
        if (action === "kind") return { ...next, T: enzymes[value].T, pH: enzymes[value].pH, ruined: false, marks: [] };
        // The graph follows what is being changed; points taken under other conditions go.
        if (["T", "pH", "S"].includes(action)) return { ...next, chart: action, ruined: s.ruined || next.T >= ruinAt(s.kind), marks: s.marks.filter((m) => m.by === action) };
        return ["E", "block"].includes(action) ? { ...next, marks: [] } : next;
      }
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["kind"]),
    s.ruined && { id: "fresh", type: "button", label: w("fresh"), icon: PiFlaskBold, main: true },
    runButton(w, s.run, !s.ruined),
    { id: "mark", type: "button", label: w("mark"), icon: PiPencilSimpleLineBold }, { id: "wipe", type: "button", label: w("wipe"), icon: PiTrashBold, disabled: !s.marks.length },
    ...fields.controls(s, w, ["T", "pH", "S", "E", "block", "chart", "curve"], { chart: (one) => w(`by${one}`) }),
  ].filter(Boolean),
};

const W = 440, H = 360;
// The outline of an enzyme, whole and unfolded: the same points, so one turns into the other.
const WHOLE = [-52, 2, -52, -24, -44, -37, -27, -38, -25, -22, -25, -13, -24, -11, -14, -3, -6, -4, 0, -12, 6, -4, 14, -3, 24, -11, 25, -13, 25, -22, 27, -38, 44, -37, 52, -24, 52, 2, 52, 30, 30, 42, 0, 42, -30, 42, -52, 30, -52, 2];
const LOOSE = [-60, 8, -66, -14, -40, -18, -30, -30, -18, -44, -2, -34, -12, -20, -20, -8, 2, 2, 8, -16, 12, -30, 30, -40, 34, -24, 36, -12, 48, -30, 62, -26, 60, -6, 46, -2, 56, 14, 66, 34, 34, 28, 14, 44, -10, 56, -40, 24, -60, 8];
const outline = (u) => { const p = WHOLE.map((v, n) => (v + (LOOSE[n] - v) * u).toFixed(1)); let d = `M${p[0]} ${p[1]}`; for (let n = 2; n + 5 < p.length; n += 6) d += `C${p.slice(n, n + 6).join(" ")}`; return `${d}Z`; };
// The two halves of a substrate, as they sit in the active site.
const HALF = ["M-23 -42Q-23 -50 -15 -50H-1V-12Q-7 -4 -14 -4Q-22 -6 -23 -13Z", "M23 -42Q23 -50 15 -50H1V-12Q7 -4 14 -4Q22 -6 23 -13Z"];
const SPOTS = [[104, 122], [334, 126], [222, 218], [84, 292], [352, 296]];

export default function Enzyme() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const number = useNumber(tool);
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent" });
  const id = useIds();
  const [, draw] = useReducer((n) => n + 1, 0);
  // Where each enzyme is in its round: substrate comes, sits, is split, the parts leave.
  const live = useRef(null);
  live.current ??= { time: 20, rounds: SPOTS.map((_, n) => ({ u: (n * 0.37 + 0.3) % 1, n: n * 7, stuck: false })) };
  const own = turnover({ ...s, block: "none" });
  const taken = s.block === "rival" ? (6 / KI) / (1 + 6 / KI + s.S / KM) : s.block === "other" ? 0.75 : 0;
  useFrame(s.run && !stillness(), (dt) => {
    const now = live.current;
    now.time += dt * (0.25 + s.T / 60);
    for (const one of now.rounds) {
      one.u += dt * 0.62 * (one.stuck ? 0.45 : own);
      if (one.u >= 1) { one.u %= 1; one.n += 1; one.stuck = pseudo(one.n, 9) < taken; }
      if (!taken) one.stuck = false;
    }
    draw();
  });
  const { time, rounds } = live.current;
  const [from, to, light, deep] = made[s.kind];
  const look = enzymes[s.kind];
  const loose = unfolded(s);
  const shape = outline(loose);
  const speed = rate(s);
  const [x0, x1, , stepX] = spans[s.chart];
  const points = Array.from({ length: 101 }, (_, n) => { const x = x0 + ((x1 - x0) * n) / 100; return [x, rate({ ...s, [s.chart]: x, ruined: false })]; });
  const away = Math.abs(s.pH - look.pH) / look.wide;
  const head = s.ruined ? "ruined" : s.S === 0 ? "empty" : s.T > look.T + 4 ? "hot" : away > 1.1 ? "acid" : s.T < look.T - 17 ? "cold" : s.block !== "none" ? "stopped" : own > 0.6 ? "well" : "some";
  const body = head === "stopped" ? w(`${s.block}Text`) : w(`${head}Text`, { n: number(look.pH) });
  const drift = (n, k) => Math.sin(time * (0.5 + pseudo(n, k) * 0.5) + n * 2.1 + k) * 13;
  const free = Array.from({ length: s.S }, (_, n) => [28 + ((n * 0.618 + 0.45) % 1) * (W - 56) + drift(n, 1), 62 + ((n * 0.7549 + 0.1) % 1) * (H - 96) + drift(n, 2), pseudo(n, 23) * 360 + time * 12]);
  const sub = ({ gap = 0, size = 1 }) => <g transform={size === 1 ? undefined : `scale(${size}) translate(0 27)`}><path d={HALF[0]} transform={`translate(${-gap} 0)`} fill={light} stroke={deep} strokeWidth="2" /><path d={HALF[1]} transform={`translate(${gap} 0)`} fill={deep} stroke={deep} strokeWidth="2" fillOpacity=".8" /></g>;
  return (
    <Lab tool={tool} drag={{ x: "T", y: "S" }} more={["wipe", "E", "chart"]} hint={w("hint")} note={w("note")}>
      <Say head={w(head)} tone={["ruined", "hot", "acid"].includes(head) ? "bad" : head === "well" ? "good" : undefined}>{body}</Say>
      <div className="lab-ns-two" style={{ "--side": "18rem" }}>
        <Canvas width={W} height={H} label={w("scene")} className="lab-ns-own">
          <defs>
            <linearGradient id={id("bg")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.T > look.T + 4 ? "#fff1e8" : s.T < 15 ? "#e6f2ff" : "#f2f8fb"} /><stop offset="1" stopColor={s.T > look.T + 4 ? "#ffd9c2" : s.T < 15 ? "#c9e1fb" : "#dbeaf1"} /></linearGradient>
            <radialGradient id={id("e")} cx=".36" cy=".3" r=".9"><stop offset="0" stopColor="#fff" stopOpacity=".75" /><stop offset=".35" stopColor={look.face} /><stop offset="1" stopColor={look.edge} /></radialGradient>
          </defs>
          <rect width={W} height={H} rx="14" fill={`url(#${id("bg")})`} />
          {free.map(([x, y, turn], n) => <g key={n} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`} opacity=".62">{sub({ size: 0.46 })}</g>)}
          {s.block !== "none" && Array.from({ length: 6 }, (_, n) => <g key={n} transform={`translate(${(40 + pseudo(n, 31) * (W - 80) + drift(n, 3)).toFixed(1)} ${(56 + pseudo(n, 32) * (H - 100) + drift(n, 4)).toFixed(1)}) scale(.46)`} opacity=".8">{s.block === "rival" ? <path d={`${HALF[0]}${HALF[1]}`} fill="#475569" stroke="#1e293b" strokeWidth="3" /> : <path d="M0 -22L20 12H-20Z" fill="#475569" stroke="#1e293b" strokeWidth="3" strokeLinejoin="round" />}</g>)}
          {SPOTS.slice(0, s.E).map(([x, y], n) => {
            const { u, n: turn, stuck } = rounds[n];
            const rival = stuck && s.block === "rival", bent = stuck && s.block === "other";
            const come = ease(Math.min(1, u / 0.34)), part = ease(Math.max(0, (u - 0.58) / 0.14)), leave = ease(Math.max(0, (u - 0.68) / 0.32));
            const side = pseudo(turn, 5) * 130 - 65;
            const on = s.S > 0 && own > 0.004 && loose < 0.75 && !bent;
            const hug = u > 0.34 && u < 0.62 && on ? 1.04 : 1;
            return (
              <g key={n} transform={`translate(${x + drift(n, 7) * 0.35} ${y + drift(n, 8) * 0.35}) rotate(${(drift(n, 9) * 0.5).toFixed(1)})`}>
                <path d={bent ? outline(0.55) : shape} transform={`translate(3 5) scale(${hug})`} fill="#0f172a" opacity=".14" />
                {on && !rival && (
                  <>
                    {leave < 1 && [0, 1].map((k) => <path key={k} d={HALF[k]} transform={`translate(${((1 - come) * side + (k ? 1 : -1) * (part * 7 + leave * 46)).toFixed(1)} ${((1 - come) * -70 - part * 4 - leave * 58).toFixed(1)}) rotate(${((1 - come) * side * 0.5 + (k ? 1 : -1) * leave * 50).toFixed(1)})`} fill={k ? deep : light} fillOpacity={k ? 0.85 : 1} stroke={deep} strokeWidth="2" opacity={Math.min(1, u * 7, (1 - leave) * 2.5)} />)}
                    {part > 0 && part < 1 && [-1, 0, 1].map((k) => <path key={k} d={`M${k * 7} -54l${k * 7} -13`} stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" opacity={1 - part} />)}
                  </>
                )}
                {rival && <path d={`${HALF[0]}${HALF[1]}`} transform={`translate(${((1 - come) * side).toFixed(1)} ${((1 - come) * -70 - leave * 60).toFixed(1)})`} fill="#475569" stroke="#1e293b" strokeWidth="2" opacity={Math.min(1, u * 7, (1 - leave) * 2.5)} />}
                <path d={bent ? outline(0.55) : shape} transform={`scale(${hug})`} fill={`url(#${id("e")})`} stroke={look.edge} strokeWidth="2.500" strokeLinejoin="round" />
                {bent && <path d="M-52 -2L-74 -14V12Z" fill="#475569" stroke="#1e293b" strokeWidth="2" strokeLinejoin="round" />}
                <T y="27" size="s" color="#fff">{w(s.kind)}</T>
              </g>
            );
          })}
          <g transform="translate(12 12)"><rect width="196" height="30" rx="10" fill="#fff" opacity=".86" /><g transform="translate(20 15)">{sub({ size: 0.38 })}</g><T x="36" y="20" anchor="start" size="s">{`${w(from)}  →  ${w(to)}`}</T></g>
        </Canvas>
        <div className="lab-ns-side">
          <Facts items={[{ label: w("rate"), value: percent.format(speed / 100), color: deep }, { label: w("best"), value: `${look.T} °C` }, { label: w("bestPH"), value: number(look.pH) }]} />
          <Canvas width={290} height={222} label={w("graph")} className="lab-ns-own">
            <Graph x={38} y={32} w={236} h={140} x0={x0} x1={x1} y1={100} stepX={stepX} stepY={20} nameX={w(s.chart)} nameY={`${w("rateAxis")} (%)`} number={(v) => number(v)}>
              {(X, Y) => (
                <>
                  {s.curve && <><path d={`M${X(x0)} ${Y(0)}L${line(points.map(([x, y]) => [X(x), Y(y)]))}L${X(x1)} ${Y(0)}Z`} fill="rgb(var(--brand-400))" opacity=".18" /><polyline points={line(points.map(([x, y]) => [X(x), Y(y)]))} fill="none" stroke="rgb(var(--brand-600))" strokeWidth="3" /></>}
                  {s.marks.filter((m) => m.by === s.chart).map((m, n) => <circle key={n} cx={X(m.x)} cy={Y(m.y)} r="5" fill="#fff" stroke="#0f766e" strokeWidth="3" />)}
                  <circle cx={X(s[s.chart])} cy={Y(speed)} r="7.500" fill="#dc2626" stroke="#fff" strokeWidth="2.500" />
                </>
              )}
            </Graph>
          </Canvas>
          <p className="lab-sc-note">{w(`${s.kind}Text`)}</p>
        </div>
      </div>
    </Lab>
  );
}
