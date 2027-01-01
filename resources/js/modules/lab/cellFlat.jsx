/* eslint-disable react/prop-types */
import { Canvas } from "../kit/ui";
import { Spot, T, useNarrow } from "./scienceParts";

// The cell as a drawing: the one pupils draw themselves.

const Mito = ({ x, y, turn = 0 }) => <g transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse rx="40" ry="20" fill="#fb923c" stroke="#9a3412" strokeWidth="3" /><path d="M-30 0q4 -16 9 0t9 0t9 0t9 0t9 0t9 0" fill="none" stroke="#9a3412" strokeWidth="3" strokeLinecap="round" /></g>;
const Chloro = ({ x, y, turn = 0 }) => <g transform={`translate(${x} ${y}) rotate(${turn})`}><ellipse rx="40" ry="21" fill="#4ade80" stroke="#166534" strokeWidth="3" />{[-22, -7, 8, 23].map((dx, n) => <g key={dx} fill="#15803d">{(n % 3 ? [-10, -4, 2, 8] : [-6, 0, 6]).map((dy) => <rect key={dy} x={dx - 6} y={dy - 2} width="12" height="4" rx="2" />)}</g>)}</g>;
const dots = (list) => list.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#7c2d12" />);
const Nucleus = ({ x, y, r }) => <><circle cx={x} cy={y} r={r} fill="#c4b5fd" stroke="#6d28d9" strokeWidth="4" strokeDasharray="20 5" /><path d={`M${x - r * 0.6} ${y - r * 0.1}q12 -18 24 0t24 0M${x - r * 0.1} ${y + r * 0.62}q10 -12 20 0t16 -6`} fill="none" stroke="#7c3aed" strokeWidth="3" strokeLinecap="round" /></>;
// Folded sacs beside the nucleus.
const er = (x, y, k) => `M${x} ${y}c${18 * k} 26 ${18 * k} 74 0 104M${x + 16 * k} ${y - 8}c${22 * k} 34 ${22 * k} 88 0 120M${x + 32 * k} ${y - 14}c${26 * k} 40 ${26 * k} 96 0 132`;
const Golgi = ({ x, y, turn = 0 }) => <g transform={`translate(${x} ${y}) rotate(${turn})`} fill="none" stroke="#db2777" strokeWidth="9" strokeLinecap="round"><path d="M-34 -24Q0 -40 34 -24M-40 -8Q0 -24 40 -8M-36 8Q0 -8 36 8M-26 23Q0 12 26 23" /><g fill="#f472b6" stroke="#9d174d" strokeWidth="2"><circle cx="50" cy="-20" r="7" /><circle cx="52" cy="6" r="5.5" /><circle cx="-50" cy="6" r="6" /></g></g>;

// For each part: its drawing and [the point that is meant, where the name stands, which side].
const scenes = {
  animal: {
    cytoplasm: [<path key="a" d="M84 60C150 8 300 14 400 30S548 110 540 210S470 376 330 388S76 372 36 262S34 100 84 60Z" fill="#fef3c7" />, [466, 330], [548, 372]],
    membrane: [<path key="a" d="M84 60C150 8 300 14 400 30S548 110 540 210S470 376 330 388S76 372 36 262S34 100 84 60Z" fill="none" stroke="#d97706" strokeWidth="9" />, [470, 70], [548, 34]],
    roughER: [<g key="a"><path d={er(352, 140, 1)} fill="none" stroke="#0e7490" strokeWidth="8" strokeLinecap="round" />{dots([[362, 158], [371, 190], [364, 224], [392, 160], [397, 196], [388, 236], [418, 170], [420, 204], [412, 236]])}</g>, [412, 190], [560, 178]],
    smoothER: [<path key="a" d="M158 128q-26 8 -20 30t-20 30t10 30M140 122q-30 8 -24 34t-20 34t10 32M168 224q-24 2 -24 24t-22 18" fill="none" stroke="#0891b2" strokeWidth="8" strokeLinecap="round" />, [118, 186], [-10, 176]],
    nucleus: [<Nucleus key="a" x={258} y={186} r={76} />, [226, 132], [176, -8]],
    nucleolus: [<circle key="a" cx="272" cy="178" r="22" fill="#6d28d9" />, [272, 178], [330, -8]],
    mitochondrion: [<g key="a"><Mito x={440} y={100} turn={24} /><Mito x={170} y={324} turn={-14} /><Mito x={134} y={88} turn={-30} /></g>, [450, 104], [560, 92]],
    golgi: [<Golgi key="a" x={336} y={322} turn={-6} />, [352, 336], [390, 414]],
    ribosome: [<g key="a">{dots([[78, 128], [90, 142], [72, 148], [250, 62], [268, 52], [284, 66], [238, 296], [226, 310], [500, 200], [492, 216], [508, 222], [212, 46]])}</g>, [74, 148], [-10, 108]],
    lysosome: [<g key="a" stroke="#be123c" strokeWidth="3"><circle cx="458" cy="268" r="20" fill="#fda4af" /><circle cx="250" cy="342" r="15" fill="#fda4af" /><path d="M450 262l6 6M462 274l6 -4M456 260l8 2" strokeLinecap="round" /></g>, [464, 268], [560, 268]],
    vacuole: [<g key="a" fill="#bfdbfe" stroke="#2563eb" strokeWidth="3"><circle cx="84" cy="262" r="24" /><circle cx="360" cy="72" r="18" /></g>, [80, 262], [-10, 268]],
    centrosome: [<g key="a" stroke="#4d7c0f" strokeWidth="3" fill="#bef264"><rect x="392" y="262" width="14" height="34" rx="3" /><path d="M399 262v34" /><g transform="rotate(90 412 312)"><rect x="405" y="292" width="14" height="34" rx="3" /><path d="M412 292v34" /></g></g>, [399, 286], [560, 322]],
  },
  plant: {
    wall: [<path key="a" d="M60 14H500Q524 14 530 36L548 190L530 362Q526 388 500 388H60Q34 388 30 362L16 196L30 38Q34 14 60 14Z" fill="#a3e635" stroke="#3f6212" strokeWidth="4" />, [534, 84], [560, 50]],
    cytoplasm: [<path key="a" d="M66 30H494Q510 30 514 46L530 190L514 352Q510 372 494 372H66Q50 372 46 352L34 196L46 46Q50 30 66 30Z" fill="#ecfccb" />, [498, 284], [560, 312]],
    membrane: [<path key="a" d="M66 30H494Q510 30 514 46L530 190L514 352Q510 372 494 372H66Q50 372 46 352L34 196L46 46Q50 30 66 30Z" fill="none" stroke="#d97706" strokeWidth="6" />, [40, 142], [-10, 128]],
    vacuole: [<path key="a" d="M268 108C350 84 470 100 486 180S450 292 360 300S228 286 222 212S226 122 268 108Z" fill="#bfdbfe" stroke="#2563eb" strokeWidth="4" />, [420, 200], [560, 226]],
    roughER: [<g key="a" transform="translate(-26 4)"><path d={er(196, 220, 0.85)} transform="rotate(38 196 260)" fill="none" stroke="#0e7490" strokeWidth="7" strokeLinecap="round" /><g transform="rotate(38 196 260)">{dots([[206, 240], [212, 272], [230, 240], [236, 276], [250, 250], [254, 286]])}</g></g>, [164, 294], [172, 414]],
    smoothER: [<path key="a" d="M92 88q-18 4 -14 22t-16 18M110 66q24 -8 34 4t30 -4" transform="translate(4 -6)" fill="none" stroke="#0891b2" strokeWidth="7" strokeLinecap="round" />, [150, 64], [150, -8]],
    nucleus: [<Nucleus key="a" x={132} y={172} r={60} />, [92, 194], [-10, 226]],
    nucleolus: [<circle key="a" cx="146" cy="164" r="18" fill="#6d28d9" />, [140, 166], [-10, 60]],
    chloroplast: [<g key="a"><Chloro x={260} y={66} turn={-5} /><Chloro x={470} y={326} turn={-24} /><Chloro x={372} y={336} turn={4} /><Chloro x={82} y={262} turn={76} /></g>, [268, 62], [290, -8]],
    mitochondrion: [<g key="a"><Mito x={446} y={68} turn={10} /><Mito x={92} y={334} turn={10} /></g>, [448, 64], [450, -8]],
    golgi: [<g key="a" transform="translate(284 334) scale(.85)"><Golgi x={0} y={0} /></g>, [284, 340], [350, 414]],
    ribosome: [<g key="a">{dots([[348, 62], [362, 74], [342, 78], [500, 140], [508, 156], [504, 250], [178, 348], [192, 358], [64, 130], [60, 300]])}</g>, [508, 148], [560, 138]],
  },
};

export default function CellFlat({ s, w, onSpot }) {
  const [box, narrow] = useNarrow();
  const target = s.quiz?.done ? s.quiz.order[s.quiz.n] : null;
  const named = s.labels && !s.quiz && !narrow;
  return (
    <div ref={box}><Canvas width={narrow ? 560 : 920} height={narrow ? 410 : 456} label={w("scene", { name: w(s.kind) })} style={{ background: "#fff" }}>
      <g transform={narrow ? "translate(0 6)" : "translate(176 32)"}>
        {Object.entries(scenes[s.kind]).map(([id, [shape]], n) => {
          const strong = target === id || (!s.quiz && s.part === id);
          const miss = s.quiz?.missed.includes(id);
          return <Spot key={id} label={s.quiz ? w("spot", { n: n + 1 }) : w(id)} pressed={strong} onPress={onSpot && (() => onSpot(id))} data-glow={strong ? (target ? "good" : "on") : miss ? "bad" : undefined}>{shape}</Spot>;
        })}
        {Object.entries(scenes[s.kind]).map(([id, [, [x, y], [tx, ty]]]) => {
          const strong = target === id || (!s.quiz && s.part === id);
          if (narrow || (!named && !strong)) return null;
          const side = tx < 30 ? "end" : tx > 540 ? "start" : "middle";
          const name = w(id).replace(/Endoplazmik Retikulum|Endoplasmic Reticulum/, "ER");
          return (
            <g key={id} style={{ pointerEvents: "none" }} className={strong ? "" : "lab-sc-wide"}>
              <path d={`M${x} ${y}L${tx + (side === "end" ? 4 : side === "start" ? -4 : 0)} ${ty < 0 ? ty + 6 : ty > 400 ? ty - 18 : ty - 6}`} stroke="#0f172a" strokeWidth={strong ? 3 : 1.5} /><circle cx={x} cy={y} r="4.5" fill="#0f172a" />
              <T x={tx} y={ty} anchor={side} halo size="m" color={strong ? "rgb(var(--brand-700))" : undefined}>{name}</T>
            </g>
          );
        })}
      </g>
    </Canvas></div>
  );
}
