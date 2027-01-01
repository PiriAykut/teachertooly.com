/* eslint-disable react/prop-types */
import { between, blend, chance, ease, track } from "./biology.logic";
import { Ball, Bust, Scene } from "./biologyParts";
import { absorbed, foods, organs } from "./digestion.logic";
import { Food } from "./digestionParts";
import { clamp } from "./science.logic";
import { Spot } from "./scienceParts";

// The digestive system as a drawing.

const lines = {
  mouth: track([[101, 88], [122, 84], [140, 86], [152, 96]]), gullet: track([[152, 96], [159, 116], [160, 150], [168, 192]]),
  stomach: track([[168, 192], [196, 206], [222, 214], [224, 236], [204, 252], [172, 256], [140, 250]]),
  small: track([[140, 250], [118, 246], [106, 258], [106, 280], [126, 292], [200, 290], [218, 300], [200, 310], [122, 310], [108, 320], [122, 331], [198, 331], [214, 341], [198, 351], [130, 352], [92, 352]]),
  large: track([[84, 352], [72, 336], [70, 290], [80, 272], [120, 274], [200, 274], [240, 270], [254, 284], [254, 340], [242, 366], [200, 370], [168, 372], [160, 384], [160, 402]]),
};
const colon = "M74 356C70 340 68 316 70 290C70 276 78 272 92 273C140 279 190 279 238 271C252 270 256 278 256 292V338C256 362 236 368 208 367C180 364 162 368 160 384V410";
const stomachShape = "M158 176L172 174C174 188 182 190 190 182C204 168 238 172 246 196C254 222 240 254 212 264C188 272 158 268 136 262L134 244C156 246 176 244 186 236C192 228 184 212 172 204C164 198 160 190 158 176Z";
const tints = { bread: "#e0ab63", chicken: "#c98a4e", cheese: "#f2c746", beans: "#dcc08f", apple: "#e7a08a" };
const dots = { starch: "#f59e0b", protein: "#8b5cf6", fat: "#eab308" };

function Insides({ s, at, now, here, w, press }) {
  const part = organs[here];
  const along = (at - part.from) / (part.to - part.from);
  const wave = Math.sin(now * 3);
  const glow = (id) => (here === id ? { "data-glow": "on" } : {});
  const organ = (id, shape) => <Spot label={w(id)} pressed={here === id} onPress={press && (() => press(id))} {...glow(id)}>{shape}</Spot>;
  const mash = ease(at, 20, 38); // from a bite to pulp
  const waste = ease(at, 72, 92);
  const color = blend(blend(tints[s.food], "#e3c78d", mash), "#7c4f26", waste);
  // The bite is many bits: close together in the gullet, spread out as pulp.
  const wide = here === "stomach" ? 0.3 : here === "small" ? 0.16 : here === "large" ? 0.1 : here === "mouth" ? 0.08 : 0.07;
  const bits = Array.from({ length: 26 }, (_, n) => {
    const where = clamp(along + (chance(n) - 0.5) * wide * 2, 0, 1);
    const [x, y] = lines[here].at(where);
    const loose = here === "stomach" ? 11 : here === "mouth" ? 5 : here === "large" ? 4.5 : 3.2;
    return [x + (chance(n + 50) - 0.5) * loose * 2 + (here === "stomach" ? Math.sin(now * 2.4 + n) * 3 : 0), y + (chance(n + 90) - 0.5) * loose * 2, between(here === "gullet" ? 4 : 4.6, 3.3, mash) + chance(n + 7)];
  });
  const into = at > 52 && at < 73;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><Ball id="bi-stomach" light="#ffd6da" color="#f29aa9" dark="#cf6b82" /><Ball id="bi-liver" light="#c56a4e" color="#9f3f2a" dark="#6d2417" cx="30%" cy="20%" /></defs>
      <path d="M54 410C58 320 64 220 66 186M266 410C262 320 256 220 254 186" fill="none" stroke="#e8b893" strokeWidth="2.5" opacity=".8" />
      <path d="M100 79Q120 72 146 80Q152 86 148 94Q124 88 102 96Q96 88 100 79Z" fill="#b94a55" /><path d="M106 80v5M112 78v5M118 77v5M108 95v-5M114 93v-4M120 92v-4" stroke="#fff" strokeWidth="4.4" strokeLinecap="butt" /><path d={`M112 ${91 + wave * (here === "mouth" ? 1.5 : 0)}Q130 82 146 92`} fill="none" stroke="#ef8c95" strokeWidth="6" />
      {organ("gullet", <><path d="M152 92C158 104 160 116 160 130V176" fill="none" stroke="#a84e63" strokeWidth="16" /><path d="M152 92C158 104 160 116 160 130V176" fill="none" stroke="#f3a5b3" strokeWidth="11" /></>)}
      {organ("large", <><path d={colon} fill="none" stroke="#8a4a25" strokeWidth="25" /><path d={colon} fill="none" stroke="#d48d5c" strokeWidth="20" /><path d={colon} fill="none" stroke="#8a4a25" strokeWidth="20" strokeDasharray="2 13" strokeLinecap="butt" opacity=".55" /><path d={colon} fill="none" stroke="#f0b68c" strokeWidth="4" opacity=".7" /></>)}
      {organ("small", <><path d={lines.small.d} fill="none" stroke="#a84e63" strokeWidth="13.5" /><path d={lines.small.d} fill="none" stroke="#f6b9b4" strokeWidth="9.5" /><path d={lines.small.d} fill="none" stroke="#fff" strokeWidth="2" opacity=".5" transform="translate(-1 -2)" /></>)}
      <path d="M120 262C140 254 166 264 190 260C212 256 230 246 240 250C244 258 226 268 204 272C176 276 140 278 124 274C114 272 114 266 120 262Z" fill="#f6d06f" stroke="#a87718" strokeWidth="2.2" />
      <path d="M92 222C84 226 82 244 92 250C102 250 106 236 104 222Z" fill="#6aa84f" stroke="#38682a" strokeWidth="2.2" /><path d="M100 246Q110 250 108 264" fill="none" stroke="#6aa84f" strokeWidth="4" />
      {organ("stomach", <><path d={stomachShape} transform={here === "stomach" ? `translate(200 222) scale(${1 + wave * 0.025} ${1 - wave * 0.025}) translate(-200 -222)` : undefined} fill="url(#bi-stomach)" stroke="#a84e63" strokeWidth="2.8" /><path d="M200 186q20 -6 34 12M214 250q18 -8 22 -28" fill="none" stroke="#fff" strokeWidth="4" opacity=".55" /></>)}
      <path d="M72 198C76 176 112 168 150 172C176 174 196 178 206 186C196 196 176 198 162 206C140 220 112 232 88 238C72 236 68 216 72 198Z" fill="url(#bi-liver)" stroke="#5a1c12" strokeWidth="2.6" /><path d="M86 196q10 -12 34 -13" stroke="#f0b29a" strokeWidth="4" fill="none" opacity=".6" /><path d="M150 173Q146 192 154 209" stroke="#5a1c12" strokeWidth="1.8" fill="none" />
      {here === "small" && [0, 1, 2, 3, 4].map((n) => { const t = (now * 0.5 + n / 5) % 1; return <circle key={n} cx={between(98, 107, t)} cy={between(242, 284, t)} r="2.6" fill="#4d7c2f" opacity={along < 0.5 ? 1 : 0} />; })}
      {bits.map(([x, y, r], n) => <circle key={n} cx={x} cy={y} r={r} fill={color} stroke={blend(color, "#3b2410", 0.45)} strokeWidth="1" opacity={here === "small" && n % 2 ? 1 - absorbed(at) : 1} />)}
      {into && Array.from({ length: 9 }, (_, n) => { const t = (now * 0.6 + chance(n)) % 1; const [x, y] = lines.small.at(clamp(along + (chance(n + 20) - 0.5) * 0.3, 0, 1)); const kind = ["starch", "protein", "fat"][n % 3]; return foods[s.food][kind] > 1 && <circle key={n} cx={x + (chance(n + 3) - 0.5) * 30 * t} cy={y - 26 * t} r="3.4" fill={dots[kind]} stroke="#fff" strokeWidth="1" opacity={1 - t} />; })}
      {at < 2 && <g transform={`translate(${between(62, 88, at / 2)} 92)`}><Food kind={s.food} k={0.62} /></g>}
    </g>
  );
}

const spots = { mouth: [[116, 88], [30, 92], -1], liver: [[100, 200], [30, 190], -1], gall: [[92, 238], [30, 226], -1], large: [[72, 316], [30, 300], -1], gullet: [[161, 140], [296, 126], 1], stomach: [[236, 206], [296, 196], 1], pancreas: [[228, 254], [296, 240], 1], small: [[206, 312], [296, 312], 1] };
const OX = 74;


export default function DigestionFlat({ s, w, act, at, here, running, clock }) {
  return (
    <Scene width={470} height={404} crop={[OX + 20, 0, 282, 404]} limit={380} label={w("scene", { name: w(here) })} style={{ background: "linear-gradient(#fffaf4, #fff)" }}
      names={s.names ? Object.entries(spots).map(([id, [p, to, side]]) => ({ id, text: w(id), at: [p[0] + OX, p[1]], to: [to[0] + OX, to[1]], side, strong: id === here })) : []}>
      <g transform={`translate(${OX} 0)`}><Bust bottom={412} /><Insides s={s} at={at} now={(running ? clock : s.clock.at * 400) / 1000 % 1e5} here={here} w={w} press={act && ((id) => act("organ", id))} /></g>
    </Scene>
  );
}
