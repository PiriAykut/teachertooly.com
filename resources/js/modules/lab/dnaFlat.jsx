/* eslint-disable react/prop-types */
import { between, ease } from "./biology.logic";
import { Scene, Word } from "./biologyParts";
import { amino, antiOf, codonsOf, messenger, partner, protein } from "./dna.logic";
import { colorOf } from "./dnaParts";
import { clamp } from "./science.logic";
import { Spot } from "./scienceParts";

// DNA laid flat, letter by letter.

// Every base has its colour and its own edge: A fits only T (or U), G only C.
const paint = { A: ["#34b27b", "#0b6b45"], T: ["#f0616d", "#a31c2c"], U: ["#a78bfa", "#5b21b6"], G: ["#fbbf24", "#a15c07"], C: ["#4f9df5", "#1b55a3"] };
const P = 39;
const H = 44; // from the backbone to the middle of a pair
const shapes = { A: `M-13 0H13V${H - 8}L0 ${H + 4}L-13 ${H - 8}Z`, T: `M-13 0H13V${H + 4}L0 ${H - 8}L-13 ${H + 4}Z`, G: `M-13 0H13V${H - 8}Q0 ${H + 12} -13 ${H - 8}Z`, C: `M-13 0H13V${H + 2}Q0 ${H - 18} -13 ${H + 2}Z` };
shapes.U = shapes.T;
function Base({ base, x, y, up = false, rna = false, k = 1, opacity = 1, odd = false }) {
  const [fill, edge] = paint[base];
  return (
    <g transform={`translate(${x} ${y})`} opacity={opacity}>
      <g transform={`scale(${k} ${up ? -k : k})`}>
        <path d={shapes[base]} fill={fill} stroke={edge} strokeWidth="2" strokeLinejoin="round" />
        <rect x={-P / 2 - 0.5} y="-13" width={P + 1} height="13" rx="4" fill={rna ? "#c4b5fd" : "#b8c4d6"} stroke={rna ? "#7c3aed" : "#6b7c95"} strokeWidth="1.6" /><circle cy="-6.5" r="4.6" fill={rna ? "#7c3aed" : "#5d6f8a"} />
      </g>
      {odd && <circle cy={(up ? -1 : 1) * 20 * k} r="14" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeDasharray="4 3" />}
      <text y={(up ? -1 : 1) * 19 * k + 6.5} textAnchor="middle" style={{ fontSize: 18, fontWeight: 800, fill: "#fff", stroke: edge, strokeWidth: 3, paintOrder: "stroke" }}>{base}</text>
    </g>
  );
}
const X = (n) => 46 + n * P;
const Amino = ({ name, x, y, r = 21 }) => <g transform={`translate(${x} ${y})`}><circle r={r} fill={colorOf(name)} stroke="#fff" strokeWidth="3" /><circle cx={-r * 0.3} cy={-r * 0.35} r={r * 0.28} fill="#fff" opacity=".4" /><text y="5" textAnchor="middle" style={{ fontSize: 14, fontWeight: 800, fill: "#fff" }}>{name}</text></g>;

export default function DnaFlat({ s, w, at, act, gene: GENE }) {
  const N = GENE.length;
  const made = Math.floor(at + 1e-6);
  const mrna = messenger(s.gene);
  const change = act && ((n) => act("base", n));
  const here = protein(mrna);
  // Only as far as the ribosome has come and no further than a stop.
  const read = here.chain.slice(0, Math.floor(at / 3 + 1e-6));
  const look = clamp(X(clamp(at, 0, N - 1)) - 180, 0, 768 - 360);
  const open = (n) => ease(at + 1.6 - n); // the two strands apart
  const bubble = (n) => (at >= N ? 0 : ease(1 - Math.abs(n - at + 1) / 4.4, 0, 0.55)); // where the polymerase is
  const arrive = (n) => ease(at - n + 1, 0, 0.9);
  return (
    <Scene width={768} height={352} crop={[look, 0, 360, 352]} label={w("scene", { name: w(s.mode), n: made })} style={{ background: "linear-gradient(#f6f9ff, #fff)" }}>
      {(narrow) => (
        <g>
          {s.mode === "copy" && (
            <g>
              {[...s.gene].map((base, n) => { const gap = open(n) * 76; const [a, b] = [124 - gap, 228 + gap]; const k = arrive(n); const other = partner(base); return (
                <g key={n}>
                  <Spot label={w("base", { n: n + 1, base })} onPress={change && (() => change(n))}><rect x={X(n) - P / 2} y={a - 14} width={P} height="64" fill="transparent" /><Base base={base} x={X(n)} y={a} odd={base !== GENE[n]} /></Spot>
                  <Base base={other} x={X(n)} y={b} up />
                  {open(n) < 0.15 && <path d={base === "A" || base === "T" ? `M${X(n) - 5} 173v6M${X(n) + 5} 173v6` : `M${X(n) - 7} 173v6M${X(n)} 173v6M${X(n) + 7} 173v6`} stroke="#0f172a" strokeWidth="2" />}
                  {k > 0 && <><Base base={other} x={X(n)} y={between(200, a + 100, k)} up opacity={k} /><Base base={base} x={X(n)} y={between(152, b - 100, k)} opacity={k} /></>}
                </g>); })}
              {at < N - 1 && <g transform={`translate(${X(Math.min(N, at + 2.1))} 176)`}><path d="M-26 -30Q14 -44 28 0Q14 44 -26 30Q-8 0 -26 -30Z" fill="#f472b6" stroke="#9d174d" strokeWidth="2.5" opacity=".93" /><Word x="2" y="58" size={14} halo>{w("helicase")}</Word></g>}
              {!narrow && <><Word x="10" y="20" anchor="start" size={14}>{`${w("template")} (3′ → 5′)`}</Word><Word x="10" y="346" anchor="start" size={14}>{`${w("coding")} (5′ → 3′)`}</Word></>}
            </g>
          )}
          {s.mode === "write" && (
            <g>
              {at < N && <g transform={`translate(${X(at - 1)} 196)`}><path d="M-100 -62C-104 -116 76 -124 98 -70C124 -10 108 92 44 102C-30 110 -100 74 -100 -62Z" fill="#fbcfe8" stroke="#db2777" strokeWidth="2.5" /><Word x="2" y="118" size={14} halo>{w("polymerase")}</Word></g>}
              {[...s.gene].map((base, n) => { const gap = bubble(n) * 62; return <g key={n}><Base base={partner(base)} x={X(n)} y={166 - gap} />{gap < 6 && <path d={base === "A" || base === "T" ? `M${X(n) - 5} 215v5M${X(n) + 5} 215v5` : `M${X(n) - 7} 215v5M${X(n)} 215v5M${X(n) + 7} 215v5`} stroke="#0f172a" strokeWidth="2" />}</g>; })}
              {[...s.gene].map((base, n) => <Spot key={n} label={w("base", { n: n + 1, base })} onPress={change && (() => change(n))}><rect x={X(n) - P / 2} y="220" width={P} height="64" fill="transparent" /><Base base={base} x={X(n)} y={270} up odd={base !== GENE[n]} /></Spot>)}
              {[...mrna].map((base, n) => { const k = arrive(n); const away = ease(at >= N ? 9 : at - n, 1.7, 5); return k > 0 && <Base key={n} base={base} x={X(n)} y={between(between(120, 166, k), 42, away)} rna opacity={k} />; })}
              {codonsOf(mrna).map((codon, n) => at >= n * 3 + 7.5 || at >= N ? <g key={n}><path d={`M${X(n * 3) - 15} 96v7H${X(n * 3 + 2) + 15}v-7`} fill="none" stroke="#7c3aed" strokeWidth="2" /><Word x={X(n * 3 + 1)} y="121" size={15} color="#5b21b6" halo>{codon}</Word></g> : null)}
              {!narrow && <><Word x="10" y="22" anchor="start" size={14} color="#5b21b6">{`${w("rna")} (5′ → 3′)`}</Word><Word x="758" y="144" anchor="end" size={14} halo>{`${w("coding")} (5′ → 3′)`}</Word><Word x="10" y="302" anchor="start" size={14} halo>{`${w("template")} (3′ → 5′)`}</Word></>}
            </g>
          )}
          {s.mode === "read" && (
            <g>
              {at < N && <g transform={`translate(${X(Math.min(N - 3, at) + 1) - 2} 0)`} style={{ transition: "none" }}>
                <path d="M-112 196C-130 90 -70 70 0 72S128 92 112 196C108 216 -106 216 -112 196Z" fill="#fde3c0" stroke="#d08a3a" strokeWidth="2.5" opacity=".9" /><path d="M-106 226C-90 218 92 218 106 226C122 300 74 326 0 326S-120 300 -106 226Z" fill="#f9cf96" stroke="#d08a3a" strokeWidth="2.5" />
                <Word x="0" y="316" size={14}>{w("ribosome")}</Word>
              </g>}
              {[...mrna].map((base, n) => <Spot key={n} label={w("base", { n: n + 1, base: s.gene[n] })} onPress={change && (() => change(n))}><rect x={X(n) - P / 2} y="212" width={P} height="64" fill="transparent" /><Base base={base} x={X(n)} y={262} up rna odd={s.gene[n] !== GENE[n]} /></Spot>)}
              {codonsOf(mrna).map((codon, n) => {
                const one = amino(codon);
                if (n > here.chain.length || (one === "stop" && n !== here.chain.length)) return null;
                const k = ease(at - n * 3 + 1, 0, 1.2);
                const gone = ease(at - n * 3, 4, 6.4);
                if (k <= 0 || gone >= 1) return null;
                const [x, y] = [X(n * 3 + 1) - gone * 90, between(60, 162, k) - gone * 90];
                if (one === "stop") return <g key={n} transform={`translate(${x} ${y - 4})`} opacity={k}><path d="M-17 -40H17L40 -17V17L17 40H-17L-40 17V-17Z" fill="#dc2626" stroke="#fff" strokeWidth="4" /><Word y="7" size={18} color="#fff">{w("stop")}</Word></g>;
                return (
                  <g key={n} transform={`translate(${x} ${y})`} opacity={k * (1 - gone)}>
                    <path d="M0 -46V-20M0 -20C-34 -34 -44 -4 -20 2C-44 14 -14 24 -8 12V24H8V12C14 24 44 14 20 2C44 -4 34 -34 0 -20Z" fill="#a7e0d5" stroke="#0f766e" strokeWidth="2.5" strokeLinejoin="round" />
                    <rect x="-57" y="20" width="114" height="10" rx="4" fill="#a7e0d5" stroke="#0f766e" strokeWidth="2" />
                    {[...antiOf(codon)].map((base, m) => <g key={m} transform={`translate(${(m - 1) * P} 30)`}><path d="M-12 0H12V18H-12Z" fill={paint[base][0]} stroke={paint[base][1]} strokeWidth="1.6" /><text y="14.5" textAnchor="middle" style={{ fontSize: 15, fontWeight: 800, fill: "#fff" }}>{base}</text></g>)}
                    {Math.floor(at / 3 + 1e-6) <= n && <Amino name={one} x={0} y={-58} />}
                  </g>
                );
              })}
              {(() => { const end = Math.min(X(Math.min(at, N) + 1), 740); const from = narrow ? look : 0; return read.map((name, n) => { const back = read.length - 1 - n; const x = Math.max(from + 26 + n * 40, end - 44 - back * 40); const y = 46 + Math.sin(n * 1.3) * 9; return <g key={n}>{n < read.length - 1 && <path d={`M${x + 14} ${y}L${x + 30} ${46 + Math.sin((n + 1) * 1.3) * 9}`} stroke="#475569" strokeWidth="6" />}<Amino name={name} x={x} y={y} /></g>; }); })()}
              {!narrow && <><Word x="10" y="298" anchor="start" size={14} halo>{`${w("rna")} (5′ → 3′)`}</Word></>}
            </g>
          )}
        </g>
      )}
    </Scene>
  );
}
