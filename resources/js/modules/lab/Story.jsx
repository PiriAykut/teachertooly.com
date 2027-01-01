/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./visual.css";
import { useRef } from "react";
import {
  PiAirplaneDuotone, PiArrowLeftBold, PiArrowRightBold, PiBirdDuotone, PiButterflyDuotone, PiCarDuotone, PiCatDuotone, PiCopyBold, PiCrownDuotone, PiDogDuotone, PiFishDuotone, PiFlipHorizontalBold, PiFlowerDuotone, PiGiftDuotone, PiKeyDuotone,
  PiMinusBold, PiPersonDuotone, PiPersonSimpleRunDuotone, PiPlayBold, PiPlusBold, PiQuestionBold, PiRabbitDuotone, PiRobotDuotone, PiRocketDuotone, PiSailboatDuotone, PiStudentDuotone, PiTrashBold, PiTreasureChestDuotone, PiUmbrellaDuotone,
} from "react-icons/pi";
import { AskButton, Canvas, Choice, Controls, IconButton, Stage, TextField } from "../kit/ui";
import useTool from "../kit/useTool";
import { COLORS, PicField, Pick, Swatches } from "./visual/parts";
import { Scene, SCENES } from "./visual/scenes";
import { isId, isInt, isList, isNum, isPic, isText, makeId, uniqueIds } from "./visual/sound";

const words = {
  mode: ["Görünüm", "View"], tell: ["Anlat", "Tell"], board: ["Pano", "Board"], edit: ["Hazırla", "Prepare"],
  next: ["Devam", "Next"], prev: ["Geri", "Back"], start: ["Başa Dön", "Start Again"], answers: ["Yanıtları Göster", "Show Answers"],
  title: ["Başlık", "Title"], frame: ["{n}. Sahne", "Scene {n}"], background: ["Arka Plan", "Background"], own: ["Resim Seç", "Choose Picture"], text: ["Anlatım", "Narration"], q: ["Soru", "Question"], a: ["Yanıt", "Answer"], answer: ["Yanıt", "Answer"],
  add: ["Sahne Ekle", "Add Scene"], copy: ["Sahneyi Kopyala", "Copy Scene"], remove: ["Sahneyi Sil", "Delete Scene"], removeAsk: ["Bu sahne silinsin mi?", "Delete this scene?"], earlier: ["Öne Al", "Move Earlier"], later: ["Sona Al", "Move Later"], example: ["Örnek Öykü", "Sample Story"], exampleAsk: ["Örnek öykü açılsın mı? Şimdiki sahneler onun yerine geçer.", "Open the sample story? It takes the place of these scenes."], blank: ["Yeni Öykü", "New Story"], blankAsk: ["Bütün sahneler silinsin mi?", "Delete all the scenes?"],
  figures: ["Karakter Ve Nesneler", "Characters And Things"], larger: ["Büyüt", "Larger"], smaller: ["Küçült", "Smaller"], flip: ["Çevir", "Flip"], drop: ["Sil", "Delete"], picture: ["Sahne", "Scene"],
  field: ["Kır", "Meadow"], forest: ["Orman", "Forest"], sea: ["Deniz Kıyısı", "Seaside"], village: ["Köy", "Village"], room: ["Oda", "Room"], school: ["Sınıf", "Classroom"], night: ["Gece", "Night"], space: ["Uzay", "Space"],
  person: ["Kişi", "Person"], runner: ["Koşan Kişi", "Runner"], student: ["Öğrenci", "Student"], cat: ["Kedi", "Cat"], dog: ["Köpek", "Dog"], rabbit: ["Tavşan", "Rabbit"], bird: ["Kuş", "Bird"], fish: ["Balık", "Fish"], butterfly: ["Kelebek", "Butterfly"], flower: ["Çiçek", "Flower"], car: ["Araba", "Car"], boat: ["Yelkenli", "Sailboat"], plane: ["Uçak", "Plane"], rocket: ["Roket", "Rocket"], robot: ["Robot", "Robot"], chest: ["Sandık", "Chest"], key: ["Anahtar", "Key"], crown: ["Taç", "Crown"], gift: ["Hediye", "Gift"], umbrella: ["Şemsiye", "Umbrella"],
  editHint: ["Bir karaktere dokunup sahneye ekleyin, sürükleyerek yerleştirin. Klavyede oklar taşır, Delete siler.", "Tap a character to add it, drag it into place. On a keyboard the arrows move it and Delete removes it."], empty: ["Bu sahnede henüz anlatım yok.", "This scene has no narration yet."],
};
const FIGURES = { person: PiPersonDuotone, runner: PiPersonSimpleRunDuotone, student: PiStudentDuotone, cat: PiCatDuotone, dog: PiDogDuotone, rabbit: PiRabbitDuotone, bird: PiBirdDuotone, fish: PiFishDuotone, butterfly: PiButterflyDuotone, flower: PiFlowerDuotone, car: PiCarDuotone, boat: PiSailboatDuotone, plane: PiAirplaneDuotone, rocket: PiRocketDuotone, robot: PiRobotDuotone, chest: PiTreasureChestDuotone, key: PiKeyDuotone, crown: PiCrownDuotone, gift: PiGiftDuotone, umbrella: PiUmbrellaDuotone };
const MOST = 12;
const figure = (k, x, y, s = 90, c = "#1e293b", flip = false) => ({ id: makeId(), k, x, y, s, c, flip });
const frame = (scene, text = "", q = "", a = "", figures = []) => ({ id: makeId(), scene, pic: null, text, q, a, figures });
function sample(lang) {
  const t = (tr, en) => (lang === "tr" ? tr : en);
  return {
    title: t("Kayıp Anahtar", "The Lost Key"),
    frames: [
      frame("village", t("Küçük bir köyde yaşayan Mina, bir sabah kapının önünde paslı bir anahtar buldu.", "Mina lived in a small village. One morning she found a rusty key at her door."), t("Sence bu anahtar neyi açıyor?", "What do you think the key opens?"), t("Her tahmin kabul edilir; öykünün sonunda göreceğiz.", "Any guess is fine; we will see at the end."), [figure("student", 230, 330, 110, COLORS[4]), figure("key", 330, 360, 56, COLORS[3])]),
      frame("forest", t("Anahtarı kedisi Pamuk'a gösterdi. Pamuk birden ormana doğru koşmaya başladı.", "She showed it to her cat, Cotton. Suddenly Cotton ran towards the forest."), t("Mina şimdi ne yapmalı?", "What should Mina do now?"), t("Güvende olmak için bir büyüğüne haber verip birlikte gitmeli.", "To be safe she should tell a grown-up and go together."), [figure("cat", 400, 320, 84, COLORS[7]), figure("runner", 250, 330, 120, COLORS[4], true)]),
      frame("sea", t("Dedesiyle birlikte izleri takip ettiler. Yol onları deniz kıyısına çıkardı. Kumda eski bir sandık vardı!", "With her grandfather she followed the tracks. They led to the seaside. There was an old chest in the sand!"), t("Sandık neden kumun içinde olabilir?", "Why might the chest be in the sand?"), t("Dalgalar onu kıyıya taşımış ya da biri onu saklamış olabilir.", "Waves may have carried it there, or somebody hid it."), [figure("chest", 400, 345, 84, COLORS[3]), figure("person", 180, 330, 130, COLORS[5]), figure("student", 270, 340, 104, COLORS[4]), figure("boat", 330, 210, 80, COLORS[1])]),
      frame("room", t("Sandıktan dedesinin çocukken sakladığı oyuncaklar çıktı. O akşam birlikte oynadılar.", "Inside were the toys her grandfather had hidden as a child. That evening they played together."), t("Öykünün ana fikri ne olabilir?", "What could the main idea be?"), t("Merak güzeldir; paylaşılan anılar değerlidir.", "Curiosity is good; shared memories are precious."), [figure("robot", 250, 335, 80, COLORS[1]), figure("student", 160, 325, 110, COLORS[4]), figure("person", 350, 315, 134, COLORS[5]), figure("cat", 500, 360, 70, COLORS[7])]),
    ],
  };
}
const initial = (lang) => ({ ...sample(lang), mode: "tell", at: 0, part: 1, answers: false, on: null });
// What a scene shows one after another: picture, words, question, answer; only what is written.
const partsOf = (one) => ["pic", ...(one.text ? ["text"] : []), ...(one.q ? ["q"] : []), ...(one.q && one.a ? ["a"] : [])];
const blankOf = (one) => ({ ...one, scene: "field", pic: null, text: "", q: "", a: "", figures: [] });

export const def = {
  id: "story",
  words,
  initial,
  secret: true,
  quiet: ["on"],
  // What has not been told yet does not leave the teacher's screen.
  view(s) {
    const mode = s.mode === "edit" ? "board" : s.mode;
    if (mode === "board") return { ...s, mode, on: null, frames: s.frames.map((one) => ({ ...one, a: s.answers ? one.a : "" })) };
    return { ...s, on: null, frames: s.frames.map((one, n) => { if (n !== s.at) return blankOf(one); const seen = partsOf(one).slice(0, s.part + 1); return { ...one, text: seen.includes("text") ? one.text : "", q: seen.includes("q") ? one.q : "", a: seen.includes("a") ? one.a : "" }; }) };
  },
  check: (s) => (isText(s.title, 120) && ["tell", "board", "edit"].includes(s.mode) && typeof s.answers === "boolean" && isInt(s.part, 0, 3) && s.frames?.length > 0 && isInt(s.at, 0, s.frames.length - 1)
    && isList(s.frames, MOST, (one) => isId(one.id) && SCENES.includes(one.scene) && isPic(one.pic) && isText(one.text, 600) && isText(one.q, 200) && isText(one.a, 300) && isList(one.figures, 12, (fig) => isId(fig.id) && Object.hasOwn(FIGURES, fig.k) && isNum(fig.x, 0, 640) && isNum(fig.y, 0, 400) && isNum(fig.s, 30, 300) && /^#[0-9a-f]{6}$/.test(fig.c) && typeof fig.flip === "boolean") && uniqueIds(one.figures))
    && uniqueIds(s.frames) && (s.on === null || s.frames[s.at].figures.some((fig) => fig.id === s.on)) ? s : null),
  reduce(s, action, value) {
    const one = s.frames[s.at];
    const edit = (change) => ({ ...s, frames: s.frames.map((item) => (item === one ? { ...one, ...change } : item)) });
    const change = (more) => (one.figures.some((fig) => fig.id === s.on) ? edit({ figures: one.figures.map((fig) => (fig.id === s.on ? { ...fig, ...more(fig) } : fig)) }) : s);
    switch (action) {
      case "mode": return value === s.mode ? s : { ...s, mode: value, on: null, part: 1, answers: false };
      case "next": {
        if (s.part < partsOf(one).length - 1) return { ...s, part: s.part + 1 };
        return s.at < s.frames.length - 1 ? { ...s, at: s.at + 1, part: 0, on: null } : s;
      }
      case "prev": {
        if (s.part > 0) return { ...s, part: Math.min(s.part, partsOf(one).length - 1) - 1 };
        return s.at > 0 ? { ...s, at: s.at - 1, part: partsOf(s.frames[s.at - 1]).length - 1, on: null } : s;
      }
      case "start": return { ...s, at: 0, part: 0, on: null };
      case "go": return isInt(value, 0, s.frames.length - 1) && (value !== s.at) ? { ...s, at: value, part: 0, on: null } : s;
      case "open": return isInt(value, 0, s.frames.length - 1) ? { ...s, mode: "tell", at: value, part: 1, on: null } : s;
      case "answers": return { ...s, answers: value };
      case "title": return isText(value, 120) ? { ...s, title: value } : s;
      case "scene": return SCENES.includes(value) ? edit({ scene: value, pic: null }) : s;
      case "pic": return isPic(value) ? edit({ pic: value }) : s;
      case "write": return [["text", 600], ["q", 200], ["a", 300]].some(([key, max]) => key === value?.key && isText(value.text, max)) ? edit({ [value.key]: value.text }) : s;
      case "add": case "copy": {
        if (s.frames.length >= MOST) return s;
        const fresh = action === "copy" ? { ...one, id: makeId(), figures: one.figures.map((fig) => ({ ...fig, id: makeId() })) } : frame(one.scene);
        return { ...s, frames: [...s.frames.slice(0, s.at + 1), fresh, ...s.frames.slice(s.at + 1)], at: s.at + 1, on: null };
      }
      case "remove": return s.frames.length > 1 ? { ...s, frames: s.frames.filter((item) => item !== one), at: Math.max(0, s.at - 1), on: null } : { ...s, frames: [frame("field")], on: null };
      case "place": {
        const to = s.at + value;
        if (!s.frames[to] || ![-1, 1].includes(value)) return s;
        const frames = [...s.frames];
        [frames[s.at], frames[to]] = [frames[to], frames[s.at]];
        return { ...s, frames, at: to };
      }
      case "blank": return { ...s, title: "", frames: [frame("field")], at: 0, on: null, mode: "edit" };
      case "sample": return { ...s, ...sample(value), at: 0, on: null, part: 1 };
      case "figure": {
        if (!Object.hasOwn(FIGURES, value) || one.figures.length >= 12) return s;
        const fig = figure(value, 120 + ((one.figures.length * 90) % 420), 310);
        return { ...edit({ figures: [...one.figures, fig] }), on: fig.id };
      }
      case "on": return value === s.on || (value !== null && !one.figures.some((fig) => fig.id === value)) ? s : { ...s, on: value };
      case "move": return [value?.x, value?.y].every(Number.isFinite) ? change(() => ({ x: Math.min(630, Math.max(10, value.x)), y: Math.min(395, Math.max(5, value.y)) })) : s;
      case "size": return [-1, 1].includes(value) ? change((fig) => ({ s: Math.min(300, Math.max(30, Math.round(fig.s * (value > 0 ? 1.2 : 1 / 1.2)))) })) : s;
      case "flip": return change((fig) => ({ flip: !fig.flip }));
      case "color": return COLORS.includes(value) ? change(() => ({ c: value })) : s;
      case "drop": return s.on ? { ...edit({ figures: one.figures.filter((fig) => fig.id !== s.on) }), on: null } : s;
      default: return s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["tell", "board", "edit"].map((id) => ({ id, label: w(id) })) },
    ...(s.mode === "tell" ? [
      { id: "prev", type: "button", label: w("prev"), icon: PiArrowLeftBold, disabled: !s.at && !s.part },
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, main: true, disabled: s.at === s.frames.length - 1 && s.part >= partsOf(s.frames[s.at]).length - 1 },
      { id: "start", type: "button", label: w("start"), icon: PiPlayBold, disabled: !s.at && !s.part },
    ] : []),
    s.mode === "board" && { id: "answers", type: "toggle", label: w("answers"), value: s.answers },
  ],
};

function Drawing({ one, label, ...rest }) {
  const { on = null, figureKeys } = rest;
  return (
    <>
      {one.pic ? <><rect width="640" height="400" fill="#0f172a" /><image href={one.pic} width="640" height="400" preserveAspectRatio="xMidYMid meet" /></> : <Scene id={one.scene} />}
      {one.figures.map((fig) => {
        const Icon = FIGURES[fig.k];
        return (
          <g key={fig.id} transform={`translate(${fig.x} ${fig.y}) scale(${fig.flip ? -1 : 1} 1)`} {...(figureKeys ? { className: "lab-node", role: "button", tabIndex: 0, "aria-label": label(fig.k), "aria-pressed": on === fig.id, onKeyDown: figureKeys(fig) } : {})}>
            {on === fig.id && <rect x={-fig.s / 2 - 4} y={-fig.s / 2 - 4} width={fig.s + 8} height={fig.s + 8} rx="10" fill="#fff" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2.5" strokeDasharray="7 5" />}
            <g className="lab-figure"><Icon x={-fig.s / 2} y={-fig.s / 2} size={fig.s} color={fig.c} /></g>
          </g>
        );
      })}
    </>
  );
}

export default function Story() {
  const tool = useTool(def);
  const { state: s, act, w, lang, watching } = tool;
  const held = useRef(null);
  const one = s.frames[s.at];
  const on = one.figures.find((fig) => fig.id === s.on);
  const n = new Intl.NumberFormat(tool.locale);
  const seen = s.mode === "tell" ? partsOf(one).slice(0, s.part + 1) : [];
  const onPoint = (kind, { x, y }) => {
    if (kind === "down") {
      const fig = [...one.figures].reverse().find((item) => Math.abs(item.x - x) < Math.max(24, item.s / 2) && Math.abs(item.y - y) < Math.max(24, item.s / 2));
      act("on", fig?.id ?? null);
      if (!fig) return false;
      held.current = { dx: fig.x - x, dy: fig.y - y };
      return true;
    }
    if (kind === "move" && held.current) act("move", { x: Math.round(x + held.current.dx), y: Math.round(y + held.current.dy) });
    return true;
  };
  const figureKeys = (fig) => (event) => {
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
    act("on", fig.id);
    if (step) act("move", { x: fig.x + step[0], y: fig.y + step[1] });
    else if (event.key === "Delete") act("drop");
    else if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
  };
  const write = (key) => (text) => act("write", { key, text });
  const strip = (
    <div className="lab-strip" role="group" aria-label={w("board")}>
      {s.frames.map((item, at) => <button key={item.id} type="button" aria-pressed={at === s.at} aria-label={w("frame", { n: at + 1 })} onClick={() => act("go", at)}><svg viewBox="0 0 640 400" aria-hidden="true"><Drawing one={item} /></svg><span className="lab-number">{n.format(at + 1)}</span></button>)}
      <button type="button" className="lab-plus" disabled={s.frames.length >= MOST} aria-label={w("add")} title={w("add")} onClick={() => act("add")}><PiPlusBold aria-hidden="true" /></button>
    </div>
  );
  return (
    <Stage tool={tool} keep={s.mode === "edit"} controls={tool.controls.map((item) => item.id)}
      aside={s.mode === "edit" && (
        <div className="lab-editor">
          <div className="lab-row">
            <IconButton Icon={PiArrowLeftBold} label={w("earlier")} disabled={!s.at} onClick={() => act("place", -1)} /><IconButton Icon={PiArrowRightBold} label={w("later")} disabled={s.at === s.frames.length - 1} onClick={() => act("place", 1)} />
            <button type="button" className="chip" disabled={s.frames.length >= MOST} onClick={() => act("copy")}><PiCopyBold aria-hidden="true" />{w("copy")}</button>
            <AskButton label={w("remove")} ask={w("removeAsk")} onYes={() => act("remove")}><PiTrashBold aria-hidden="true" />{w("remove")}</AskButton>
            <AskButton label={w("example")} ask={w("exampleAsk")} onYes={() => act("sample", lang)} /><AskButton label={w("blank")} ask={w("blankAsk")} onYes={() => act("blank")} />
          </div>
          <TextField label={w("title")} value={s.title} max={120} onChange={(text) => act("title", text)} />
          <div className="lab-row"><Pick tool={{ act, controls: [{ id: "scene", label: w("background"), value: one.scene, options: SCENES.map((id) => ({ id, label: w(id) })) }] }} id="scene" /><PicField value={one.pic} side={900} label={w("own")} onChange={(pic) => act("pic", pic)} /></div>
          <p className="kit-label">{w("figures")}</p>
          <div className="lab-figures" role="group" aria-label={w("figures")}>{Object.entries(FIGURES).map(([id, Icon]) => <button key={id} type="button" aria-label={w(id)} title={w(id)} disabled={one.figures.length >= 12} onClick={() => act("figure", id)}><Icon aria-hidden="true" /></button>)}</div>
          {on && <div className="lab-row"><IconButton Icon={PiMinusBold} label={w("smaller")} onClick={() => act("size", -1)} /><IconButton Icon={PiPlusBold} label={w("larger")} onClick={() => act("size", 1)} /><IconButton Icon={PiFlipHorizontalBold} label={w("flip")} onClick={() => act("flip")} /><IconButton Icon={PiTrashBold} label={w("drop")} onClick={() => act("drop")} /><Swatches value={on.c} onChange={(c) => act("color", c)} /></div>}
          <TextField label={w("text")} value={one.text} max={600} area rows={3} onChange={write("text")} />
          <TextField label={w("q")} value={one.q} max={200} onChange={write("q")} />
          <TextField label={w("a")} value={one.a} max={300} onChange={write("a")} />
          <p className="tool-hint">{w("editHint")}</p>
        </div>
      )}>
      {s.title && <p className="lab-title">{s.title}</p>}
      {s.mode === "board" ? (
        <ol className="lab-board">
          {s.frames.map((item, at) => (
            <li key={item.id}>
              <button type="button" disabled={watching} aria-label={w("frame", { n: at + 1 })} onClick={() => act("open", at)}><svg viewBox="0 0 640 400" aria-hidden="true"><Drawing one={item} /></svg><span className="lab-number">{n.format(at + 1)}</span></button>
              {item.text && <p>{item.text}</p>}
              {item.q && <p className="lab-ask"><PiQuestionBold aria-hidden="true" />{item.q}</p>}
              {item.a && s.answers && <p className="lab-reply">{item.a}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <div className="lab-tell">
          <div className="lab-frame">
            <Canvas width={640} height={400} label={w("picture")} role="group" onPoint={s.mode === "edit" && !watching ? onPoint : undefined}><Drawing one={one} on={s.on} label={w} figureKeys={s.mode === "edit" && !watching ? figureKeys : undefined} /></Canvas>
            <span className="lab-number">{n.format(s.at + 1)} / {n.format(s.frames.length)}</span>
          </div>
          {s.mode === "edit" ? strip : (
            <div className="lab-words" aria-live="polite">
              {seen.includes("text") && <p className="lab-telling">{one.text}</p>}
              {seen.includes("q") && <p className="lab-ask"><PiQuestionBold aria-hidden="true" />{one.q}</p>}
              {seen.includes("a") && <p className="lab-reply"><b>{w("answer")}</b> {one.a}</p>}
            </div>
          )}
        </div>
      )}
      {!watching && <div className="lab-row"><Choice label={w("mode")} hideLabel value={s.mode} options={["tell", "board", "edit"].map((id) => ({ id, label: w(id) }))} onChange={(v) => act("mode", v)} /><Controls tool={tool} only={["prev", "next", "start", "answers"]} /></div>}
    </Stage>
  );
}
