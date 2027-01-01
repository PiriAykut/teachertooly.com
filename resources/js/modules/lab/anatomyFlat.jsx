/* eslint-disable react/prop-types */
import { Canvas } from "../kit/ui";
import { near } from "./anatomy.data";
import { namedOf } from "./anatomy.logic";
import { Spot, T, useNarrow } from "./scienceParts";

// The body as a drawing, for devices that cannot show the 3D model.

// The body, seen from the front, 500 high, its middle at x = 0. What is the same on both
// sides is drawn once and mirrored.
const Two = ({ children }) => <>{children}<g transform="scale(-1 1)">{children}</g></>;
function Body() {
  const limbs = [["M54 118L70 200L86 272", 25], ["M86 272L91 300", 19], ["M25 262L27 370L27 466", 33], ["M27 480L34 488", 18]];
  const trunk = "M-20 100C-40 106 -56 102 -62 122C-54 160 -44 176 -40 204C-38 226 -44 240 -44 266Q-22 284 0 274Q22 284 44 266C44 240 38 226 40 204C44 176 54 160 62 122C56 102 40 106 20 100Z";
  const draw = (colour, more) => (
    <g fill={colour} stroke={colour} strokeLinecap="round" strokeLinejoin="round">
      <Two>{limbs.map(([d, wide]) => <path key={d} d={d} fill="none" strokeWidth={wide + more} />)}<path d="M25 262L26 330" fill="none" strokeWidth={41 + more} /></Two>
      <path d={trunk} strokeWidth={more} /><rect x="-13" y="76" width="26" height="34" strokeWidth={more} /><ellipse cy="52" rx="26" ry="33" strokeWidth={more} />
    </g>
  );
  return <g>{draw("#94a3b8", 4)}{draw("#e2e8f0", 0)}</g>;
}

const bone = { fill: "#fffbeb", stroke: "#a16207", strokeWidth: 1.8, strokeLinejoin: "round" };
const Long = ({ x1, y1, x2, y2, r = 4 }) => <><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#a16207" strokeWidth={r * 1.5 + 3} strokeLinecap="round" /><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#fffbeb" strokeWidth={r * 1.5} strokeLinecap="round" /><circle cx={x1} cy={y1} r={r} {...bone} /><circle cx={x2} cy={y2} r={r} {...bone} /></>;
const red = { fill: "none", stroke: "#dc2626", strokeLinecap: "round", strokeLinejoin: "round" };
const blue = { ...red, stroke: "#2563eb" };
const meat = { fill: "#ef4444", stroke: "#7f1d1d", strokeWidth: 1.6, strokeLinejoin: "round", fillOpacity: 0.85 };
const nerve = { fill: "none", stroke: "#ca8a04", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" };
const lines = (from, to, step, draw) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, n) => draw(from + n * step, n));

// Each part: its drawing, the point that is meant, and the side its name stands on.
const scenes = {
  skeleton: {
    spine: [<g key="a" {...bone}>{lines(92, 236, 8, (y) => <rect key={y} x="-5.5" y={y} width="11" height="6" rx="2" />)}<path d="M-9 244H9L0 268Z" /></g>, [0, 214], -1],
    ribs: [<g key="a"><Two>{lines(118, 166, 9.6, (y, n) => <path key={y} d={`M4 ${y}C${30 + n * 1.5} ${y - 8} ${40 + n} ${y + 8} ${28 + n * 2} ${y + 18}Q${20 - n} ${y + 24} ${n > 4 ? 20 : 4} ${y + 14 - n}`} fill="none" stroke="#a16207" strokeWidth="5.5" strokeLinecap="round" />)}{lines(118, 166, 9.6, (y, n) => <path key={y} d={`M4 ${y}C${30 + n * 1.5} ${y - 8} ${40 + n} ${y + 8} ${28 + n * 2} ${y + 18}Q${20 - n} ${y + 24} ${n > 4 ? 20 : 4} ${y + 14 - n}`} fill="none" stroke="#fffbeb" strokeWidth="2.8" strokeLinecap="round" />)}</Two><path d="M-5 112h10l-1 48l-4 10l-4 -10z" {...bone} /></g>, [34, 150], 1],
    skull: [<g key="a" {...bone}><path d="M-22 46C-24 14 24 14 22 46C22 56 17 60 16 66L13 78Q0 86 -13 78L-16 66C-17 60 -22 56 -22 46Z" /><g fill="#a16207" stroke="none"><ellipse cx="-9" cy="51" rx="6" ry="6.5" /><ellipse cx="9" cy="51" rx="6" ry="6.5" /><path d="M0 57l4 8h-8z" /></g><path d="M-9 72H9M-5 69v6M0 69v6M5 69v6" strokeWidth="1.3" /></g>, [14, 32], 1],
    collarbone: [<Two key="a"><Long x1={6} y1={111} x2={50} y2={106} r={3} /></Two>, [-34, 108], -1],
    humerus: [<Two key="a"><Long x1={56} y1={114} x2={69} y2={194} r={5.5} /></Two>, [63, 156], 1],
    forearm: [<Two key="a"><Long x1={66} y1={204} x2={80} y2={264} r={3.2} /><Long x1={74} y1={203} x2={88} y2={263} r={3.2} /></Two>, [-78, 232], -1],
    hand: [<Two key="a"><g {...bone} strokeWidth="1.2">{[-7, -2.5, 2, 6.5].map((x, n) => <rect key={x} x={x + 86} y="272" width="3.4" height={28 + [0, 4, 3, -2][n]} rx="1.7" transform={`rotate(${-6 - x * 0.6} 88 272)`} />)}<rect x="76" y="270" width="3.4" height="18" rx="1.7" transform="rotate(22 78 272)" /></g></Two>, [90, 290], 1],
    pelvis: [<g key="a" {...bone} fillRule="evenodd"><path d="M-8 244C-28 226 -42 232 -40 250C-38 264 -24 262 -20 272C-14 282 -4 276 0 272C4 276 14 282 20 272C24 262 38 264 40 250C42 232 28 226 8 244L0 262Z M-14 262a5 5 0 1 0 .1 0z M14 262a5 5 0 1 0 .1 0z" /></g>, [-30, 246], -1],
    femur: [<Two key="a"><Long x1={31} y1={262} x2={27} y2={358} r={6} /></Two>, [29, 312], 1],
    kneecap: [<Two key="a"><ellipse cx="27" cy="369" rx="6.5" ry="7" {...bone} /></Two>, [-27, 369], -1],
    shin: [<Two key="a"><Long x1={35} y1={382} x2={34} y2={462} r={2.6} /><Long x1={25} y1={382} x2={26} y2={463} r={4.6} /></Two>, [28, 424], 1],
    foot: [<Two key="a"><path d="M20 472h15l8 16q0 6 -8 6h-12q-6 0 -5 -8z" {...bone} /><path d="M24 481v12M30 481v12M35 482l2 11" stroke="#a16207" strokeWidth="1.4" /></Two>, [-32, 486], -1],
  },
  muscles: {
    face: [<g key="a" {...meat}><path d="M-22 44C-22 16 22 16 22 44C22 66 14 82 0 82S-22 66 -22 44Z" /><g fill="#fff"><ellipse cx="-9" cy="50" rx="5.5" ry="3.2" /><ellipse cx="9" cy="50" rx="5.5" ry="3.2" /></g><path d="M-8 69q8 5 16 0M-15 50a7 6 0 1 0 12 0a7 6 0 1 0 -12 0M3 50a7 6 0 1 0 12 0a7 6 0 1 0 -12 0M-10 30q10 -4 20 0" fill="none" /></g>, [14, 64], 1],
    chest: [<Two key="a"><path d="M2 118Q22 104 46 116Q50 130 40 146Q18 158 2 146Z" {...meat} /><path d="M6 124L44 120M6 134L46 128M8 144L42 138" stroke="#7f1d1d" strokeWidth="1" /></Two>, [26, 134], 1],
    deltoid: [<Two key="a"><path d="M44 108Q66 104 69 124Q70 142 64 150Q52 136 46 118Z" {...meat} /></Two>, [-60, 120], -1],
    biceps: [<Two key="a"><path d="M55 142Q68 146 72 166Q76 186 70 196Q60 188 57 170Z" {...meat} /></Two>, [66, 170], 1],
    forearmM: [<Two key="a"><path d="M64 204Q78 200 84 224L90 262H82Q68 236 64 204Z" {...meat} /><path d="M70 208L86 258" stroke="#7f1d1d" strokeWidth="1" /></Two>, [-78, 228], -1],
    abs: [<g key="a" {...meat}><Two><path d="M2 160Q18 156 22 164L20 244Q12 262 2 264Z" /><path d="M26 164Q38 156 42 160L36 204L38 236L24 248Z" fillOpacity=".55" /></Two><path d="M-21 184H21M-20 206H20M-20 228H20" /></g>, [-12, 196], -1],
    thigh: [<Two key="a"><path d="M14 282Q28 262 42 274Q48 320 36 358H20Q8 320 14 282Z" {...meat} /><path d="M26 276Q22 320 27 356M36 276Q38 320 31 354" fill="none" stroke="#7f1d1d" strokeWidth="1" /></Two>, [32, 314], 1],
    shinM: [<Two key="a"><path d="M24 382Q42 384 40 414Q36 444 30 462H24Q20 420 24 382Z" {...meat} /><path d="M20 386Q10 404 20 436" fill="none" stroke="#7f1d1d" strokeWidth="5" opacity=".6" /></Two>, [-32, 412], -1],
  },
  circulation: {
    legs: [<Two key="a"><path d="M6 254Q22 262 23 290L25 380L24 474M25 384Q34 420 32 466" {...red} strokeWidth="3.4" /><path d="M9 250Q30 260 30 292L31 380L29 474" {...blue} strokeWidth="3.4" /></Two>, [28, 330], 1],
    arms: [<Two key="a"><path d="M8 118Q50 110 57 136L68 198L82 262L88 290M70 204L90 262" {...red} strokeWidth="3" /><path d="M8 124Q46 118 52 140L63 202L76 264L84 286" {...blue} strokeWidth="3" /></Two>, [-62, 168], -1],
    neck: [<Two key="a"><path d="M5 118V84Q5 60 14 44M6 72Q12 66 17 62" {...red} strokeWidth="3" /><path d="M10 120V86Q11 68 20 52" {...blue} strokeWidth="3" /></Two>, [8, 96], 1],
    cava: [<path key="a" d="M-9 112V250M-9 176L-24 184M-9 206L-24 210" {...blue} strokeWidth="6.5" />, [-9, 226], -1],
    aorta: [<path key="a" d="M4 140V122Q8 106 16 122V160Q6 172 5 190V250M5 180L26 188M5 206L26 212" {...red} strokeWidth="6.5" />, [5, 232], 1],
    heart: [<g key="a"><path d="M4 134C-10 126 -22 142 -12 158C-4 170 12 176 24 180C32 164 30 146 20 138C14 132 8 132 4 134Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.4" /><path d="M-12 158C-18 144 -8 128 2 134Q0 152 12 174Q-4 168 -12 158Z" fill="#2563eb" opacity=".75" /></g>, [18, 158], 1],
  },
  breathing: {
    nose: [<g key="a"><path d="M0 44L7 61Q0 67 -7 61Z" fill="#7dd3fc" stroke="#0369a1" strokeWidth="1.5" strokeLinejoin="round" /></g>, [3, 56], 1],
    pharynx: [<path key="a" d="M-4 68H4V84H-4Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.4" />, [-2, 76], -1],
    larynx: [<path key="a" d="M-7 86H7L5 97H-5Z" fill="#fcd34d" stroke="#92400e" strokeWidth="1.5" strokeLinejoin="round" />, [3, 92], 1],
    trachea: [<path key="a" d="M-4 98H4V130H-4ZM-4 104H4M-4 110H4M-4 116H4M-4 122H4" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.5" />, [-2, 114], -1],
    lungs: [<g key="a" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2"><path d="M-9 116C-24 104 -40 130 -42 176Q-26 168 -9 178Z" /><path d="M9 116C24 104 40 130 42 176Q28 168 18 176Q8 166 14 156Q10 150 9 142Z" /></g>, [32, 150], 1],
    bronchi: [<path key="a" d="M0 128L-16 142L-26 158M-16 142L-30 140M-16 142L-16 164M0 128L18 140L28 156M18 140L31 138M18 140L20 160" fill="none" stroke="#0369a1" strokeWidth="3.6" strokeLinecap="round" />, [-18, 144], -1],
    diaphragm: [<path key="a" d="M-43 190Q-36 180 -20 178Q-6 180 0 184Q12 178 24 178Q38 180 43 190" fill="none" stroke="#b91c1c" strokeWidth="6" strokeLinecap="round" />, [34, 181], 1],
  },
  digestion: {
    mouth: [<path key="a" d="M-9 69Q0 63 9 69Q0 78 -9 69Z" fill="#fb7185" stroke="#9f1239" strokeWidth="1.5" />, [5, 70], 1],
    gullet: [<path key="a" d="M0 76V160Q1 168 9 171" fill="none" stroke="#f472b6" strokeWidth="6" strokeLinecap="round" />, [0, 126], -1],
    large: [<path key="a" d="M-29 254V216Q-29 210 -22 210H24Q30 210 30 216V246Q28 258 14 256Q2 254 2 268" fill="none" stroke="#b45309" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />, [-29, 234], -1],
    small: [<g key="a" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M-16 224H16Q20 230 14 232H-14Q-20 234 -14 240H14Q20 242 14 247H-14Q-19 252 -12 255H0" stroke="#9f1239" strokeWidth="7.5" /><path d="M-16 224H16Q20 230 14 232H-14Q-20 234 -14 240H14Q20 242 14 247H-14Q-19 252 -12 255H0" stroke="#fda4af" strokeWidth="5" /></g>, [12, 236], 1],
    pancreas: [<path key="a" d="M-8 200Q8 192 30 194Q32 199 24 201Q6 206 -8 204Z" fill="#fde047" stroke="#a16207" strokeWidth="1.6" />, [-3, 202], -1],
    stomach: [<path key="a" d="M8 168C24 160 36 172 32 186C26 200 8 200 -4 194Q-4 188 2 188C12 186 12 180 8 168Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2" />, [24, 180], 1],
    liver: [<path key="a" d="M-38 176Q-24 160 10 168Q10 176 -4 182Q-20 196 -36 200Q-42 190 -38 176Z" fill="#9f3a22" stroke="#4c1409" strokeWidth="2" strokeLinejoin="round" />, [-26, 180], -1],
  },
  nerves: {
    legN: [<Two key="a"><path d="M3 242Q24 252 27 290L28 380L24 476M28 376Q36 420 36 470M27 300L16 344" {...nerve} /></Two>, [28, 330], 1],
    armN: [<Two key="a"><path d="M3 106Q46 104 56 130L68 198L84 264L90 292M68 198L76 262L78 282" {...nerve} /></Two>, [-60, 156], -1],
    ribN: [<Two key="a"><path d="M3 128Q28 126 42 142M3 144Q28 142 42 160M3 160Q26 160 38 178M3 178Q24 180 34 198M3 196Q20 200 32 218M3 214Q18 220 30 236" {...nerve} strokeWidth="2.2" /></Two>, [34, 192], 1],
    cord: [<path key="a" d="M0 76V244" fill="none" stroke="#a16207" strokeWidth="6.5" strokeLinecap="round" />, [0, 222], -1],
    cerebellum: [<path key="a" d="M-15 56Q0 50 15 56Q15 68 0 68Q-15 68 -15 56ZM-9 57v8M-3 57v10M3 57v10M9 57v8" fill="#fb923c" stroke="#9a3412" strokeWidth="1.5" />, [-9, 62], -1],
    brain: [<g key="a"><path d="M0 25C-10 19 -23 28 -22 42Q-23 55 -11 56Q-4 58 0 54Q4 58 11 56Q23 55 22 42C23 28 10 19 0 25Z" fill="#f9a8d4" stroke="#9d174d" strokeWidth="2" /><path d="M0 26V54M-16 36q6 -5 8 2t6 0M-17 46q5 -4 8 1t6 -1M16 36q-6 -5 -8 2t-6 0M17 46q-5 -4 -8 1t-6 -1" fill="none" stroke="#9d174d" strokeWidth="1.5" strokeLinecap="round" /></g>, [14, 36], 1],
  },
  kidneys: {
    vessels: [<g key="a"><path d="M-5 150V240M-5 193L-20 196M-5 191L20 191" {...blue} strokeWidth="5" /><path d="M5 150V240M5 198L20 196M5 200L-20 202" {...red} strokeWidth="5" /></g>, [-5, 166], -1],
    ureter: [<Two key="a"><path d="M21 206Q16 230 9 250" fill="none" stroke="#eab308" strokeWidth="4" strokeLinecap="round" /></Two>, [15, 230], 1],
    kidney: [<g key="a" fill="#b45343" stroke="#5f1d12" strokeWidth="2"><path d="M-26 182C-42 180 -42 216 -27 216C-18 216 -24 204 -20 199C-18 192 -17 183 -26 182Z" /><path d="M26 178C42 176 42 212 27 212C18 212 24 200 20 195C18 188 17 179 26 178Z" /></g>, [30, 192], 1],
    bladder: [<path key="a" d="M-13 250Q0 242 13 250Q16 266 0 270Q-16 266 -13 250Z" fill="#fde047" stroke="#a16207" strokeWidth="2" />, [-6, 258], -1],
  },
};

export default function Flat({ s, w, title, onSpot }) {
  const [box, narrow] = useNarrow(420);
  const scene = Object.assign({}, ...Object.keys(scenes).filter((id) => s.systems.includes(id)).map((id) => scenes[id]));
  const close = s.systems.length > 0 && s.systems.every((id) => near.includes(id));
  const k = close ? 1.94 : 1.02;
  const [width, height] = [narrow ? 360 : 700, 520];
  const at = ([x, y]) => [width / 2 + x * k, close ? y * k - 24 : y * k + 2];
  const named = namedOf(s.systems);
  const target = s.quiz?.done ? s.quiz.order[s.quiz.n] : null;
  // The names stand in two columns, in the order of their points, never on top of each other.
  const columns = [-1, 1].flatMap((side) => {
    let last = -99;
    const list = Object.entries(scene).filter(([id, one]) => one[2] === side && (named.includes(id) || id === s.part)).map(([id, [, p]]) => ({ id, side, p: at(p) })).sort((a, b) => a.p[1] - b.p[1]);
    return list.map((one) => { last = Math.max(last + 40, one.p[1]); return { ...one, y: Math.min(504, last) }; });
  });
  const unseen = target && !scene[target];
  return (
    <div ref={box} className="lab-sc-figure">
      {unseen && <p className="tool-hint" role="status">{w("only3d")}</p>}
      <Canvas width={width} height={height} label={w("scene", { name: title })} style={{ background: "#fff" }}>
        <clipPath id="sc-body"><rect width={width} height={height} /></clipPath>
        <g clipPath="url(#sc-body)"><g transform={`translate(${width / 2} ${close ? -24 : 2}) scale(${k})`}>
          <Body />
          {Object.entries(scene).map(([id, [shape]], n) => {
            const strong = target === id || (!s.quiz && s.part === id);
            return <Spot key={id} label={s.quiz ? w("spot", { n: n + 1 }) : w(id)} pressed={strong} onPress={onSpot && (() => onSpot(id))} data-glow={strong ? (target ? "good" : "on") : s.quiz?.missed.includes(id) ? "bad" : undefined}>{shape}</Spot>;
          })}
        </g></g>
        {!narrow && columns.map(({ id, side, p, y }) => {
          const strong = target === id || (!s.quiz && s.part === id);
          if (!strong && (s.quiz || !s.labels || !named.includes(id))) return null;
          const x = width / 2 + side * 184;
          const name = w(id).replace(/ \(.*/, "");
          return <g key={id} style={{ pointerEvents: "none" }}><path d={`M${p[0]} ${p[1]}L${x - side * 6} ${y - 5}`} stroke="#0f172a" strokeWidth={strong ? 2.5 : 1.2} /><circle cx={p[0]} cy={p[1]} r="3.5" fill="#0f172a" /><T x={x} y={y} anchor={side < 0 ? "end" : "start"} size="s" color={strong ? "rgb(var(--brand-700))" : undefined} style={name.length > 24 ? { fontSize: 13 } : undefined}>{name}</T></g>;
        })}
        {!narrow && <><T x="10" y="20" anchor="start" size="s" soft>{w("rightSide")}</T><T x={width - 10} y="20" anchor="end" size="s" soft>{w("leftSide")}</T></>}
      </Canvas>
    </div>
  );
}

