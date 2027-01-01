/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./fields.css";
import { useRef, useState } from "react";
import { PiArrowFatLineRightBold, PiEraserBold, PiHandGrabbingBold, PiHandPointingBold, PiLightningBold } from "react-icons/pi";
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, Spot, T } from "./scienceParts";
import { BALLOON, grounded, hang, leafAngle, letGo, MOST, onSweater, scopeAt, shiftAt, STRING, SWEATER, WALL } from "./staticelectricity.logic";

const words = {
  topic: ["Deney", "Experiment"], balloon: ["Balon Ve Kazak", "Balloon And Sweater"], pair: ["Asılı İki Balon", "Two Hanging Balloons"], scope: ["Elektroskop", "Electroscope"],
  rub: ["Kazağa Sürt", "Rub On The Sweater"], toWall: ["Duvara Götür", "Take It To The Wall"], empty: ["Yükleri Sıfırla", "Discharge"], charges: ["Yükleri Göster", "Show Charges"],
  left: ["Soldaki Balon", "Left Balloon"], right: ["Sağdaki Balon", "Right Balloon"],
  rod: ["Çubuk", "Rod"], minus: ["Eksi (Ebonit)", "Negative (Ebonite)"], plus: ["Artı (Cam)", "Positive (Glass)"], near: ["Çubuğu Yaklaştır", "Bring The Rod Near"], touch: ["Çubukla Dokun", "Touch With The Rod"], ground: ["Parmakla Dokun (Topraklama)", "Touch With A Finger (Grounding)"],
  onBalloon: ["Balonun Yükü", "Charge Of The Balloon"], onSweater: ["Kazağın Yükü", "Charge Of The Sweater"], moved: ["Geçen Elektron", "Electrons Moved"], force: ["Kuvvet", "Force"], swing: ["İplerin Açısı", "Angle Of The Strings"], own: ["Elektroskobun Toplam Yükü", "Total Charge Of The Electroscope"], knob: ["Topuz", "Knob"], leaves: ["Yapraklar", "Leaves"],
  neutral: ["Nötr", "Neutral"], pull: ["Çekme", "Attraction"], push: ["İtme", "Repulsion"], none: ["Yok", "None"],
  startText: ["Balonu kazağa sürtün. Şimdi ikisi de nötr: artı ve eksi yükleri eşit.", "Rub the balloon on the sweater. Both are neutral now: as many plus as minus charges."],
  rubText: ["Sürtünürken elektronlar kazaktan balona geçer: balon eksi, kazak artı yüklenir. Artı yükler yer değiştirmez.", "While they rub, electrons pass from the sweater to the balloon: it turns negative, the sweater positive. Plus charges do not move."],
  wallText: ["Balon, nötr duvardaki elektronları iter; yüzeyde artı yükler kalır ve balonu çeker. Balon duvara yapışır!", "The balloon pushes the electrons of the neutral wall away; the plus charges left at the surface attract it. It sticks!"],
  sweaterText: ["Zıt yükler birbirini çeker: eksi balon, artı kazağa doğru gider.", "Opposite charges attract: the negative balloon is drawn to the positive sweater."],
  sameText: ["Aynı cins yükler birbirini iter. Yük arttıkça ipler daha çok açılır.", "Like charges repel. The more charge, the wider the strings open."], unlikeText: ["Zıt cins yükler birbirini çeker.", "Unlike charges attract."], halfText: ["Yüklü cisim nötr cismi de çeker: nötr balondaki yükler biraz kayar (kutuplanma).", "A charged object attracts a neutral one too: the charges in the neutral balloon shift a little (polarisation)."], calmText: ["İki balon da nötr: aralarında elektriksel kuvvet yok.", "Both balloons are neutral: there is no electric force between them."],
  scopeFree: ["Çubuğu topuza yaklaştırın; yapraklar açılacak.", "Bring the rod near the knob; the leaves will open."], scopeNear: ["Etkiyle elektriklenme: çubuk aynı cins yükleri yapraklara iter, yapraklar birbirini iter. Toplam yük değişmez.", "Induction: the rod drives like charges into the leaves and they repel each other. The total charge does not change."], scopeOwn: ["Elektroskop yüklü: çubuk uzakta olsa da yapraklar açık durur.", "The electroscope is charged: its leaves stay open even with the rod away."], scopeGround: ["Yapraklar kapandı: parmaktan yük geçti. Şimdi çubuğu uzaklaştırın; elektroskop çubuğa zıt yükle kalır.", "The leaves closed: charge passed through the finger. Now take the rod away; the electroscope keeps the opposite charge."],
  scene: ["Kazak, balon ve duvar; üzerlerindeki artı ve eksi yükler", "A sweater, a balloon and a wall with their plus and minus charges"], drag: ["Balon: sürükleyin", "Balloon: drag it"], sweater: ["Kazak", "Sweater"], wall: ["Duvar", "Wall"],
  hint: ["Balonu parmağınızla sürükleyin; kazağın üstünde ileri geri oynatın.", "Drag the balloon; move it back and forth on the sweater."],
  note: ["Yük sayıları temsilîdir; gerçekte sürtünmeyle milyarlarca elektron geçer. Hangi cismin elektron alacağı maddelerin türüne bağlıdır. Balonun havada durduğu varsayılır, yerçekimi gösterilmez. Nemli havada yükler çabuk kaybolur.", "The numbers of charges are symbolic; in reality billions of electrons pass. Which object takes electrons depends on the materials. The balloon is taken to float: gravity is not shown. In damp air charges leak away quickly."],
};
const signs = { minus: -1, plus: 1 };
const fields = settings({ topic: oneOf("balloon", "pair", "scope"), charges: flag, left: range(-8, 8), right: range(-8, 8), rod: oneOf("minus", "plus"), near: flag });
const START = { x: 400, y: 190 };
const scopeOf = (s) => ({ rod: signs[s.rod], near: s.near, own: s.own });
export const def = {
  id: "staticelectricity",
  words,
  initial: () => ({ topic: "balloon", charges: true, charge: 6, x: START.x, y: START.y, to: "rest", left: -5, right: -5, rod: "minus", near: false, own: 0 }),
  check: (s) => (fields.check(s) && Number.isInteger(s.charge) && within(s.charge, 0, MOST) && within(s.x, 0, 760) && within(s.y, 0, 380) && ["rest", "wall", "sweater"].includes(s.to) && Number.isInteger(s.own) && within(s.own, -8, 8) ? s : null),
  reduce(s, action, value) {
    switch (action) {
      // `rubbed`: electrons that came over during this move.
      case "move": return Number.isFinite(value?.x) && Number.isFinite(value?.y) ? { ...s, x: Math.round(clamp(value.x, 56, WALL - BALLOON.w)), y: Math.round(clamp(value.y, 70, 300)), to: "rest", charge: clamp(s.charge + (value.rubbed === true ? 1 : 0), 0, MOST) } : s;
      case "let": { const next = letGo(s, s.charge); return next.x === s.x && next.y === s.y && next.to === s.to ? s : { ...s, ...next }; }
      case "rub": return { ...s, x: SWEATER.x + 30 + ((s.charge * 29) % 60), y: 150 + ((s.charge * 37) % 90), to: "sweater", charge: Math.min(MOST, s.charge + 2) };
      case "toWall": return { ...s, y: 190, ...(s.charge ? { x: WALL - BALLOON.w, to: "wall" } : { x: WALL - BALLOON.w - 30, to: "rest" }) };
      case "empty":
        if (s.topic === "pair") return s.left || s.right ? { ...s, left: 0, right: 0 } : s;
        if (s.topic === "scope") return s.own || s.near ? { ...s, own: 0, near: false } : s;
        return { ...s, charge: 0, x: START.x, y: START.y, to: "rest" };
      case "touch": return { ...s, own: signs[s.rod] * 6, near: false };
      case "ground": return { ...s, own: grounded(scopeOf(s)) };
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => [
    ...fields.controls(s, w, ["topic"]),
    ...(s.topic === "balloon" ? [{ id: "rub", type: "button", label: w("rub"), icon: PiHandGrabbingBold, main: true, disabled: s.charge >= MOST }, { id: "toWall", type: "button", label: w("toWall"), icon: PiArrowFatLineRightBold }] : []),
    ...(s.topic === "scope" ? [...fields.controls(s, w, ["rod", "near"]), { id: "touch", type: "button", label: w("touch"), icon: PiLightningBold }, { id: "ground", type: "button", label: w("ground"), icon: PiHandPointingBold }] : []),
    { id: "empty", type: "button", label: w("empty"), icon: PiEraserBold },
    ...fields.controls(s, w, ["charges", ...(s.topic === "pair" ? ["left", "right"] : [])]),
  ],
};

const Charge = ({ x, y, plus, r = 8 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={plus ? "#dc2626" : "#2563eb"} stroke="#fff" strokeWidth="1.4" />
    <path d={plus ? `M${-r * 0.5} 0H${r * 0.5}M0 ${-r * 0.5}V${r * 0.5}` : `M${-r * 0.5} 0H${r * 0.5}`} stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
  </g>
);
// What a balloon has too much of sits near its skin.
const spots = Array.from({ length: MOST }, (_, n) => { const a = ((n * 5) % MOST) * ((2 * Math.PI) / MOST) - 1.3; return [Math.cos(a) * 42, Math.sin(a) * 44 + 1]; });
function Balloon({ charge, show, color = ["#fb7185", "#be123c"], id, lean = 0 }) {
  const pairs = 4;
  const extra = Math.abs(charge);
  return (
    <g>
      <defs><radialGradient id={`lab-fi-${id}`} cx=".35" cy=".28" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".22" stopColor={color[0]} /><stop offset="1" stopColor={color[1]} /></radialGradient></defs>
      <path d={`M0 ${BALLOON.h}l-8 12h16z`} fill={color[1]} />
      <path d={`M0 ${-BALLOON.h}C${BALLOON.w * 1.32} ${-BALLOON.h} ${BALLOON.w * 1.2} ${BALLOON.h * 0.42} 0 ${BALLOON.h}C${-BALLOON.w * 1.2} ${BALLOON.h * 0.42} ${-BALLOON.w * 1.32} ${-BALLOON.h} 0 ${-BALLOON.h}Z`} fill={`url(#lab-fi-${id})`} stroke={color[1]} strokeWidth="1.5" />
      {show && <g transform="translate(0 -12)">{Array.from({ length: pairs }, (_, n) => <g key={n}><Charge x={-20 + (n % 2) * 29} y={-16 + Math.floor(n / 2) * 28} plus r={6.5} /><Charge x={-9 + (n % 2) * 29 + lean} y={-14 + Math.floor(n / 2) * 28} r={6.5} /></g>)}{spots.slice(0, extra).map(([x, y], n) => <Charge key={n} x={x} y={y} plus={charge > 0} r={7.5} />)}</g>}
    </g>
  );
}

// 24 pairs on the sweater; the ones that lost their electron show only the plus.
const knit = Array.from({ length: 20 }, (_, n) => [-62 + (n % 4) * 41, -74 + Math.floor(n / 4) * 40]);
const order = Array.from({ length: 20 }, (_, n) => (n * 7 + 2) % 20);
const bricks = Array.from({ length: 22 }, (_, n) => [WALL + 16 + (n % 2) * 42, 24 + Math.floor(n / 2) * 32]);

function Rubbing({ tool }) {
  const { state: s, act, w } = tool;
  const [held, setHeld] = useState(false);
  const grab = useRef(null);
  const point = (kind, at) => {
    if (kind === "down") {
      if (Math.hypot((at.x - s.x) / BALLOON.w, (at.y - s.y) / BALLOON.h) > 1.3) return false;
      grab.current = { dx: at.x - s.x, dy: at.y - s.y, last: at, far: 0 };
      setHeld(true);
      return true;
    }
    const g = grab.current;
    if (kind === "move") {
      const next = { x: at.x - g.dx, y: at.y - g.dy };
      if (onSweater(next)) g.far += Math.hypot(at.x - g.last.x, at.y - g.last.y);
      g.last = at;
      const rubbed = g.far > 55;
      if (rubbed) g.far = 0;
      act("move", { ...next, rubbed });
    } else { setHeld(false); act("let"); }
    return true;
  };
  const taken = new Set(order.slice(0, s.charge));
  const slow = held ? undefined : { transition: "transform .8s cubic-bezier(.5,.05,.6,1)" };
  const key = (dx, dy) => { const next = { x: s.x + dx * 24, y: s.y + dy * 24 }; act("move", { ...next, rubbed: onSweater(next) }); if (!onSweater(next)) act("let"); };
  return (
    <Canvas width={740} height={368} label={w("scene")} onPoint={tool.watching ? undefined : point}>
      <defs>
        <linearGradient id="lab-fi-wool" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#34d399" /><stop offset="1" stopColor="#047857" /></linearGradient>
        <linearGradient id="lab-fi-air" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#eef6ff" /><stop offset="1" stopColor="#fdfbf5" /></linearGradient>
        <pattern id="lab-fi-knit" width="14" height="12" patternUnits="userSpaceOnUse"><path d="M0 0L7 7L14 0M0 8L7 15L14 8" fill="none" stroke="#064e3b" strokeWidth="1.5" opacity=".28" /></pattern>
      </defs>
      <rect width="740" height="368" fill="url(#lab-fi-air)" />
      <g transform={`translate(${SWEATER.x} ${SWEATER.y})`}>
        {["url(#lab-fi-wool)", "url(#lab-fi-knit)"].map((fill) => <path key={fill} d="M-36 -134Q0 -112 36 -134L72 -120Q96 -106 100 -70L108 62L78 66L76 130Q0 140 -76 130L-78 66L-108 62L-100 -70Q-96 -106 -72 -120Z" fill={fill} stroke="#065f46" strokeWidth="2.5" strokeLinejoin="round" />)}
        <path d="M-36 -134Q0 -112 36 -134L32 -144Q0 -126 -32 -144Z" fill="#059669" stroke="#065f46" strokeWidth="2.5" /><path d="M-78 66L-76 -40M78 66L76 -40" stroke="#065f46" strokeWidth="2" opacity=".6" />
        {s.charges && knit.map(([x, y], n) => <g key={n}><Charge x={x} y={y} plus />{!taken.has(n) && <Charge x={x + 17} y={y + 5} />}</g>)}
      </g>
      <rect x={WALL} width={740 - WALL} height="368" fill="#f3d9a4" /><path d={`M${WALL} 0V368`} stroke="#b98d3e" strokeWidth="5" />
      {s.charges && bricks.map(([x, y], n) => { const shift = shiftAt(s.charge, s, y); return <g key={n}><Charge x={x - 4} y={y} plus /><g style={slow} transform={`translate(${shift} 0)`}><Charge x={x + 9} y={y + 5} /></g></g>; })}
      <T x={SWEATER.x} y="360">{w("sweater")}</T><T x={WALL - 12} y="360" anchor="end">{w("wall")}</T>
      <g style={{ ...slow, transform: `translate(${s.x}px, ${s.y}px)` }}>
        <path d={`M0 ${BALLOON.h + 10}q-14 26 2 50t-4 46`} fill="none" stroke="#94a3b8" strokeWidth="2.5" />
        {tool.watching ? <Balloon charge={-s.charge} show={s.charges} id="red" /> : <Handle x={0} y={0} label={w("drag")} onKey={key}><Balloon charge={-s.charge} show={s.charges} id="red" /></Handle>}
      </g>
      {s.to === "rest" && !held && s.x > 300 && s.x < 470 && s.y > 120 && <g opacity=".55"><Arrow x1={s.x - 66} y1={s.y} x2={s.x - 112} y2={s.y} color="#64748b" width={5} head={16} /><Arrow x1={s.x + 66} y1={s.y} x2={s.x + 112} y2={s.y} color="#64748b" width={5} head={16} /></g>}
    </Canvas>
  );
}

function Hanging({ tool }) {
  const { state: s, w } = tool;
  const angle = hang(s.left, s.right);
  const force = s.left && s.right ? Math.sign(s.left * s.right) : s.left || s.right ? -1 : 0;
  const reach = (Math.sin((angle * Math.PI) / 180) * (STRING + 50));
  const low = 30 + Math.cos((angle * Math.PI) / 180) * (STRING + 50);
  const lean = (mine, other, side) => (mine || !other ? 0 : Math.sign(other) * side * 4);
  return (
    <Canvas width={740} height={340} label={w("pair")}>
      <rect width="740" height="340" fill="#f5f9ff" /><rect x="190" y="14" width="360" height="16" rx="8" fill="#a16207" /><rect x="190" y="14" width="360" height="6" rx="3" fill="#ca8a04" />
      {[[-1, s.left, ["#fb7185", "#be123c"], s.right], [1, s.right, ["#60a5fa", "#1d4ed8"], s.left]].map(([side, charge, color, other]) => (
        <g key={side}>
          <path d={`M${370 + side * 80} 30V310`} stroke="#cbd5e1" strokeWidth="2" strokeDasharray="5 7" />
          <g style={{ transform: `translate(${370 + side * 80}px, 30px) rotate(${-side * angle}deg)`, transition: "transform 1s cubic-bezier(.3,1.5,.5,1)" }}>
            <path d={`M0 0V${STRING - 24}`} stroke="#475569" strokeWidth="2.5" /><g transform={`translate(0 ${STRING + 50}) rotate(180)`}><Balloon charge={charge} show={s.charges} id={`hang${side}`} color={color} lean={-lean(charge, other, side)} /></g>
          </g>
          {force !== 0 && <Arrow x1={370 + side * (80 + reach + (force > 0 ? 62 : 128))} y1={low} x2={370 + side * (80 + reach + (force > 0 ? 62 + 24 + Math.min(60, Math.abs(angle) * 2) : 66))} y2={low} color={force > 0 ? "#dc2626" : "#15803d"} width={7} head={18} />}
        </g>
      ))}
    </Canvas>
  );
}

function Scope({ tool }) {
  const { state: s, act, w } = tool;
  const at = scopeOf(s);
  const { knob, leaves } = scopeAt(at);
  const angle = leafAngle(leaves);
  const sign = signs[s.rod];
  const slow = { transition: "transform .7s ease" };
  const row = (count, place) => Array.from({ length: Math.round(Math.abs(count)) }, (_, n) => { const [x, y] = place(n); return <Charge key={n} x={x} y={y} plus={count > 0} r={8} />; });
  return (
    <Canvas width={740} height={360} label={w("scope")}>
      <defs>
        <radialGradient id="lab-fi-knob" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fff" /><stop offset=".4" stopColor="#e7c15a" /><stop offset="1" stopColor="#8a6414" /></radialGradient>
        <linearGradient id="lab-fi-glass" x1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0f9ff" /><stop offset="1" stopColor="#cfe8f7" /></linearGradient>
      </defs>
      <rect width="740" height="360" fill="#fbfcff" /><rect x="160" y="336" width="420" height="14" rx="7" fill="#a16207" />
      <path d="M270 158H470Q500 158 500 188V300Q500 336 464 336H276Q240 336 240 300V188Q240 158 270 158Z" fill="url(#lab-fi-glass)" stroke="#64748b" strokeWidth="4" />
      <rect x="342" y="142" width="56" height="28" rx="6" fill="#9a5b2c" stroke="#5f3515" strokeWidth="2" />
      <rect x="364" y="86" width="12" height="122" fill="#c9a03a" stroke="#7a5a16" strokeWidth="1.5" />
      {[-1, 1].map((side) => <g key={side} style={{ ...slow, transform: `translate(370px, 204px) rotate(${-side * angle}deg)` }}><path d={`M0 0H${side * 11}L${side * 16} 104H${-side * 1}Z`} fill="#eab308" stroke="#8a6414" strokeWidth="1.8" />{s.charges && row(leaves / 2 + (side > 0 ? 0.01 : -0.01) * Math.sign(leaves), (n) => [side * 9, 92 - n * 22])}</g>)}
      <circle cx="370" cy="74" r="36" fill="url(#lab-fi-knob)" stroke="#7a5a16" strokeWidth="2" />
      {s.charges && row(knob, (n) => [352 + (n % 3) * 18, 58 + Math.floor(n / 3) * 18])}
      <T x="318" y="58" anchor="end">{w("knob")}</T><T x="512" y="262" anchor="start">{w("leaves")}</T>
      <g style={{ ...slow, transform: `translate(${s.near ? 0 : 98}px, ${s.near ? 0 : -6}px)` }}>
        <Spot label={w("near")} pressed={s.near} onPress={tool.watching ? null : () => act("near", !s.near)}>
          <rect x="424" y="42" width="210" height="34" rx="17" fill={sign < 0 ? "#475569" : "#a5d8ea"} stroke={sign < 0 ? "#1e293b" : "#4a93ad"} strokeWidth="2.5" /><rect x="434" y="47" width="190" height="8" rx="4" fill="#fff" opacity=".35" />
          {s.charges && Array.from({ length: 6 }, (_, n) => <Charge key={n} x={444 + n * 22} y={61} plus={sign > 0} r={8} />)}
        </Spot>
      </g>
    </Canvas>
  );
}

export default function Staticelectricity() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const signed = (value) => (value ? `${value > 0 ? "+" : "−"}${Math.abs(value)}` : `0 (${w("neutral")})`);
  let text = "startText";
  let facts = [];
  if (s.topic === "balloon") {
    text = s.to === "wall" ? "wallText" : s.charge ? (s.to === "sweater" && s.x > SWEATER.x + 95 ? "sweaterText" : "rubText") : "startText";
    facts = [{ label: w("onBalloon"), value: signed(-s.charge), color: "#2563eb" }, { label: w("onSweater"), value: signed(s.charge), color: "#dc2626" }, { label: w("moved"), value: s.charge }];
  } else if (s.topic === "pair") {
    const force = s.left * s.right;
    text = force > 0 ? "sameText" : force < 0 ? "unlikeText" : s.left || s.right ? "halfText" : "calmText";
    facts = [{ label: w("left"), value: signed(s.left) }, { label: w("right"), value: signed(s.right) }, { label: w("force"), value: w(force > 0 ? "push" : s.left || s.right ? "pull" : "none") }, { label: w("swing"), value: `${Math.round(Math.abs(hang(s.left, s.right)))}°` }];
  } else {
    const { knob, leaves } = scopeAt(scopeOf(s));
    text = s.near ? (s.own === grounded(scopeOf(s)) ? "scopeGround" : "scopeNear") : s.own ? "scopeOwn" : "scopeFree";
    facts = [{ label: w("own"), value: signed(s.own) }, { label: w("knob"), value: signed(knob) }, { label: w("leaves"), value: signed(leaves) }];
  }
  return (
    <Lab tool={tool} more={["charges"]} hint={s.topic === "balloon" ? w("hint") : null} note={w("note")}>
      <p className="lab-sc-say" role="status"><span>{w(text)}</span></p>
      {s.topic === "balloon" && <Rubbing tool={tool} />}
      {s.topic === "pair" && <Hanging tool={tool} />}
      {s.topic === "scope" && <Scope tool={tool} />}
      <Facts items={facts} />
    </Lab>
  );
}
