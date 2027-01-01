/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiArrowLeftBold, PiArrowRightBold, PiShuffleBold, PiXBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import { Canvas, stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { fraction } from "./biology.logic";
import { Scene, Word } from "./biologyParts";
import { lives } from "./lifecycle.data";
import { LifePicture, Scenery } from "./lifecyclePictures";
import { elapsed, goodClock, shuffled, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, Spot, useRedraw } from "./scienceParts";

const words = {
  ...runWords, ...Object.fromEntries(Object.entries(lives).flatMap(([life, { stages }]) => stages.flatMap(([id, name, text, time, food]) => [[`${life}-${id}`, name], [`${life}-${id}-text`, text], [`${life}-${id}-time`, time], [`${life}-${id}-food`, food]]))),
  life: ["Canlı", "Living Thing"], butterfly: ["Kelebek", "Butterfly"], frog: ["Kurbağa", "Frog"], chicken: ["Tavuk", "Chicken"], bean: ["Fasulye", "Bean"],
  stage: ["Evre", "Stage"], back: ["Önceki Evre", "Previous Stage"], next: ["Sonraki Evre", "Next Stage"], sort: ["Evreleri Sırala", "Put In Order"], again: ["Yeniden Karıştır", "Shuffle Again"], stop: ["Oyunu Bitir", "End The Game"],
  time: ["Ne Kadar Sürer", "How Long"], food: ["Besini", "Its Food"], change: ["Gelişim", "Development"], complete: ["Tam Başkalaşım", "Complete Metamorphosis"], amphibian: ["Başkalaşım Geçirir", "Goes Through Metamorphosis"], none: ["Başkalaşım Geçirmez", "No Metamorphosis"],
  sortTitle: ["Sıradaki evre hangisi?", "Which stage comes next?"], sortText: ["Resimlere büyüme sırasıyla dokunun.", "Tap the pictures in the order of growth."], wrongTitle: ["{name} daha sonra gelir", "{name} comes later"], wrongText: ["Önce hangisi olmalı? Tekrar deneyin.", "Which one has to come first? Try again."], doneTitle: ["Hepsi doğru sırada!", "All in the right order!"], doneText: ["Döngü burada bitmez, yeni yavrularla baştan başlar.", "The cycle does not end here: it starts over with the young."], misses: ["Yanlış: {n}", "Mistakes: {n}"],
  scene: ["{life}: {stage}", "{life}: {stage}"], picture: ["{n}. resim", "Picture {n}"], cycle: ["Yaşam döngüsü", "Life cycle"],
  hint: ["Döngüdeki bir resme dokunun: o evreye gidilir.", "Tap a picture in the cycle to go to that stage."],
  note: ["Süreler yaklaşıktır; türe, sıcaklığa ve besine göre değişir. Kelebek için kral kelebeği, kurbağa için Avrupa’da yaygın çayır kurbağası örnek alınmıştır. Çizimler ölçekli değildir: yumurta gerçekte bir toplu iğne başı kadardır. Yediğimiz market yumurtaları genellikle döllenmemiştir ve onlardan civciv çıkmaz.", "Times are approximate and depend on the species, warmth and food. The butterfly is a monarch and the frog a common European frog. The drawings are not to scale: a butterfly’s egg is really as small as a pinhead. Eggs from the shop are usually not fertilised, so no chick comes out of them."],
};
const RATE = 0.15; // stages in one second
const listOf = (s) => lives[s.life].stages.map(([id]) => id);
const atOf = (s, now) => { const n = listOf(s).length; return fraction(elapsed(s.clock, now, RATE) / n) * n; };
const deal = (s) => { const n = listOf(s).length; const all = Array.from({ length: n }, (_, at) => at); let order = shuffled(all); while (order.every((one, at) => one === at)) order = shuffled(all); return { order, placed: 0, wrong: null, misses: 0 }; };
export const def = {
  id: "lifecycle",
  words,
  initial: () => ({ life: "butterfly", clock: started(stopped(1.3), serverNow()), game: null }),
  check(s) {
    if (!Object.hasOwn(lives, s.life) || !goodClock(s.clock) || s.clock.at < 0) return null;
    const n = listOf(s).length;
    const g = s.game;
    return g === null || (Array.isArray(g.order) && g.order.length === n && [...g.order].sort().every((one, at) => one === at) && Number.isInteger(g.placed) && within(g.placed, 0, n) && (g.wrong === null || (Number.isInteger(g.wrong) && within(g.wrong, 0, n - 1))) && Number.isInteger(g.misses) && within(g.misses, 0, 1e6)) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const at = atOf(s, now);
    const n = listOf(s).length;
    const go = (to) => ({ ...s, clock: stopped(((to % n) + n) % n + 0.62) });
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(s.clock, now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(at) };
      case "next": return go(Math.floor(at) + 1);
      case "back": return go(Math.floor(at) - 1);
      case "stage": { const to = listOf(s).indexOf(value); return to < 0 ? s : go(to); }
      case "life": return Object.hasOwn(lives, value) && value !== s.life ? ((next) => ({ ...next, game: s.game ? deal(next) : null }))({ ...s, life: value, clock: started(stopped(), now) }) : s;
      case "scrub": return within(value, 0, n) ? { ...s, clock: stopped(value) } : s;
      case "sort": case "again": return { ...s, game: deal(s), clock: stopped(at) };
      case "stop": return s.game ? { ...s, game: null } : s;
      case "place": {
        if (!s.game || !Number.isInteger(value) || value < s.game.placed || value >= n) return s;
        return value === s.game.placed ? { ...s, game: { ...s.game, placed: value + 1, wrong: null } } : { ...s, game: { ...s.game, wrong: value, misses: s.game.misses + 1 } };
      }
      default: return s;
    }
  },
  controls: (s, w) => [
    ...(s.game ? [{ id: "again", type: "button", label: w("again"), icon: PiShuffleBold, main: true }, { id: "stop", type: "button", label: w("stop"), icon: PiXBold }] : [
      runButton(w, s.clock.since !== null), { id: "back", type: "button", label: w("back"), icon: PiArrowLeftBold }, { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold }, { id: "sort", type: "button", label: w("sort"), icon: PiShuffleBold },
    ]),
    { id: "life", type: "choice", label: w("life"), value: s.life, options: Object.keys(lives).map((id) => ({ id, label: w(id) })) },
    !s.game && { id: "stage", type: "choice", label: w("stage"), value: listOf(s)[Math.floor(atOf(s, serverNow()))], options: listOf(s).map((id) => ({ id, label: w(`${s.life}-${id}`) })) },
  ],
};

const Thumb = ({ life, stage, r }) => <g transform={`scale(${r / 132})`}><LifePicture life={life} stage={stage} p={stage === "legs" || stage === "pupa" ? 0.5 : stage === "sprout" ? 1 : 0.72} /></g>;
const [W, H] = [432, 348];

export default function Lifecycle() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const time = serverNow();
  useRedraw(!s.game);
  const list = listOf(s);
  const at = atOf(s, time);
  const n = Math.floor(at);
  const here = list[n];
  const t = stillness() ? 0 : (time / 1000) % 10000;
  const key = `${s.life}-${here}`;
  const g = s.game;
  const done = g && g.placed >= list.length;
  const R = list.length > 4 ? 41 : 44;
  const spot = (k, r = 89) => { const a = -Math.PI / 2 + (k / list.length) * Math.PI * 2; return [138 + Math.cos(a) * r, 174 + Math.sin(a) * (r + 30)]; };
  const say = !g ? [w(key), w(`${key}-text`)] : done ? [w("doneTitle"), w("doneText")] : g.wrong !== null ? [w("wrongTitle", { name: w(`${s.life}-${list[g.wrong]}`) }), w("wrongText")] : [w("sortTitle"), w("sortText")];
  const press = tool.watching ? null : act;
  return (
    <Lab tool={tool} drag={s.game ? null : { x: { label: w("stage"), value: atOf(s, serverNow()), set: (to) => act("scrub", to), min: 0, max: listOf(s).length, wrap: true } }} without={["stage"]} hint={g ? null : w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" data-tone={done ? "good" : g?.wrong != null ? "bad" : undefined} style={{ minHeight: "3.2rem" }}><b>{say[0]}</b><span>{say[1]}</span></p>
      <div className="lab-sc-split" style={{ "--side": "16.4rem" }}>
        {g ? (
          <Canvas width={W} height={H} label={w("sortTitle")} style={{ background: "#f6f9fe" }}>
            <clipPath id="bi-card"><rect x="-63" y="-73" width="126" height="146" rx="15" /></clipPath>
            {g.order.map((one, k) => {
              const columns = list.length > 4 ? 3 : 2;
              const inRow = k < columns ? columns : list.length - columns;
              const x = (W / inRow) * ((k % columns) + 0.5);
              const y = k < columns ? 90 : 258;
              const placed = one < g.placed;
              return (
                <Spot key={one} label={placed ? w(`${s.life}-${list[one]}`) : w("picture", { n: k + 1 })} onPress={placed || !press ? null : () => press("place", one)} transform={`translate(${x} ${y})`} opacity={placed ? 0.35 : 1}>
                  <rect x="-66" y="-76" width="132" height="152" rx="18" fill="#fff" stroke={g.wrong === one ? "#dc2626" : placed ? "#16a34a" : "#b8c6dc"} strokeWidth={g.wrong === one || placed ? 5 : 2.5} />
                  <g clipPath="url(#bi-card)"><Thumb life={s.life} stage={list[one]} r={56} /></g>
                </Spot>
              );
            })}
          </Canvas>
        ) : (
          <Scene width={W} height={H} label={w("scene", { life: w(s.life), stage: w(key) })}>
            <clipPath id="bi-life"><rect width={W} height={H} rx="16" /></clipPath>
            <g clipPath="url(#bi-life)"><Scenery life={s.life} stage={here} t={t} width={W} height={H} />
              <g transform={`translate(${W / 2} ${s.life === "bean" ? 200 : s.life === "frog" && (here === "adult" || here === "froglet") ? 192 : 184}) scale(${s.life === "bean" ? 1.44 : 1.28})`}><LifePicture life={s.life} stage={here} p={fraction(at)} t={t} /></g></g>
            <rect x="16" y={H - 20} width={W - 32} height="7" rx="3.5" fill="#fff" opacity=".75" /><rect x="16" y={H - 20} width={(W - 32) * fraction(at)} height="7" rx="3.5" fill="rgb(var(--brand-600))" />
          </Scene>
        )}
        <Canvas width={276} height={H + 10} label={w("cycle")}>
          <clipPath id="bi-ring"><circle r={R - 2} /></clipPath>
          {list.map((id, k) => {
            const [a, b] = [spot(k), spot(k + 1)];
            const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
            const [x1, y1, x2, y2] = [a[0] + ux * (R + 2), a[1] + uy * (R + 2), b[0] - ux * (R + 4), b[1] - uy * (R + 4)];
            // Bowed outwards, so that it reads as a circle.
            const [mx, my] = [(x1 + x2) / 2 + uy * 9, (y1 + y2) / 2 - ux * 9];
            const turn = (Math.atan2(y2 - my, x2 - mx) * 180) / Math.PI;
            const on = g ? k + 1 < g.placed || done : k === n;
            const color = on ? "rgb(var(--brand-600))" : "#a9b7cc";
            return <g key={id}><path d={`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`} stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" /><path d="M5 0L-9 -8V8Z" transform={`translate(${x2} ${y2}) rotate(${turn})`} fill={color} /></g>;
          })}
          {list.map((id, k) => {
            const [x, y] = spot(k);
            const seen = !g || k < g.placed;
            const on = !g && k === n;
            return (
              <Spot key={id} label={seen ? w(`${s.life}-${id}`) : "?"} pressed={on} onPress={g || !press ? null : () => press("stage", id)} transform={`translate(${x} ${y})`}>
                <circle r={R} fill={on ? "#fff" : seen ? "#f4f8ff" : "#eef2f7"} stroke={on ? "rgb(var(--brand-600))" : g && seen ? "#16a34a" : "#c3cfe0"} strokeWidth={on ? 5 : 3} />
                {seen ? <g clipPath="url(#bi-ring)"><Thumb life={s.life} stage={id} r={R} /></g> : <Word y="12" size={34} color="#94a3b8" style={{ fontWeight: 800 }}>?</Word>}
                <g transform={`translate(${-R * 0.72} ${-R * 0.72})`}><circle r="12" fill={on ? "rgb(var(--brand-600))" : "#475569"} stroke="#fff" strokeWidth="2" /><Word y="5" size={14} color="#fff" style={{ fontWeight: 800 }}>{k + 1}</Word></g>
              </Spot>
            );
          })}
          {g && <Word x="138" y="180" size={15}>{w("misses", { n: g.misses })}</Word>}
        </Canvas>
      </div>
      {!g && <Facts items={[{ label: w("time"), value: w(`${key}-time`) }, { label: w("food"), value: w(`${key}-food`) }, { label: w("change"), value: w(lives[s.life].change) }]} />}
    </Lab>
  );
}
