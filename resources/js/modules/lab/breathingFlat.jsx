/* eslint-disable react/prop-types */
import { Handle } from "../kit/ui";
import { chance, fraction, track } from "./biology.logic";
import { Ball, Bust, Fade, Scene } from "./biologyParts";
import { clamp } from "./science.logic";
import { Arrow } from "./scienceParts";

// Breathing as a drawing: the body cut open from the front, and the bottle model.

// The branches of the bronchi in one lung: [line, width].
const branches = (() => {
  const out = [];
  const grow = (x, y, turn, long, wide, left) => {
    const [x2, y2] = [x + Math.cos(turn) * long, y + Math.sin(turn) * long];
    out.push([`M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`, wide]);
    if (left) for (const [k, side] of [[0.82, 0.5], [0.7, -0.55]]) grow(x2, y2, turn + side, long * k, wide * 0.68, left - 1);
  };
  grow(0, 0, 0.55, 24, 7.5, 0);
  for (const [turn, long] of [[-0.75, 17], [0.3, 17], [1.15, 24]]) grow(20, 12.5, turn, long, 4.6, 3);
  return out;
})();
const Tree = () => branches.map(([d, wide], n) => <path key={n} d={d} stroke="#eaf6fb" strokeWidth={wide} strokeLinecap="round" />);
const airway = track([[99, 66], [110, 61], [130, 60], [150, 74], [158, 98], [160, 132], [160, 164]]);
const sides = [track([[160, 160], [146, 172], [128, 186], [112, 200]]), track([[160, 160], [176, 172], [192, 186], [206, 200]])];
const dots = Array.from({ length: 70 }, (_, n) => [chance(n), chance(n + 100), chance(n + 200)]);

function Person({ full, flow, far }) {
  const wide = 1 + full * 0.1;
  const tall = 1 + full * 0.27;
  const dome = 244 + full * 36;
  const edge = 284;
  const skin = "#e8b893";
  const speed = Math.min(1, Math.abs(flow) * 2.2);
  const lungs = (x, y) => `translate(${x} ${y}) scale(${wide} ${tall}) translate(${-x} ${-y})`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><Ball id="bi-lungs" light="#ffe3e6" color="#f4a7b4" dark="#d77a8d" /><Ball id="bi-heart2" light="#e98a7f" color="#c34b4b" dark="#8c2f37" /><Fade id="bi-belly" from="#f5c9ae" to="#eab18f" /></defs>
      <Bust />
      <path d="M54 350C58 300 64 220 66 186M266 350C262 300 256 220 254 186" fill="none" stroke={skin} strokeWidth="2.5" opacity=".8" />
      <g fill="none" stroke="#fff5e6" strokeWidth="8.5" transform={`translate(160 130) scale(${1 + full * 0.07} 1) translate(-160 ${-130 - full * 7})`}>
        {[0, 1, 2, 3, 4, 5].map((n) => <path key={n} d={`M154 ${148 + n * 20}C${118 - n * 3} ${132 + n * 19} ${84 - n * 3} ${146 + n * 20} ${80 - n * 2.4} ${172 + n * 20}M166 ${148 + n * 20}C${202 + n * 3} ${132 + n * 19} ${236 + n * 3} ${146 + n * 20} ${240 + n * 2.4} ${172 + n * 20}`} stroke="#e0bb95" strokeWidth="10.5" />)}
        {[0, 1, 2, 3, 4, 5].map((n) => <path key={n} d={`M154 ${148 + n * 20}C${118 - n * 3} ${132 + n * 19} ${84 - n * 3} ${146 + n * 20} ${80 - n * 2.4} ${172 + n * 20}M166 ${148 + n * 20}C${202 + n * 3} ${132 + n * 19} ${236 + n * 3} ${146 + n * 20} ${240 + n * 2.4} ${172 + n * 20}`} strokeWidth="7" />)}
      </g>
      <path d={`M72 ${edge + 6}C84 ${dome + 6} 108 ${dome - 2} 126 ${dome}C146 ${dome + 2} 150 ${dome + 12} 160 ${dome + 12}C172 ${dome + 12} 176 ${dome + 4} 194 ${dome + 4}C212 ${dome + 2} 236 ${dome + 10} 248 ${edge + 6}L254 352H66Z`} fill="url(#bi-belly)" />
      <g transform={lungs(148, 142)}>
        <path d="M132 142C106 140 88 176 83 236Q106 226 144 246Q152 212 148 182C147 160 144 146 132 142Z" fill="url(#bi-lungs)" stroke="#b0596b" strokeWidth="2.4" /><path d="M147 200Q118 196 92 186M145 222Q116 206 94 190" fill="none" stroke="#c77486" strokeWidth="1.6" opacity=".8" />
      </g>
      <g transform={lungs(172, 142)}>
        <path d="M188 142C214 140 232 176 237 238Q214 228 190 246Q180 236 186 222Q172 214 173 182C174 160 176 146 188 142Z" fill="url(#bi-lungs)" stroke="#b0596b" strokeWidth="2.4" /><path d="M190 198Q212 200 234 214" fill="none" stroke="#c77486" strokeWidth="1.6" opacity=".8" />
      </g>
      <g fill="none"><g transform={`translate(160 166) scale(${-wide} ${tall})`}><g stroke="#9db9c7"><Tree /></g></g><g transform={`translate(160 166) scale(${wide * 0.94} ${tall * 0.96})`}><Tree /></g></g>
      {dots.slice(0, Math.round(22 + full * 48)).map(([a, b, c], n) => { const side = n % 2 ? 1 : -1; const y = 158 + b * (dome - 186); const reach = 14 + 48 * Math.sqrt(b) * wide; return <circle key={n} cx={160 + side * (20 + a * reach) + Math.sin(far * 9 + n) * 2} cy={y + Math.cos(far * 8 + n * 2) * 2} r="2.5" fill={flow < 0 && c < 0.3 ? "#64748b" : "#0ea5e9"} opacity=".8" />; })}
      <path d={`M166 ${198 + full * 16}C148 ${196 + full * 16} 146 ${222 + full * 18} 164 ${236 + full * 26}C180 ${250 + full * 28} 200 ${246 + full * 30} 200 ${232 + full * 26}C200 ${210 + full * 20} 186 ${196 + full * 16} 166 ${198 + full * 16}Z`} fill="url(#bi-heart2)" stroke="#7f2a31" strokeWidth="2" />
      <path d={`M72 ${edge + 6}C84 ${dome + 6} 108 ${dome - 2} 126 ${dome}C146 ${dome + 2} 150 ${dome + 12} 160 ${dome + 12}C172 ${dome + 12} 176 ${dome + 4} 194 ${dome + 4}C212 ${dome + 2} 236 ${dome + 10} 248 ${edge + 6}`} fill="none" stroke="#8c2f37" strokeWidth="12" />
      <path d={`M72 ${edge + 6}C84 ${dome + 6} 108 ${dome - 2} 126 ${dome}C146 ${dome + 2} 150 ${dome + 12} 160 ${dome + 12}C172 ${dome + 12} 176 ${dome + 4} 194 ${dome + 4}C212 ${dome + 2} 236 ${dome + 10} 248 ${edge + 6}`} fill="none" stroke="#d9655f" strokeWidth="7.5" />
      <path d={airway.d} fill="none" stroke="#8fb3c4" strokeWidth="17" /><path d={airway.d} fill="none" stroke="#eaf6fb" strokeWidth="12" /><path d="M152 108h16M152 117h16M152 126h16M152 135h16M152 144h16M152 153h16" stroke="#8fb3c4" strokeWidth="2.6" />
      {[airway, airway, ...sides].map((line, k) => Array.from({ length: 8 }, (_, n) => { const at = fraction(far * 2.4 + (n + k * 0.5) / 8); const [x, y] = line.at(at); return speed > 0.04 && <circle key={`${k}-${n}`} cx={x + (chance(n + k * 9) - 0.5) * 5} cy={y + (chance(n + 40) - 0.5) * 5} r="2.9" fill={flow < 0 && n % 3 === 0 ? "#64748b" : "#0ea5e9"} opacity={Math.min(1, speed * 2)} />; }))}
      {speed > 0.04 && <g opacity={Math.min(1, speed * 1.6)}>{flow > 0 ? <Arrow x1={24} y1={66} x2={74} y2={66} color="#0284c7" width={6} head={17} /> : <Arrow x1={78} y1={66} x2={28} y2={66} color="#64748b" width={6} head={17} />}</g>}
      {speed > 0.04 && [[54, 220, -14], [266, 220, 14]].map(([x, y, by]) => <Arrow key={x} x1={flow > 0 ? x : x + by * 1.6} y1={flow > 0 ? y : y - 12} x2={flow > 0 ? x + by * 1.6 : x} y2={flow > 0 ? y - 12 : y} color="#b45309" width={5} head={13} />)}
    </g>
  );
}
function Jar({ full, flow, far }) {
  const swell = 0.5 + full * 0.62;
  const sheet = 296 + full * 46;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><Ball id="bi-balloon" light="#ffc2b8" color="#ef6351" dark="#b93223" /><Fade id="bi-glass" from="#eef8fd" to="#d5ecf7" /></defs>
      <path d="M136 46H184V86C184 112 262 110 262 168V296H58V168C58 110 136 112 136 86Z" fill="url(#bi-glass)" stroke="#8ab4c9" strokeWidth="5" />
      <path d="M78 176Q80 136 112 124M76 200V262" fill="none" stroke="#fff" strokeWidth="8" opacity=".9" />
      <path d="M160 12V150M160 148L116 184M160 148L204 184" fill="none" stroke="#7b93a3" strokeWidth="17" /><path d="M160 12V150M160 148L116 184M160 148L204 184" fill="none" stroke="#f1f7fa" strokeWidth="11" />
      <rect x="132" y="40" width="56" height="34" rx="6" fill="#b9804e" stroke="#7c5230" strokeWidth="3" />
      {[116, 204].map((x) => <g key={x} transform={`translate(${x} 186) scale(${swell})`}><path d="M-7 0C-10 12 -40 20 -40 54C-40 84 -18 96 0 96S40 84 40 54C40 20 10 12 7 0Z" fill="url(#bi-balloon)" stroke="#8f2418" strokeWidth="2.5" /><path d="M-24 44q2 -14 12 -20" fill="none" stroke="#fff" strokeWidth="5" opacity=".7" /><path d="M-9 -3H9V6H-9Z" fill="#b93223" stroke="#8f2418" strokeWidth="2" /></g>)}
      {[track([[160, 8], [160, 148], [116, 186]]), track([[160, 8], [160, 148], [204, 186]])].map((line, k) => Array.from({ length: 9 }, (_, n) => { const [x, y] = line.at(fraction(far * 2.4 + (n + k / 2) / 9)); return Math.abs(flow) > 0.02 && <circle key={`${k}-${n}`} cx={x} cy={y} r="3" fill="#0ea5e9" />; }))}
      {Math.abs(flow) > 0.02 && (flow > 0 ? <Arrow x1={204} y1={8} x2={204} y2={40} color="#0284c7" width={6} head={16} /> : <Arrow x1={204} y1={40} x2={204} y2={8} color="#64748b" width={6} head={16} />)}
      <path d={`M58 292C90 ${296 + full * 8} 128 ${sheet - 4} 160 ${sheet}C192 ${sheet - 4} 230 ${296 + full * 8} 262 292`} fill="none" stroke="#9a5a12" strokeWidth="12" /><path d={`M58 292C90 ${296 + full * 8} 128 ${sheet - 4} 160 ${sheet}C192 ${sheet - 4} 230 ${296 + full * 8} 262 292`} fill="none" stroke="#f3b04e" strokeWidth="7" />
      <path d="M52 284H268" stroke="#64748b" strokeWidth="5" />
    </g>
  );
}
const spots = { body: { nose: [[122, 60], [106, 20], -1], windpipe: [[166, 122], [300, 96], 1], bronchus: [[184, 180], [300, 134], 1], lung: [[222, 204], [300, 172], 1], rib: [[250, 232], [300, 210], 1], diaphragm: [[226, 284], [300, 292], 1] }, bottle: { tube: [[162, 110], [238, 92], 1], jar: [[256, 146], [266, 130], 1], balloon: [[222, 216], [272, 210], 1], sheet: [[226, 300], [272, 300], 1] } };


export default function BreathingFlat({ s, w, act, watching, level, flow, way }) {
  const full = (level * s.depth) / 3;
  const [far, kind] = [level, s.view === "bottle" ? "bottle" : "body"];
  const room = kind === "body" ? 36 : 46;
  const knob = kind === "body" ? [160, 256 + full * 36] : [160, 308 + full * 46];
  const pull = (what, p) => {
    if (what === "down") return Math.hypot(p.x - knob[0], p.y - knob[1]) < 40;
    if (what === "move") act("level", clamp(((p.y - (knob[1] - full * room)) / ((room * s.depth) / 3)) * 100, 0, 100));
    return undefined;
  };
  return (
    <Scene width={410} height={362} crop={[10, 0, 300, 362]} limit={350} label={w("scene", { name: w(way) })} onPoint={watching ? undefined : pull} style={{ background: "linear-gradient(#f3faff, #fff)" }}
      names={s.names ? Object.entries(spots[kind]).map(([id, [at, to, side]]) => ({ id, text: w(id), at: id === "diaphragm" ? [at[0], at[1] - 30 + full * 34] : at, to, side })) : []}
      top={<Handle x={knob[0]} y={knob[1]} r={13} label={w("handle")} onKey={watching ? undefined : (_, dy) => act("level", clamp(level * 100 + dy * 5, 0, 100))}><circle r="22" fill="transparent" /><circle r="14" fill="rgb(var(--brand-600))" stroke="#fff" strokeWidth="3" /><path d="M0 -7l4 5h-8zM0 7l4 -5h-8z" fill="#fff" /></Handle>}>
      {kind === "body" ? <Person full={full} flow={flow} far={far} /> : <Jar full={full} flow={flow} far={far} />}
    </Scene>
  );
}
