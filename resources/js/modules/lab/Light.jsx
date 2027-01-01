/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { Canvas, Handle } from "../kit/ui";
import useTool from "../kit/useTool";
import { imageOf, media, raysOf, refract } from "./light.logic";
import { clamp, oneOf, range, settings } from "./science.logic";
import { Arrow, Facts, Lab, T, useNumber } from "./scienceParts";

const words = {
  topic: ["Konu", "Topic"], reflect: ["Yansıma", "Reflection"], refract: ["Kırılma", "Refraction"], lens: ["Mercekler", "Lenses"], mirror: ["Aynalar", "Mirrors"],
  angle: ["Geliş Açısı (°)", "Angle Of Incidence (°)"], back: ["Yansıma Açısı", "Angle Of Reflection"], incidence: ["Geliş Açısı", "Angle Of Incidence"], out: ["Kırılma Açısı", "Angle Of Refraction"], critical: ["Sınır Açısı", "Critical Angle"], index: ["Kırıcılık İndisleri", "Refractive Indices"], mirrored: ["Yansıyan Işık", "Light Reflected"],
  from: ["Üst Ortam", "Upper Medium"], to: ["Alt Ortam", "Lower Medium"], air: ["Hava", "Air"], water: ["Su", "Water"], glass: ["Cam", "Glass"], diamond: ["Elmas", "Diamond"], normal: ["Normal", "Normal"], flat: ["Düz Ayna", "Plane Mirror"],
  lensKind: ["Mercek", "Lens"], convexLens: ["İnce Kenarlı", "Convex"], concaveLens: ["Kalın Kenarlı", "Concave"], mirrorKind: ["Ayna", "Mirror"], plane: ["Düz", "Plane"], concave: ["Çukur", "Concave"], convex: ["Tümsek", "Convex"],
  f: ["Odak Uzaklığı (cm)", "Focal Length (cm)"], distance: ["Cismin Uzaklığı (cm)", "Object Distance (cm)"], height: ["Cismin Boyu (cm)", "Object Height (cm)"], image: ["Görüntü", "Image"], object: ["Cisim", "Object"], imageAt: ["Görüntünün Uzaklığı", "Image Distance"], size: ["Görüntünün Boyu", "Image Height"],
  real: ["gerçek", "real"], virtual: ["sanal", "virtual"], upright: ["düz", "upright"], inverted: ["ters", "upside down"], bigger: ["cisimden büyük", "larger than the object"], smaller: ["cisimden küçük", "smaller than the object"], equal: ["cisimle aynı boyda", "the same size as the object"], noImage: ["Görüntü Oluşmaz", "No Image"], noImageText: ["Cisim odakta: ışınlar birbirine paralel gider.", "The object is at the focus: the rays leave parallel."],
  lawBack: ["Geliş açısı, yansıma açısına eşittir.", "The angle of incidence equals the angle of reflection."], toNormal: ["Işın daha yoğun ortama geçerken normale yaklaşır.", "Entering the optically denser medium, the ray bends towards the normal."], fromNormal: ["Işın daha az yoğun ortama geçerken normalden uzaklaşır.", "Entering the optically less dense medium, the ray bends away from the normal."], straight: ["Işın doğrultusunu değiştirmez.", "The ray goes straight on."], total: ["Tam Yansıma!", "Total Internal Reflection!"], totalText: ["Açı, sınır açısından büyük: ışığın tümü geri yansır.", "The angle is beyond the critical angle: all the light is reflected."],
  drawing: ["Işın çizimi", "Ray diagram"], source: ["Işık kaynağı", "Light source"], tip: ["Cismin ucu", "Tip of the object"], hintRay: ["Işık kaynağını sürükleyerek açıyı değiştirin.", "Drag the light source to change the angle."], hintTip: ["Cismin ucunu sürükleyin: uzaklığı ve boyu değişir.", "Drag the tip of the object to change its distance and height."],
  noteRay: ["Tek renkli ışık ve düzgün yüzeyler varsayılır. İndisler yaklaşıktır: hava 1,00, su 1,33, cam 1,50, elmas 2,42. Açılar yüzeyin normaliyle ölçülür.", "Light of one colour and smooth surfaces are assumed. Indices are approximate: air 1.00, water 1.33, glass 1.50, diamond 2.42. Angles are measured from the normal."],
  noteLens: ["İnce mercek ve eksene yakın ışın yaklaşımı kullanılır: 1/f = 1/d + 1/g. Işınlar merceğin ya da aynanın ortasındaki düz çizgide kırılıyor gibi çizilir.", "The thin-lens, near-axis approximation is used: 1/f = 1/do + 1/di. Rays are drawn as if they turned at the flat line in the middle of the lens or mirror."],
};
const fields = settings({
  topic: oneOf("reflect", "refract", "lens", "mirror"), angle: range(0, 89), from: oneOf(...Object.keys(media)), to: oneOf(...Object.keys(media)),
  lensKind: oneOf("convexLens", "concaveLens"), mirrorKind: oneOf("plane", "concave", "convex"), f: range(5, 15), distance: range(3, 38), height: range(1, 10),
});
export const def = {
  id: "light",
  words,
  initial: () => ({ topic: "refract", angle: 45, from: "air", to: "water", lensKind: "convexLens", mirrorKind: "concave", f: 10, distance: 25, height: 6 }),
  check: (s) => (fields.check(s) ? s : null),
  reduce: (s, action, value) => (action === "tip" ? fields.put(fields.put(s, "distance", value?.distance), "height", value?.height) : fields.put(s, action, value)),
  controls: (s, w) => fields.controls(s, w, ["topic", ...{ reflect: ["angle"], refract: ["from", "to", "angle"], lens: ["lensKind", "distance", "height", "f"], mirror: ["mirrorKind", "distance", "height", s.mirrorKind !== "plane" && "f"] }[s.topic]]),
};

const rad = Math.PI / 180;
const ray = "#dc2626";
const tint = { air: "#f0f9ff", water: "#bae6fd", glass: "#cbd5e1", diamond: "#ddd6fe" };

function Surface({ s, act, tool, number }) {
  const { w } = tool;
  const mirror = s.topic === "reflect";
  const [cx, cy, long] = [380, mirror ? 300 : 190, mirror ? 265 : 190];
  const go = refract(media[s.from], media[s.to], s.angle);
  const a = s.angle * rad;
  const from = [cx - long * Math.sin(a), cy - long * Math.cos(a)];
  const back = [cx + long * Math.sin(a), cy - long * Math.cos(a)];
  const b = (go.angle ?? 0) * rad;
  const through = [cx + long * Math.sin(b), cy + long * Math.cos(b)];
  const middle = ([x, y], part = 0.55) => [cx + (x - cx) * part, cy + (y - cy) * part];
  const arc = (angle, side, down = false, r = 62) => `M${cx} ${cy + (down ? r : -r)}A${r} ${r} 0 0 ${(side > 0) === down ? 0 : 1} ${cx + side * r * Math.sin(angle * rad)} ${cy + (down ? 1 : -1) * r * Math.cos(angle * rad)}`;
  const mark = (angle, side, down) => <><path d={arc(angle, side, down)} fill="none" stroke="#334155" strokeWidth="2.5" />{angle > 0.5 && <T x={cx + side * 96 * Math.sin((angle / 2) * rad) + side * 6} y={cy + (down ? 1 : -1) * 92 * Math.cos((angle / 2) * rad) + 6} halo>{`${number(angle)}°`}</T>}</>;
  const point = (kind, p) => { if (kind === "down") return p.y < cy; if (kind === "move") act("angle", Math.round(clamp(Math.atan2(cx - p.x, cy - p.y) / rad, 0, 89))); return undefined; };
  const [mx, my] = middle(from);
  const [rx, ry] = middle(back);
  const [tx, ty] = middle(through);
  const glow = mirror ? 1 : go.mirrored;
  const same = media[s.from] === media[s.to];
  return (
    <>
      <Canvas width={760} height={mirror ? 360 : 380} label={w("drawing")} onPoint={tool.watching ? undefined : point}>
        <rect width="760" height={cy} fill={mirror ? "#f0f9ff" : tint[s.from]} />
        <rect y={cy} width="760" height={400 - cy} fill={mirror ? "#e2e8f0" : tint[s.to]} />
        {mirror ? <><rect x="60" y={cy} width="640" height="12" fill="#94a3b8" />{Array.from({ length: 32 }, (_, n) => <line key={n} x1={64 + n * 20} x2={76 + n * 20} y1={cy + 26} y2={cy + 12} stroke="#64748b" strokeWidth="2" />)}</> : <line x2="760" y1={cy} y2={cy} stroke="#475569" strokeWidth="2.5" />}
        <line x1={cx} x2={cx} y1="10" y2={mirror ? cy : 370} stroke="#64748b" strokeWidth="2" strokeDasharray="9 7" />
        <T x={cx + 10} y="24" anchor="start" size="s" color="#475569">{w("normal")}</T>
        <line x1={from[0]} y1={from[1]} x2={cx} y2={cy} stroke={ray} strokeWidth="6" strokeLinecap="round" /><Arrow x1={from[0]} y1={from[1]} x2={mx} y2={my} color={ray} width={6} head={22} />
        {glow > 0.001 && <g opacity={mirror || go.total ? 1 : 0.15 + 0.85 * Math.sqrt(glow)}><line x1={cx} y1={cy} x2={back[0]} y2={back[1]} stroke={ray} strokeWidth={mirror || go.total ? 6 : 4} strokeLinecap="round" /><Arrow x1={cx} y1={cy} x2={rx} y2={ry} color={ray} width={mirror || go.total ? 6 : 4} head={22} /></g>}
        {!mirror && !go.total && <><line x1={cx} y1={cy} x2={through[0]} y2={through[1]} stroke={ray} strokeWidth="6" strokeLinecap="round" /><Arrow x1={cx} y1={cy} x2={tx} y2={ty} color={ray} width={6} head={22} /></>}
        {mark(s.angle, -1, false)}
        {(mirror || go.total) && mark(s.angle, 1, false)}
        {!mirror && !go.total && mark(go.angle, 1, true)}
        {!mirror && <><T x="742" y="40" anchor="end" size="l">{w(s.from)}</T><T x="742" y="62" anchor="end" size="s" className="lab-sc-wide">{`n = ${number(media[s.from], 2)}`}</T><T x="742" y="340" anchor="end" size="l">{w(s.to)}</T><T x="742" y="362" anchor="end" size="s" className="lab-sc-wide">{`n = ${number(media[s.to], 2)}`}</T></>}
        {mirror && <T x="690" y={cy + 48} anchor="end">{w("flat")}</T>}
        <Handle x={from[0]} y={from[1]} label={w("source")} onKey={tool.watching ? undefined : (dx, dy) => act("angle", s.angle - (dx || -dy))}>
          <circle r="26" fill="transparent" />
          <g transform={`rotate(${90 - s.angle})`}><rect x="-22" y="-10" width="32" height="20" rx="4" fill="#1e293b" /><path d="M10 -10l10 -6v32l-10 -6z" fill="#475569" /></g>
        </Handle>
      </Canvas>
      {mirror ? <p className="lab-sc-say"><b>{`${s.angle}° = ${s.angle}°`}</b><span>{w("lawBack")}</span></p>
        : <p className="lab-sc-say" role="status">{go.total ? <><b>{w("total")}</b><span>{w("totalText")}</span></> : <span>{w(same || !s.angle ? "straight" : media[s.to] > media[s.from] ? "toNormal" : "fromNormal")}</span>}</p>}
      <Facts items={mirror ? [{ label: w("incidence"), value: `${s.angle}°` }, { label: w("back"), value: `${s.angle}°` }] : [
        { label: w("incidence"), value: `${s.angle}°` }, { label: w("out"), value: go.total ? "—" : `${number(go.angle)}°` }, { label: w("critical"), value: go.critical ? `${number(go.critical)}°` : "—" }, { label: w("mirrored"), value: new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 1 }).format(go.mirrored) },
      ]} />
    </>
  );
}

const colors = ["#dc2626", "#16a34a", "#2563eb"];
function Bench({ s, act, tool, number }) {
  const { w } = tool;
  const mirror = s.topic === "mirror";
  const plane = mirror && s.mirrorKind === "plane";
  const gathers = mirror ? s.mirrorKind === "concave" : s.lensKind === "convexLens";
  const f = plane ? Infinity : gathers ? s.f : -s.f;
  const scale = 9;
  const [mx, my] = [mirror ? 420 : 380, 180];
  const image = imageOf(f, s.distance);
  // Behind a lens the light goes on to the right, from a mirror it comes back to the left.
  const way = mirror ? -1 : 1;
  const X = (cm) => mx + way * cm * scale;
  const Y = (cm) => my - cm * scale;
  const tip = [mx - s.distance * scale, Y(s.height)];
  const rays = raysOf(f, s.distance, s.height).map((one, n) => ({ ...one, color: colors[n] })).filter((one) => Math.abs(one.y * scale) <= 165);
  const edge = mirror ? mx / scale : (760 - mx) / scale;
  const exists = Number.isFinite(image.at);
  const shown = exists && Math.abs(image.at) < 90;
  const tall = image.m * s.height;
  const point = (kind, p) => {
    if (kind === "down") return Math.abs(p.x - tip[0]) < 50 && p.y > tip[1] - 50 && p.y < my + 30;
    if (kind === "move") act("tip", { distance: Math.round((mx - p.x) / scale), height: Math.round((my - p.y) / scale) });
    return undefined;
  };
  const kinds = [image.real ? "real" : "virtual", tall > 0 ? "upright" : "inverted", Math.abs(Math.abs(image.m) - 1) < 0.005 ? "equal" : Math.abs(image.m) > 1 ? "bigger" : "smaller"];
  const bulge = gathers ? 20 : -14;
  return (
    <>
      <Canvas width={760} height={360} label={w("drawing")} onPoint={tool.watching ? undefined : point}>
        <line x2="760" y1={my} y2={my} stroke="#94a3b8" strokeWidth="2" />
        {plane ? <><line x1={mx} x2={mx} y1="20" y2="340" stroke="#475569" strokeWidth="6" />{Array.from({ length: 20 }, (_, n) => <line key={n} x1={mx + 3} x2={mx + 13} y1={32 + n * 16} y2={22 + n * 16} stroke="#64748b" strokeWidth="2" />)}</>
          : mirror ? <><path d={`M${mx - (gathers ? 22 : -22)} 20Q${mx + (gathers ? 22 : -22)} 180 ${mx - (gathers ? 22 : -22)} 340`} fill="none" stroke="#475569" strokeWidth="6" /><line x1={mx} x2={mx} y1="14" y2="346" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" /></>
            : <><path d={gathers ? `M${mx} 14Q${mx + bulge * 2} 180 ${mx} 346Q${mx - bulge * 2} 180 ${mx} 14Z` : `M${mx - 20} 14H${mx + 20}Q${mx - 12} 180 ${mx + 20} 346H${mx - 20}Q${mx + 12} 180 ${mx - 20} 14Z`} fill="#bae6fd" opacity=".75" stroke="#0284c7" strokeWidth="2.5" /><line x1={mx} x2={mx} y1="14" y2="346" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="5 5" /></>}
        {!plane && [1, 2].flatMap((n) => (mirror ? [gathers ? -n : n] : [-n, n])).map((n) => <g key={n}><circle cx={mx + n * s.f * scale} cy={my} r="5" fill="#334155" /><T x={mx + n * s.f * scale} y={my + 24}>{Math.abs(n) === 2 ? (mirror ? (tool.lang === "tr" ? "M" : "C") : "2F") : "F"}</T></g>)}
        {rays.map(({ y, slope, color }) => {
          const meet = [mx, Y(y)];
          return (
            <g key={color}>
              <line x1={tip[0]} y1={tip[1]} x2={meet[0]} y2={meet[1]} stroke={color} strokeWidth="3" />
              <line x1={meet[0]} y1={meet[1]} x2={X(edge)} y2={Y(y + slope * edge)} stroke={color} strokeWidth="3" />
              <Arrow x1={tip[0]} y1={tip[1]} x2={(tip[0] + meet[0]) / 2} y2={(tip[1] + meet[1]) / 2} color={color} width={3} head={14} />
              <Arrow x1={meet[0]} y1={meet[1]} x2={X(7)} y2={Y(y + slope * 7)} color={color} width={3} head={14} />
              {!image.real && shown && <line x1={meet[0]} y1={meet[1]} x2={X(image.at)} y2={Y(tall)} stroke={color} strokeWidth="2" strokeDasharray="7 6" opacity=".8" />}
            </g>
          );
        })}
        <Arrow x1={tip[0]} y1={my} x2={tip[0]} y2={tip[1]} color="#0f172a" width={7} head={20} />
        <T x={tip[0]} y={my + 26} halo>{w("object")}</T>
        {shown && <g opacity={image.real ? 1 : 0.75}><Arrow x1={X(image.at)} y1={my} x2={X(image.at)} y2={Y(tall)} color="#c026d3" width={7} head={20} dashed={!image.real} /><T x={X(image.at)} y={tall > 0 ? my + 26 : my - 12} color="#a21caf" halo>{w("image")}</T></g>}
        <Handle x={tip[0]} y={tip[1]} label={w("tip")} onKey={tool.watching ? undefined : (dx, dy) => act("tip", { distance: s.distance - dx, height: s.height - dy })}><circle r="24" fill="transparent" /><circle r="8" fill="#fff" stroke="#0f172a" strokeWidth="4" /></Handle>
      </Canvas>
      <p className="lab-sc-say" role="status">{exists ? <><b>{w("image")}:</b><span>{kinds.map((kind) => w(kind)).join(", ")}</span></> : <><b>{w("noImage")}</b><span>{w("noImageText")}</span></>}</p>
      <Facts items={[{ label: w("distance").replace(" (cm)", ""), value: `${s.distance} cm` }, { label: w("imageAt"), value: exists ? `${number(Math.abs(image.at))} cm` : "∞", color: "#c026d3" }, { label: w("size"), value: exists ? `${number(Math.abs(tall))} cm` : "—", color: "#c026d3" }, !plane && { label: w("f").replace(" (cm)", ""), value: `${number(f)} cm` }]} />
    </>
  );
}

export default function Light() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const bench = s.topic === "lens" || s.topic === "mirror";
  const Show = bench ? Bench : Surface;
  return <Lab tool={tool} drag={{ x: "angle" }} hint={w(bench ? "hintTip" : "hintRay")} note={w(bench ? "noteLens" : "noteRay")}><Show s={s} act={act} tool={tool} number={number} /></Lab>;
}
