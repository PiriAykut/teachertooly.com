/* eslint-disable react/prop-types */
import { between, fraction, track } from "./biology.logic";
import { Ball, Scene, Tube } from "./biologyParts";
import { T } from "./scienceParts";

// The heart cut open from the front, as the schoolbooks draw it.

const RED = "#e0393e";
const BLUE = "#3f74d8";
const wallRed = "#a8282f";
const wallBlue = "#274c9b";
const tracks = {
  svc: track([[98, 4], [98, 80], [99, 145], [110, 185], [124, 226], [138, 258], [166, 282]]), ivc: track([[62, 372], [70, 290], [80, 215], [100, 190], [122, 226], [138, 262], [166, 282]]),
  pulmonary: track([[166, 282], [176, 240], [167, 190], [184, 146], [214, 112], [262, 98], [346, 98]]), behind: track([[214, 112], [160, 108], [90, 110], [18, 114]]),
  vein1: track([[352, 146], [306, 158], [272, 184], [270, 226], [270, 262], [262, 298]]), vein2: track([[352, 184], [308, 178], [276, 192], [271, 226], [272, 262], [262, 298]]),
  aorta: track([[262, 298], [238, 250], [222, 194], [204, 144], [170, 106], [170, 66], [212, 42], [256, 64], [264, 150]]),
};
const aortaLine = "M222 196C216 150 168 130 168 90C168 26 262 26 262 90V150";
// Blood on its way: `far` in beats, `over` beats for the whole line.
function Cells({ line, far, over, count, when = () => true, dark }) {
  return Array.from({ length: count }, (_, n) => {
    const part = fraction((far + (n * over) / count) / over);
    const [x, y, turn] = tracks[line].at(part);
    const edge = Math.min(1, part * 9, (1 - part) * 9);
    return when(y, x) && <ellipse key={n} cx={x} cy={y} rx="5" ry="3.3" transform={`rotate(${turn} ${x} ${y})`} fill={dark ? "#c9dafc" : "#ffd3cf"} stroke={dark ? "#1e3f8a" : "#8f1d22"} strokeWidth="1" opacity={edge * 0.95} />;
  });
}
const Flap = ({ d, color = "#fff4d6" }) => <><path d={d} fill="none" stroke="#7a4b21" strokeWidth="6.4" strokeLinecap="round" /><path d={d} fill="none" stroke={color} strokeWidth="3.8" strokeLinecap="round" /></>;
// Between atrium and ventricle: hangs down when open; cords keep it from turning inside out.
function Door({ x1, x2, y, open, hold }) {
  const middle = (x1 + x2) / 2;
  const tips = [[between(middle - 1.5, x1 + 4, open), y + between(11, 27, open)], [between(middle + 1.5, x2 - 4, open), y + between(11, 27, open)]];
  return (
    <g>
      {tips.map(([x, t], n) => <path key={n} d={`M${x} ${t}L${hold[n][0]} ${hold[n][1]}M${x} ${t}L${hold[n][0] + (n ? 5 : -5)} ${hold[n][1] + 2}`} stroke="#fde9c8" strokeWidth="1.3" />)}
      {tips.map(([x, t], n) => <Flap key={n} d={`M${n ? x2 : x1} ${y}Q${between(n ? x2 : x1, x, 0.5)} ${between(y - 3, t, open ? 0.55 : 0.3)} ${x} ${t}`} />)}
    </g>
  );
}
// At the mouth of an artery: pockets that blood flowing back fills and shuts.
function Pockets({ x1, x2, y, open }) {
  const middle = (x1 + x2) / 2;
  return [x1, x2].map((x, n) => { const side = n ? -1 : 1; const tip = [between(middle - side * 1.2, x + side * 4, open), y - between(9, 22, open)]; return <Flap key={n} d={`M${x} ${y}Q${between(x + side * 12, x + side * 3, open)} ${y + between(7, -8, open)} ${tip[0]} ${tip[1]}`} />; });
}
const squeeze = (x, y, k, ky = k) => `translate(${x} ${y}) scale(${k} ${ky}) translate(${-x} ${-y})`;

function Inside({ b, beats }) {
  const atria = 1 - b.atria * 0.16;
  const pump = [1 - b.ventricles * 0.2, 1 - b.ventricles * 0.17];
  const whole = Math.floor(beats);
  const fill = whole + b.filling;
  const out = whole + b.ejected;
  return (
    <g strokeLinejoin="round">
      <defs>
        <Ball id="bi-muscle" light="#e58d80" color="#c65a54" dark="#8c2f37" cx="34%" cy="25%" />
        <Ball id="bi-blue" light="#6f9bef" color={BLUE} dark="#2a55ad" /><Ball id="bi-red" light="#f5706c" color={RED} dark="#b3212b" />
      </defs>
      {[150, 180].map((y) => <Tube key={y} d={`M14 ${y}H70`} wide={13} wall={3} color={RED} edge={wallRed} />)}
      <Tube d="M214 112C170 104 90 108 14 114" wide={22} color={BLUE} edge={wallBlue} />
      <Cells line="behind" far={out} over={2} count={6} dark />
      <g transform={squeeze(200, 190, 1 - b.ventricles * 0.025)}>
        <path d="M56 152C48 186 54 216 72 234C84 268 134 326 250 354C282 362 304 358 316 334C348 298 352 240 331 197C338 160 322 127 290 127C262 125 240 132 222 150L150 150C140 119 84 111 65 131Z" fill="url(#bi-muscle)" stroke="#6d1f29" strokeWidth="3" />
        <path d="M330 232C338 268 326 306 302 332M92 262C118 300 168 328 226 342" fill="none" stroke="#f6b7a8" strokeWidth="4" strokeLinecap="round" opacity=".5" />
      </g>
      <Tube d="M98 2V150" wide={27} color={BLUE} edge={wallBlue} /><Tube d="M62 374C66 320 74 260 82 206" wide={27} color={BLUE} edge={wallBlue} />
      {[[183, 50, 176], [212, 42, 212], [241, 50, 249]].map(([x, y, to]) => <Tube key={x} d={`M${x} ${y}L${to} 0`} wide={11} wall={3} color={RED} edge={wallRed} />)}
      <Tube d={aortaLine} wide={31} wall={4} color={RED} edge={wallRed} />
      <Cells line="aorta" far={out} over={2} count={16} when={(y, x) => y < 186 && !(x > 246 && y > 74)} />
      <Tube d="M264 104C262 96 300 96 346 98" wide={22} color={BLUE} edge={wallBlue} />
      <Tube d="M167 196C168 158 196 140 212 114C222 98 250 98 276 98" wide={29} wall={4} color={BLUE} edge={wallBlue} />
      {[146, 184].map((y) => <Tube key={y} d={`M352 ${y}H300`} wide={15} wall={3} color={RED} edge={wallRed} />)}
      <path d="M68 142C58 162 62 204 84 217L140 217C148 200 144 160 132 142C112 124 82 124 68 142Z" fill="url(#bi-blue)" stroke={wallBlue} strokeWidth="2.5" transform={squeeze(110, 214, atria)} />
      <path d="M246 152C262 136 306 136 318 156C326 180 312 202 296 215L246 215C234 196 234 166 246 152Z" fill="url(#bi-red)" stroke={wallRed} strokeWidth="2.5" transform={squeeze(272, 212, atria)} />
      <rect x="85" y="128" width="26" height="22" fill={BLUE} /><path d="M69 232L96 236L96 204L74 200Z" fill={BLUE} opacity=".9" />
      <path d="M104 217H146L152 194H183C186 226 200 272 240 324C200 320 130 290 104 217Z" fill="url(#bi-blue)" stroke={wallBlue} strokeWidth="2.5" transform={squeeze(156, 205, ...pump)} />
      <path d="M206 198H239L247 216H295C318 250 310 302 278 332C262 338 250 320 240 300C222 262 206 232 206 198Z" fill="url(#bi-red)" stroke={wallRed} strokeWidth="2.5" transform={squeeze(252, 206, ...pump)} />
      <rect x="107" y="208" width="34" height="18" fill={BLUE} /><rect x="250" y="207" width="42" height="18" fill={RED} />
      <rect x="153" y="186" width="29" height="18" fill={BLUE} /><rect x="207" y="188" width="31" height="18" fill={RED} />
      <path d="M128 282q6 -16 14 -18l8 30zM288 290q-2 -18 -10 -22l-10 34z" fill="#c65a54" stroke="#6d1f29" strokeWidth="1.5" transform={squeeze(200, 215, 1, pump[1])} />
      <Cells line="svc" far={fill} over={3} count={14} dark /><Cells line="ivc" far={fill + 0.1} over={3} count={14} dark />
      <Cells line="pulmonary" far={out} over={2} count={13} dark />
      <Cells line="vein1" far={fill} over={3} count={12} /><Cells line="vein2" far={fill + 0.12} over={3} count={12} />
      <Cells line="aorta" far={out} over={2} count={16} when={(y) => y >= 186} />
      <Door x1={106} x2={143} y={216} open={b.av} hold={[[140, between(266, 258, b.ventricles)], [142, between(266, 258, b.ventricles)]]} />
      <Door x1={249} x2={293} y={215} open={b.av} hold={[[276, between(272, 262, b.ventricles)], [279, between(272, 262, b.ventricles)]]} />
      <Pockets x1={152} x2={183} y={197} open={b.sl} /><Pockets x1={206} x2={239} y={199} open={b.sl} />
    </g>
  );
}

const [OX, K] = [200, 0.9];
const spots = { svc: [-1, [98, 60], 40], semi: [-1, [160, 190], 84], ra: [-1, [88, 172], 128], tri: [-1, [122, 232], 178], rv: [-1, [158, 262], 226], ivc: [-1, [68, 320], 278], aorta: [1, [240, 50], 30], pa: [1, [310, 98], 76], pv: [1, [338, 148], 122], la: [1, [298, 178], 166], mitral: [1, [280, 234], 210], lv: [1, [286, 284], 254] };


export default function HeartFlat({ s, w, b, beats }) {
  const names = s.names ? Object.entries(spots).map(([id, [side, [x, y], to]]) => ({ id, text: w(id), at: [OX + x * K, 2 + y * K], to: [side < 0 ? 190 : 546, to], side })) : [];
  return (
    <Scene width={740} height={338} crop={[OX + 4, 0, 324, 338]} label={w("scene", { name: w(b.stage) })} names={names} style={{ background: "linear-gradient(#fff, #fff7f5)" }}
      top={(narrow) => !narrow && <><T x="10" y="326" anchor="start" soft style={{ fontSize: 13 }}>{w("rightSide")}</T><T x="730" y="326" anchor="end" soft style={{ fontSize: 13 }}>{w("leftSide")}</T></>}>
      <g transform={`translate(${OX} 2) scale(${K})`}><Inside b={b} beats={beats} /></g>
    </Scene>
  );
}
