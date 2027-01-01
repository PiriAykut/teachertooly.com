/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useMemo } from "react";
import { PiPauseFill, PiPlayFill, PiSpeakerHighBold, PiSpeakerSlashBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import { IconButton, stillness } from "../kit/ui";
import useTool from "../kit/useTool";
import { bodyFile } from "./bodyFiles";
import { faces, places, systems } from "./anatomy.data";
import { goodHeld, homeOf, kinds, levelOf, mainOf, namedOf, processes, processesOf } from "./anatomy.logic";
import useBodySound, { soundsOf } from "./anatomySound";
import { clamp, flag, quizGood, quizNext, quizPick, quizStart, settings } from "./science.logic";
import { Lab, QuizBar, quizControls, quizWords, Slide, useRedraw } from "./scienceParts";

const Flat = lazy(() => import("./anatomyFlat"));

const parts = Object.assign({}, ...Object.values(systems));
const words = {
  ...quizWords, ...Object.fromEntries(Object.entries(parts).flatMap(([id, [tr, en, trText, enText]]) => [[id, [tr, en]], [`${id}Text`, [trText, enText]]])),
  system: ["Sistem", "System"], skeleton: ["İskelet", "Skeleton"], muscles: ["Kaslar", "Muscles"], circulation: ["Dolaşım", "Circulation"], breathing: ["Solunum", "Breathing"], digestion: ["Sindirim", "Digestion"], nerves: ["Sinirler", "Nerves"], kidneys: ["Boşaltım", "Urinary"],
  part: ["Organ Ya Da Yapı", "Organ Or Part"], labels: ["Adları Göster", "Show Names"], scene: ["İnsan vücudu: {name}", "Human body: {name}"], spot: ["{n}. yapı", "Part {n}"], rightSide: ["Kişinin Sağı", "Person’s Right"], leftSide: ["Kişinin Solu", "Person’s Left"],
  hint: ["Modeli sürükleyerek çevirin, bir yapıya dokunun. Görüntüdeki sürgüler organları hareket ettirir; birden fazla sistem birlikte açılabilir. Yakınlaşınca sürükleyerek gezdirirsiniz; sağ tuş ya da iki parmak çevirir. Kişinin solu, önden bakınca bizim sağımızdır.", "Drag to turn the model and tap a part. The sliders on the picture move the organs. Several systems can be shown together. Close up, a drag moves it; the right button or two fingers turn it. Seen from the front, the person's left is on our right."],
  look: ["Bakış", "Look From"], fromFront: ["Önden", "Front"], fromSide: ["Yandan", "Side"], fromBack: ["Arkadan", "Back"],
  skin: ["Deriyi Göster", "Show Skin"], bones: ["Kemikleri Göster", "Show Bones"], alone: ["Yalnızca Seçileni Göster", "Show Only The Chosen"], move: ["Canlandır", "Animate"],
  body: ["İnsan Vücudu", "Human Body"], bodyText: ["İncelemek için bir ya da birkaç sistem seçin.", "Choose one or more systems to explore."],
  p_lungs: ["Nefes Alma", "Breathing In"], p_heart: ["Kalp Kasılması", "Heartbeat"], p_stomach: ["Mide Doluluğu", "Stomach Filling"], p_bowel: ["Bağırsak Hareketi", "Bowel Movement"], p_bladder: ["İdrar Kesesi Doluluğu", "Bladder Filling"], p_signal: ["Sinir İletisi", "Nerve Signal"], p_flex: ["Kas Kasılması", "Muscle Contraction"],
  play: ["Kendi Kendine Oynat", "Play By Itself"], hold: ["Durdur", "Hold"], sound: ["Organ Sesleri", "Organ Sounds"], soundOn: ["Sesi Aç", "Turn Sound On"], soundOff: ["Sesi Kapat", "Turn Sound Off"],
  only3d: ["Bu yapı yalnızca 3B modelde görünür; bu cihaz 3B göstermiyor.", "This part is only in the 3D model, which this device cannot show."],
  note: ["Kemik, kas, organ ve damarlar gerçek bir insan taramasından alınmıştır (BodyParts3D © DBCLS, CC BY 4.0). Omurilik, kol, gövde ve bacak sinirleri ile böbrek damarları ders için sonradan eklenmiş sadeleştirilmiş çizimlerdir; burun da yalnızca dıştan gösterilir. Kırmızı atardamar, mavi toplardamar demektir; gerçekte kan mavi değildir.", "Bones, muscles, organs and vessels come from a scan of a real body (BodyParts3D © DBCLS, CC BY 4.0). The spinal cord, the nerves of arms, trunk and legs and the kidney vessels are simplified drawings added for teaching, and the nose is shown only from outside. Red means artery and blue means vein; blood is never really blue."],
};
const fields = settings({ labels: flag, skin: flag, bones: flag, alone: flag, sound: flag });
const extras = { skin: true, bones: true, alone: false, sound: false, held: {}, view: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 20));
const inside = (s) => s.systems.flatMap((id) => Object.keys(systems[id]));
const moving = (s) => processesOf(s.systems).some((id) => !Object.hasOwn(s.held, id));
const freeze = (s, ids) => ({ ...s.held, ...Object.fromEntries(ids.filter((id) => !Object.hasOwn(s.held, id)).map((id) => [id, Math.round(levelOf(s.held, id, serverNow()) * 100)])) });
const loose = (held, ids) => Object.fromEntries(Object.entries(held).filter(([id]) => !ids.includes(id)));
export const def = {
  id: "anatomy",
  words,
  initial: () => ({ systems: ["digestion"], part: "stomach", labels: true, quiz: null, ...extras }),
  quiet: ["view", "look"],
  check(saved) {
    // Kept before several systems could be shown: { system, move }.
    const { system, move, ...rest } = saved;
    const s = { ...extras, ...(system ? { systems: [system] } : {}), ...rest };
    if (!Array.isArray(s.systems) || new Set(s.systems).size !== s.systems.length || !s.systems.every((id) => kinds.includes(id)) || !goodHeld(s.held)) return null;
    if (move === false) s.held = Object.fromEntries(processesOf(s.systems).map((id) => [id, 0]));
    return fields.check(s) && goodView(s.view) && (s.systems.length ? inside(s).includes(s.part) : s.part === null) && quizGood(s.quiz, inside(s)) ? s : null;
  },
  reduce(s, action, value) {
    if (action.startsWith("p_")) {
      const id = action.slice(2);
      return processesOf(s.systems).includes(id) && Number.isFinite(value) ? { ...s, held: { ...s.held, [id]: clamp(Math.round(value), 0, 100) } } : s;
    }
    switch (action) {
      // Pressed once it joins, pressed again it leaves.
      case "system": {
        if (!kinds.includes(value)) return s;
        const adds = !s.systems.includes(value);
        const next = { ...s, quiz: null, systems: adds ? [...s.systems, value] : s.systems.filter((id) => id !== value) };
        const last = next.systems[next.systems.length - 1];
        next.part = adds || !inside(next).includes(s.part) ? (last ? mainOf(last) : null) : s.part;
        if (homeOf(next.systems) !== homeOf(s.systems)) next.view = s.view && [s.view[0], s.view[1], 1, ...homeOf(next.systems).at];
        return next;
      }
      case "part": return inside(s).includes(value) ? { ...s, part: value } : s;
      case "view": return goodView(value) ? { ...s, view: value } : s;
      case "look": { if (!Object.hasOwn(VIEWS, value)) return s; const [, , ...rest] = s.view ?? [0, 0, 1, ...homeOf(s.systems).at]; return { ...s, view: [VIEWS[value], 0, ...rest] }; }
      case "move": { const ids = processesOf(s.systems); return typeof value !== "boolean" || !ids.length ? s : { ...s, held: value ? loose(s.held, ids) : freeze(s, ids) }; }
      case "play": return processesOf(s.systems).includes(value) ? { ...s, held: Object.hasOwn(s.held, value) ? loose(s.held, [value]) : freeze(s, [value]) } : s;
      case "quiz": return s.systems.length ? { ...s, quiz: quizStart(inside(s)) } : s;
      case "endQuiz": return s.quiz ? { ...s, quiz: null } : s;
      case "next": return s.quiz ? { ...s, quiz: quizNext(s.quiz) } : s;
      case "pick": { const quiz = s.quiz && inside(s).includes(value) && quizPick(s.quiz, value); return quiz && quiz !== s.quiz ? { ...s, quiz, part: quiz.done ? value : s.part } : s; }
      default: return fields.put(s, action, value);
    }
  },
  controls: (s, w) => {
    const some = s.systems.length > 0;
    return [
      { id: "system", type: "choice", label: w("system"), value: null, values: s.systems, options: kinds.map((id) => ({ id, label: w(id) })) },
      ...processesOf(s.systems).map((id) => ({ id: `p_${id}`, type: "step", slide: true, label: w(`p_${id}`), value: s.held[id] ?? 50, min: 0, max: 100, step: 5 })),
      ...(s.quiz || !some ? [] : [{ id: "part", type: "choice", label: w("part"), value: s.part, options: inside(s).map((id) => ({ id, label: w(id) })) }, ...fields.controls(s, w, ["labels"])]),
      { id: "look", type: "choice", label: w("look"), value: turned(s.view), options: Object.keys(VIEWS).map((id) => ({ id, label: w(id) })) },
      ...(some ? quizControls(s.quiz, w) : []),
      ...(some ? fields.controls(s, w, [!s.quiz && "alone", "skin", !s.systems.includes("skeleton") && "bones"]) : []),
      ...(processesOf(s.systems).length ? [{ id: "move", type: "toggle", label: w("move"), value: moving(s) }] : []),
      ...(soundsOf(s.systems).length ? fields.controls(s, w, ["sound"]) : []),
    ];
  },
};

const VIEWS = { fromFront: 0, fromSide: Math.PI / 2, fromBack: Math.PI };
const turned = (view) => { const off = (a) => Math.abs(Math.atan2(Math.sin((view?.[0] ?? 0) - a), Math.cos((view?.[0] ?? 0) - a))); return Object.keys(VIEWS).find((id) => off(VIEWS[id]) < 0.4) ?? ""; };
const short = (text) => text.replace(/ \(.*/, "");
const make = async (stage, THREE) => (await import("./anatomy3d")).default(stage, THREE);
make.warm = ({ systems: list }) => Promise.all([...(list.length ? list : ["skin"]).map(bodyFile), import("./anatomy3d")]);

// The organs that move, each with a slider in the lower corners of the picture.
function Movers({ s, act, w, watching }) {
  const ids = processesOf(s.systems);
  useRedraw(moving(s));
  useBodySound(s);
  const still = stillness();
  const one = (id) => {
    const held = Object.hasOwn(s.held, id);
    return (
      <div key={id} className="lab-an-mover tool-control">
        <IconButton Icon={held ? PiPlayFill : PiPauseFill} label={`${w(`p_${id}`)}: ${w(held ? "play" : "hold")}`} disabled={watching} onClick={() => act("play", id)} />
        <Slide label={w(`p_${id}`)} value={Math.round(levelOf(s.held, id, serverNow(), still) * 100)} min={0} max={100} show={(value) => (w.lang === "tr" ? `%${value}` : `${value}%`)} disabled={watching} onChange={(value) => act(`p_${id}`, value)} />
      </div>
    );
  };
  if (!ids.length) return null;
  const Speaker = s.sound ? PiSpeakerHighBold : PiSpeakerSlashBold;
  return (
    <div className="lab-an-movers" data-noprint>
      {soundsOf(s.systems).length > 0 && <span className="lab-an-sound tool-control"><IconButton Icon={Speaker} label={w(s.sound ? "soundOff" : "soundOn")} disabled={watching} onClick={() => act("sound", !s.sound)} /></span>}
      {[0, 1].map((side) => <div key={side}>{ids.filter((_, n) => n % 2 === side).map(one)}</div>)}
    </div>
  );
}

export default function Anatomy() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const asked = s.quiz ? s.quiz.order[s.quiz.n] : null;
  const target = s.quiz?.done ? asked : null;
  const chosen = s.quiz ? target : s.part;
  const askMuscle = Boolean(asked && Object.hasOwn(systems.muscles, asked));
  const data = useMemo(() => ({ systems: s.systems, held: s.held, clock: serverNow, chosen, askMuscle, good: Boolean(target), bad: s.quiz?.missed ?? [], skin: s.skin, bones: s.bones, alone: s.alone && !s.quiz }), [s.systems, s.held, chosen, askMuscle, target, s.quiz, s.skin, s.bones, s.alone]);
  const named = s.labels && !s.quiz && !s.alone ? namedOf(s.systems) : [];
  const names = inside(s).filter((id) => id === chosen || named.includes(id)).map((id) => ({ id, text: short(w(id)), at: places[id], face: faces[id], strong: id === chosen }));
  const onPick = tool.watching ? null : (id) => act(s.quiz ? "pick" : "part", id);
  const title = s.systems.map((id) => w(id)).join(", ") || w("body");
  return (
    <Lab tool={tool} without={["part", "sound", ...Object.keys(processes).map((id) => `p_${id}`)]} more={["skin", "bones", "move"]} hint={w("hint")} note={w("note")}>
      {s.quiz ? <QuizBar quiz={s.quiz} w={w} name={(id) => w(id)} /> : <p className="lab-sc-say" role="status"><b>{w(s.part ?? "body")}</b><span>{w(`${s.part ?? "body"}Text`)}</span></p>}
      <Scene make={make} data={data} home={homeOf(s.systems)} view={s.view} onView={tool.watching ? undefined : (view) => act("view", view)} names={names} onPick={onPick} floor={Math.max(0, Math.ceil(processesOf(s.systems).length / 2) * 48 - 36)} tall={0.92} label={w("scene", { name: title })}
        flat={<Suspense fallback={null}><Flat s={s} w={w} title={title} onSpot={onPick} /></Suspense>}>
        <Movers s={s} act={act} w={w} watching={tool.watching} />
      </Scene>
    </Lab>
  );
}
