/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiDiceFiveBold, PiDropBold, PiFireBold, PiGaugeBold, PiSnowflakeBold, PiStackBold, PiWavesBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { noise, smooth } from "./earth.logic";
import { ids, processes, rocks } from "./rockcycle.logic";
import { flag, settings, within } from "./science.logic";
import { Facts, Lab, Spot, T, useRedraw } from "./scienceParts";

const words = {
  magma: ["Magma", "Magma"], basalt: ["Bazalt", "Basalt"], granite: ["Granit", "Granite"], sediment: ["Tortul (Kum, Çakıl)", "Sediment (Sand, Gravel)"], sandstone: ["Kum Taşı", "Sandstone"], limestone: ["Kireç Taşı", "Limestone"], marble: ["Mermer", "Marble"], gneiss: ["Gnays", "Gneiss"], quartzite: ["Kuvarsit", "Quartzite"], greenschist: ["Yeşil Şist", "Greenschist"],
  kindmagma: ["Erimiş Kayaç", "Molten Rock"], kindigneous: ["Magmatik Kayaç", "Igneous Rock"], kindsediment: ["Ayrışmış Parçalar", "Loose Pieces"], kindsedimentary: ["Tortul Kayaç", "Sedimentary Rock"], kindmetamorphic: ["Başkalaşım Kayacı", "Metamorphic Rock"],
  coolFast: ["Yüzeyde Hızlı Soğut", "Cool Fast At The Surface"], coolSlow: ["Derinde Yavaş Soğut", "Cool Slowly Deep Down"], weather: ["Aşındır Ve Taşı", "Weather And Carry"], cement: ["Sıkıştır Ve Çimentola", "Press And Cement"], shells: ["Kavkıları Biriktir", "Pile Up Shells"], heat: ["Isı Ve Basınç Ver", "Add Heat And Pressure"], melt: ["Erit", "Melt"], random: ["Rastgele Yol", "Random Path"],
  magmaText: ["Yerin derinlerinde erimiş kayaç. Soğursa magmatik kayaç olur.", "Molten rock deep in the Earth. When it cools it becomes igneous rock."],
  basaltText: ["Lav yüzeyde hızla soğudu; kristaller büyüyemedi, kayaç koyu ve ince taneli.", "Lava cooled fast at the surface; crystals had no time to grow, so the rock is dark and fine-grained."],
  graniteText: ["Magma derinde çok yavaş soğudu; kristalleri gözle görülecek kadar büyüdü.", "Magma cooled very slowly deep down; its crystals grew large enough to see."],
  sedimentText: ["Su, rüzgâr ve buz kayacı parçaladı; akarsu parçaları denize taşıdı.", "Water, wind and ice broke the rock up; the river carried the pieces to the sea."],
  sandstoneText: ["Üst üste biriken kumlar sıkıştı, aralarını mineraller yapıştırdı.", "Layers of sand were pressed together and minerals glued the grains."],
  limestoneText: ["Deniz canlılarının kavkıları birikip sertleşti; içinde fosil bulunabilir.", "Shells of sea creatures piled up and hardened; it may hold fossils."],
  marbleText: ["Kireç taşı ısı ve basınçla başkalaştı; erimeden yeniden kristalleşti.", "Limestone changed under heat and pressure; it formed new crystals without melting."],
  gneissText: ["Granit ısı ve basınç altında başkalaştı; mineralleri bant bant dizildi.", "Granite changed under heat and pressure; its minerals lined up in bands."],
  quartziteText: ["Kum taşının taneleri ısı ve basınçla kaynaştı; kayaç çok sertleşti.", "Heat and pressure fused the grains of sandstone into a very hard rock."],
  greenschistText: ["Bazalt ısı ve basınçla başkalaştı; yeşil mineraller ince yapraklar oluşturdu.", "Basalt changed under heat and pressure; green minerals formed thin sheets."],
  kind: ["Kayaç Türü", "Kind Of Rock"], use: ["Nerede Görürüz?", "Where We See It"], path: ["Son Değişim", "Last Change"],
  magmaUse: ["Yanardağların Altında", "Under Volcanoes"], basaltUse: ["Diyarbakır Surları", "City Walls Of Diyarbakır"], graniteUse: ["Uludağ, Kaldırım Taşı", "Paving, Worktops"], sedimentUse: ["Kumsal Ve Akarsu Yatağı", "Beaches, River Beds"], sandstoneUse: ["Petra (Ürdün)", "Petra (Jordan)"], limestoneUse: ["Toroslar, Mısır Piramitleri", "Pyramids Of Egypt"], marbleUse: ["Marmara Adası, Afyon", "Statues, Marmara Island"], gneissUse: ["Menderes Masifi", "Old Mountain Cores"], quartziteUse: ["Çok Sert Tepeler", "Very Hard Ridges"], greenschistUse: ["Alp Kuşağı", "Alpine Mountains"],
  scene: ["Yanardağ, deniz ve yerin derinlikleri", "Volcano, sea and the depths of the Earth"], labels: ["Yerleri Göster", "Show Places"],
  hint: ["Bir işlem seçin ya da parlayan noktalardan birine dokunun.", "Choose a process or tap one of the glowing places."],
  note: ["Döngü milyonlarca yıl sürer ve belli bir sırası yoktur. Derinde oluşan kayaçlar, üstlerindeki katmanlar aşınıp yükseldikten sonra yüzeye çıkar. Her kayaç türünden yalnızca birkaç örnek vardır; kireç taşı ve mermerin erimesi, ender olduğu için gösterilmemiştir. Çizim ölçekli değildir.", "The cycle takes millions of years and has no fixed order. Rocks made deep down reach the surface after uplift, when the layers above them have worn away. Only a few examples of each kind are included; the melting of limestone and marble is rare and left out. The drawing is not to scale."],
};
const icons = { coolFast: PiSnowflakeBold, coolSlow: PiSnowflakeBold, weather: PiWavesBold, cement: PiStackBold, shells: PiDropBold, heat: PiGaugeBold, melt: PiFireBold };
const fields = settings({ labels: flag });
const LAST = 7;
const WALK = 2.4; // seconds from one place to the next
const go = (s, process) => { const to = rocks[s.path[s.path.length - 1]].ways[process]; return to ? { ...s, path: [...s.path, to].slice(-LAST), by: process, moved: serverNow() } : s; };
export const def = {
  id: "rockcycle",
  words,
  initial: () => ({ path: ["magma", "granite"], by: "coolSlow", moved: serverNow() + 600, labels: true }),
  check: (s) => (fields.check(s) && Array.isArray(s.path) && s.path.length > 0 && s.path.length <= LAST && s.path.every((id) => ids.includes(id)) && (s.by === null || processes.includes(s.by)) && within(s.moved, 0, 1e15) ? s : null),
  reduce(s, action, value) {
    if (action === "random") { const ways = Object.keys(rocks[s.path[s.path.length - 1]].ways); return go(s, ways[Math.floor(Math.random() * ways.length)]); }
    if (processes.includes(action)) return go(s, action);
    return fields.put(s, action, value);
  },
  controls: (s, w) => [
    ...Object.keys(rocks[s.path[s.path.length - 1]].ways).map((id) => ({ id, type: "button", label: w(id), icon: icons[id], main: true })),
    { id: "random", type: "button", label: w("random"), icon: PiDiceFiveBold },
    ...fields.controls(s, w, ["labels"]),
  ],
};

const places = { magma: [112, 318], basalt: [196, 148], granite: [262, 262], sediment: [622, 214], sandstone: [560, 262], limestone: [700, 262], greenschist: [330, 322], gneiss: [420, 318], quartzite: [520, 322], marble: [640, 322] };
const tones = { magma: "#f97316", igneous: "#64748b", sediment: "#d6a95c", sedimentary: "#c08a3e", metamorphic: "#8b5cf6" };

// What the rock looks like close up, in a circle of 60.
const spread = (count, draw) => Array.from({ length: count }, (_, n) => draw(n, (noise(n) - 0.5) * 124, (noise(n + 99) - 0.5) * 124, noise(n + 200)));
const bit = (k) => `M${-k} ${-k * 0.3}L${-k * 0.2} ${-k}L${k * 0.9} ${-k * 0.5}L${k} ${k * 0.5}L${k * 0.1} ${k}L${-k * 0.8} ${k * 0.7}Z`;
const grains = (count, k, colors, line = "none") => spread(count, (n, x, y, r) => <path key={n} d={bit(k * (0.6 + r * 0.8))} transform={`translate(${x} ${y}) rotate(${r * 360})`} fill={colors[n % colors.length]} stroke={line} />);
const textures = {
  magma: () => <><rect x="-60" y="-60" width="120" height="120" fill="#c2260c" />{spread(16, (n, x, y, r) => <ellipse key={n} cx={x} cy={y} rx={12 + r * 18} ry={6 + r * 7} transform={`rotate(${r * 50 - 25} ${x} ${y})`} fill={n % 3 ? "#f97316" : "#fde047"} opacity=".8" />)}</>,
  basalt: () => <><rect x="-60" y="-60" width="120" height="120" fill="#3d434d" />{grains(60, 4, ["#4b525e", "#323841", "#565e6b"])}{spread(18, (n, x, y, r) => <ellipse key={n} cx={x} cy={y} rx={2 + r * 4} ry={2 + r * 3} fill="#1f242b" />)}</>,
  granite: () => <><rect x="-60" y="-60" width="120" height="120" fill="#e7d3ca" />{grains(95, 11, ["#f3ece6", "#e2a996", "#c9c4bf", "#2f3136", "#efc9ba"], "#fff6")}</>,
  sediment: () => <><rect x="-60" y="-60" width="120" height="120" fill="#b98d4d" />{spread(75, (n, x, y, r) => <ellipse key={n} cx={x} cy={y} rx={5 + r * 9} ry={4 + r * 7} fill={["#e8cf96", "#cfa663", "#a8a29e", "#f0deb4", "#8d7355"][n % 5]} stroke="#7a5a2c" strokeWidth=".8" />)}</>,
  sandstone: () => <><rect x="-60" y="-60" width="120" height="120" fill="#cf9a5b" />{[-44, -20, 6, 30, 50].map((y, n) => <path key={y} d={`M-62 ${y}q30 -7 62 0t62 0v13h-124z`} fill={n % 2 ? "#dcae74" : "#bd8342"} />)}{spread(150, (n, x, y, r) => <circle key={n} cx={x} cy={y} r={1.2 + r * 1.6} fill={n % 2 ? "#f2d7a8" : "#96622b"} opacity=".7" />)}</>,
  limestone: () => <><rect x="-60" y="-60" width="120" height="120" fill="#e9e1cc" />{spread(40, (n, x, y, r) => <circle key={n} cx={x} cy={y} r={1 + r * 2} fill="#cabf9f" />)}{[[-24, -18, 1], [22, 14, 1.2], [-14, 32, 0.8], [30, -30, 0.7]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k}) rotate(${x * 3})`} fill="#d8cba6" stroke="#9c8b60" strokeWidth="1.6"><path d="M0 14C-20 8 -18 -14 0 -16C18 -14 20 8 0 14Z" /><path d="M0 14L-10 -11M0 14L0 -16M0 14L10 -11M0 14L-16 -2M0 14L16 -2" fill="none" /></g>)}</>,
  marble: () => <><rect x="-60" y="-60" width="120" height="120" fill="#f5f5f4" />{grains(40, 14, ["#fafaf9", "#eeeceb", "#f5f3f2"], "#e1dedd")}{[-40, -6, 26].map((y, n) => <path key={y} d={`M-62 ${y}q22 ${14 + n * 5} 44 4t36 12t46 -8`} fill="none" stroke="#9aa1ab" strokeWidth={2.5 - n * 0.5} opacity=".7" />)}</>,
  gneiss: () => <><rect x="-60" y="-60" width="120" height="120" fill="#dccfc8" />{Array.from({ length: 11 }, (_, n) => <path key={n} d={`M-62 ${-62 + n * 12}q18 -12 36 0t36 0t36 0t36 0`} fill="none" stroke={["#3b3f46", "#e9b9a6", "#8c8a8c"][n % 3]} strokeWidth={n % 3 === 0 ? 5 : 4} />)}</>,
  quartzite: () => <><rect x="-60" y="-60" width="120" height="120" fill="#e5dcd8" />{grains(70, 13, ["#efe7e3", "#dccdc8", "#f6f0ec", "#d8c3bd"], "#b9a49d")}</>,
  greenschist: () => <><rect x="-60" y="-60" width="120" height="120" fill="#5f8563" />{Array.from({ length: 22 }, (_, n) => <path key={n} d={`M-64 ${-70 + n * 7}q32 ${8 - (n % 3) * 5} 64 8t64 6`} fill="none" stroke={n % 2 ? "#3f6247" : "#8fb58c"} strokeWidth="2.5" opacity=".85" />)}</>,
};
// The way between two places: over the land or down below.
const bow = (a, b) => { const [[x1, y1], [x2, y2]] = [places[a], places[b]]; const up = b === "sediment"; return [(x1 + x2) / 2, up ? Math.min(y1, y2) - 70 : Math.max(y1, y2) + (a === "magma" && b === "basalt" ? -60 : 14)]; };
const along = (a, b, t) => { const [[x1, y1], [cx, cy], [x2, y2]] = [places[a], bow(a, b), places[b]]; const u = 1 - t; return [u * u * x1 + 2 * u * t * cx + t * t * x2, u * u * y1 + 2 * u * t * cy + t * t * y2]; };

export default function Rockcycle() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const at = s.path[s.path.length - 1];
  const from = s.path.length > 1 && s.by ? s.path[s.path.length - 2] : null;
  const since = (serverNow() - s.moved) / 1000;
  const t = from ? smooth(0, 1, since / WALK) : 1;
  useRedraw(t < 1 || !tool.watching);
  const pulse = 1 + 0.12 * Math.sin((serverNow() / 1000) * 3.2);
  const seen = t > 0.55 ? at : from;
  const [x, y] = from ? along(from, at, t) : places[at];
  const { kind, ways } = rocks[at];
  const Texture = textures[seen];
  return (
    <Lab tool={tool} more={["labels"]} note={`${w("hint")} ${w("note")}`}>
      <p className="lab-sc-say" role="status"><b>{w(at)}</b><span>{w(`${at}Text`)}</span></p>
      <Canvas width={780} height={364} label={`${w("scene")}: ${w(at)}`}>
        <linearGradient id="ea-rc-sky" x2="0" y2="1"><stop offset="0" stopColor="#9fd4f2" /><stop offset="1" stopColor="#f0f9fe" /></linearGradient>
        <linearGradient id="ea-rc-deep" x2="0" y2="1"><stop offset="0" stopColor="#b08a66" /><stop offset=".6" stopColor="#8a5f4a" /><stop offset="1" stopColor="#6b2f2a" /></linearGradient>
        <radialGradient id="ea-rc-magma"><stop offset="0" stopColor="#fff3b0" /><stop offset=".5" stopColor="#fb923c" /><stop offset="1" stopColor="#c2260c" /></radialGradient>
        <rect width="780" height="220" fill="url(#ea-rc-sky)" />
        <path d="M0 200L60 168L96 96L108 104L120 94L172 150Q240 176 300 168L352 128L392 160L430 150Q470 176 500 190T560 232H780V364H0Z" fill="url(#ea-rc-deep)" />
        <path d="M500 186Q540 220 590 228H780V186Z" fill="#4aa3de" /><path d="M500 186H780" stroke="#c8e8fa" strokeWidth="3" />
        <path d="M536 214Q570 232 620 232H780V250H600Q556 244 536 214Z" fill="#e8cf96" /><path d="M560 238Q600 250 640 250H780V272H640Q590 268 560 238Z" fill="#cf9a5b" /><path d="M586 262Q620 272 660 272H780V294H680Q620 290 586 262Z" fill="#dfd6bd" />
        <path d="M0 200L60 168L96 96L108 104L120 94L172 150Q240 176 300 168L352 128L392 160L430 150Q470 176 500 190" fill="none" stroke="#6ca65c" strokeWidth="7" strokeLinejoin="round" />
        <path d="M352 128L376 148L360 145L346 152L336 142Z" fill="#fff" /><path d="M366 158Q390 168 420 160T500 188" fill="none" stroke="#4aa3de" strokeWidth="6" strokeLinecap="round" />
        <path d="M60 168L96 96L108 104L120 94L172 150Q130 176 100 178Z" fill="#6b4e42" />
        <ellipse cx="262" cy="264" rx="58" ry="26" fill="#d9b9ad" stroke="#a98678" strokeWidth="1.5" />
        <path d="M290 300Q430 288 700 302V344Q480 336 290 346Z" fill="#7d6391" opacity=".55" />
        <path d="M102 300Q106 200 101 104H115Q112 200 124 300Z" fill="#fb7a26" /><ellipse cx="112" cy="322" rx="100" ry="30" fill="url(#ea-rc-magma)" />
        {[0, 1, 2].map((n) => { const u = (serverNow() / 5000 + n / 3) % 1; return <circle key={n} cx={108 + u * 30 + n * 3} cy={90 - u * 52} r={7 + u * 13} fill="#94a3b8" opacity={0.55 * (1 - u)} />; })}
        {s.path.slice(0, -1).map((id, n) => { const to = s.path[n + 1]; const [cx, cy] = bow(id, to); return <path key={n} d={`M${places[id]}Q${cx} ${cy} ${places[to]}`} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="3 7" strokeLinecap="round" opacity={0.25 + (0.5 * n) / s.path.length} />; })}
        {t >= 1 && Object.entries(ways).map(([id, to]) => { const [cx, cy] = bow(at, to); return <path key={id} d={`M${places[at]}Q${cx} ${cy} ${places[to]}`} fill="none" stroke="#0f172a" strokeWidth="3.5" strokeDasharray="10 8" strokeDashoffset={-serverNow() / 45} opacity=".75" />; })}
        {ids.map((id) => {
          const [px, py] = places[id];
          const way = t >= 1 && Object.keys(ways).find((one) => ways[one] === id);
          return (
            <Spot key={id} label={way ? `${w(way)}: ${w(id)}` : w(id)} onPress={way && !tool.watching ? () => act(way) : null}>
              <circle cx={px} cy={py} r={way ? 15 * pulse : 8} fill={tones[rocks[id].kind]} stroke="#fff" strokeWidth="3" opacity={id === at || way ? 1 : 0.75} />
              {way && <circle cx={px} cy={py} r="28" fill="transparent" />}
              {(s.labels || way) && <T x={px} y={py + (id === "basalt" ? -20 : 30)} size="s" halo className={way ? "" : "lab-sc-wide"}>{w(id).replace(/ \(.*/, "")}</T>}
            </Spot>
          );
        })}
        <g transform={`translate(${x} ${y})`}><circle r="17" fill="#fff" stroke="#0f172a" strokeWidth="2.5" /><clipPath id="ea-rc-small"><circle r="14" /></clipPath><g clipPath="url(#ea-rc-small)"><g transform="scale(.3)"><Texture /></g></g></g>
        <g transform="translate(690 82)"><circle r="68" fill="#fff" stroke={tones[rocks[seen].kind]} strokeWidth="6" /><clipPath id="ea-rc-big"><circle r="60" /></clipPath><g clipPath="url(#ea-rc-big)"><Texture /></g></g>
        <T x="690" y="172" size="s" halo className="lab-sc-wide">{w(seen)}</T>
      </Canvas>
      <Facts items={[{ label: w("kind"), value: w(`kind${kind}`), color: tones[kind] }, { label: w("use"), value: w(`${at}Use`) }, { label: w("path"), value: s.path.slice(-2).map((id) => w(id).replace(/ \(.*/, "")).join(" → ") }]} />
    </Lab>
  );
}
