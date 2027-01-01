# Making a tool of Board, Lab or Studio

Read `resources/js/modules/lab/Fractions.jsx` first: it is the pattern. The kit is in
`resources/js/modules/kit/` (`useTool.js`, `ui.jsx`, `commands.js`, `words.js`, `output.js`);
questions are in `modules/studio/` (`questions.js`, `QuestionViews.jsx`, `bank.js`).

## The file

`modules/<module>/<Id>.jsx` — the tool's id with a capital (`worldmap` → `Worldmap.jsx`; the loader
ignores case). It has a default export (the component, no props) and a named export `def`.
Id, icon, width and group are in `modules/registry.js`, name and description in `modules/names.js`.
The file is loaded lazily; heavy data goes in a file beside it (`*.data.js`).
First line: `/* eslint-disable react/prop-types, react-refresh/only-export-components */`.

`def = { id, words, initial(lang), check(saved), reduce(state, action, value), controls(state, w), quiet?, secret?, view? }`

- **State** is plain JSON (no undefined, NaN, Date, Map): it is saved, undone and sent to paired
  screens. Keep it small (well under 1 MB). What is only "open/closed" on one screen is `useState`.
- **reduce** returns the same object for an unknown action or when nothing changes, never mutates,
  and keeps the state sound whatever the value. Randomness is allowed (it runs once).
- **check** gives back a sound state or null; it must accept everything reduce can make and may not
  trust its input (saved files, other devices). A TypeError counts as null.
- **controls** is what can be pressed, also from the teacher's phone: every main action of the tool
  (start, next, show answer, new, settings). Ids are reduce actions. Dragging and text editing go
  through `act()` directly with other action names. Destructive ones get `confirm: w("…Ask")`.
- What is held only while the tool is open (a consent, a request on its way) reaches the phone through
  `useTool(def, { session, run })`: `session` is the third argument of `controls`, and `run(action, value)`
  answers true when it did the action itself (`modules/live/Aiassistant.jsx`). A page that is not a `def`
  tool calls `useRemoteTool(id, act, controls)` of `kit/bus.js` and is listed in the phone's
  `RemoteSheet.tsx` with `ToolRemote` (`pages/CameraTool.jsx`, `Badges.jsx`).
- **secret: true + view(state)** when the state holds something the class may not see (answers,
  hidden words, a student's mood or name list): `view` gives the same shape without it, and the
  component must be able to draw that.
- **Time** is kept as the moment something ends/started (`serverNow()` from `../../pair`), never as a
  ticking state; use `useFrame` or an interval only to redraw. So paired screens agree.
- Animations stop under `stillness()` and when not running; clean up timers, audio, frames, streams.

## The screen

`<Stage tool={tool}>…what the class sees…</Stage>` adds the controls, undo/redo, reset, saved works
and export. Props: `controls={["ids","to","leave","out"]}` or `{false}`, `aside` (editor), `extra`
(buttons), `sheets` + `<Paper>` for what is printed, `landscape`, `keep` for editors, `title`.
`tool.watching` is a screen that only watches: draw no editing there.

- It opens **ready to use** with a good example, looks finished and is understood without reading.
  Big enough for the back of a classroom, yet about 560–640 px tall at its own width on opening, and
  usable at 330 px wide.
- Drawings are `<Canvas width height label onPoint>` (SVG) with `<Handle>` for what is dragged, so it
  works by mouse, finger **and** keyboard (arrow keys). Touch targets ≥ 44 px. `aria-label`s in words.
- Colour is never the only sign. Theme colour: `rgb(var(--brand-600))` (50–950), plus calm fixed ones.
- CSS: shared classes in `modules/modules.css` (do not edit it); your own rules in the one CSS file
  your batch owns, imported by the tools that need it, every class prefixed (`lab-…`, `st-…`, `bd-…`).
- Right-to-left languages mirror the page; drawings with coordinates stay left to right.

## Texts

`words: { key: [Turkish, English] }`, read with `w("key", { name })`. Good natural Turkish.
Every new English text also goes into `resources/js/words/<language>.json` (English text → translation, same
`{names}`); `node --test tests/js/words.test.mjs` lists what is missing. Words kept in data files are read
with `pick([turkish, english], lang)` from `resources/js/words.js`: `tool.lang` when drawing, `w.site ?? w.lang` in
`controls`. Then `node scripts/gen-words.mjs` in `.mobile` for the phone.
Labels, buttons, titles, options: **Title Case** (Türkçe: “Yeniden Başla”, i→İ, ı→I; English “Play
Again”). Sentences (hints, explanations, errors) normal sentence case. No emoji as icons: use
`react-icons/pi` (Bold for small buttons, Duotone for pictures). Numbers by `Intl.NumberFormat(tool.locale)`.
Example content (words, questions) is made for both languages: Turkish when `lang === "tr"`, else English.
Facts must be right; say so when something is simplified.

## Checking

- `TOOLS=id1,id2 node --test tests/js/tools.test.mjs` presses everything at random and draws it.
- Logic worth trusting (solvers, physics, generators, check of answers) gets its own plain module and a
  test in `tests/js/<batch>.test.mjs` (`node:test`).
- `npx eslint resources/js/modules --ext js,jsx` must be clean.
- Look at it: with `npx vite --config tests/js/stand.config.js` running (port 5199),
  `node tests/js/shot.mjs <outdir> id "id2:text=Başlat|drag=100,120,300,200"` makes pictures.
  Look at each tool opened, after use, and at `WIDTH=360`.

## 3D models

`kit/Scene.jsx` shows a 3D model (three.js); `lab/Gaslaw.jsx` with `gaslaw3d.js` and `lab/Anatomy.jsx` with `anatomy3d.js` are the
patterns. three.js may only be imported in files named `<id>3d.js`, which the tool loads with `import()`: it is about 600 KB and must not
reach the first download. Files named like that, and `/models/*`, are not fetched ahead by the service worker but kept once used.

- `make(stage, THREE)` fills the scene and gives back `{ update(data), frame(dt, still) }`; `frame` says whether anything changed.
- `names` are labels with lines; `mesh.userData.id` makes a part choosable, `.drag` draggable, `.through` ignored by taps.
- `flat` is what a device without WebGL 2 shows.
- The human body (`public/models/body-*.glb`) is made by `scripts/anatomy-model.mjs` from BodyParts3D (CC BY 4.0; named in the tool's note
  and on the licences page, which must stay so).

## Settings beside the tool, one-row choices, school stages

- Every tool built on `Stage` has its settings at its side unless it has hardly any, or the teacher puts them below (button in the panel's bar, `modules/side.js`, kept per tool on the device).
  Older tools made of one display with settings after it are listed in `sideTools` in `ClassroomPanel.jsx`.
- Choices stand in one row that is dragged when it does not fit: `kit/Strip.jsx`. Use it for your own rows of many buttons too, but not for
  buttons that open something over themselves (AskButton): a strip cuts that off.
- "All tools" can be narrowed to a school stage (`modules/stages.js`); it goes by `levels` in `registry.js`, so give every new tool true levels.

## A closer look, on every screen

`<Stage>` lets a tool be enlarged and dragged about (`kit/look.jsx`). The place looked at goes to the other
screens as parts of the whole, so their sizes may differ (`kit/lookShare.js`, key `look:<tool>`); a screen that
only watches follows it and has no buttons for it. `<Scene>` does the same for a 3D model (`turn:<tool>`) unless
the tool keeps `view` in its own state. Pages with scroll bars use `hooks/useScrollShare.js` (`scroll:<id>`).
The hand is the same everywhere (`kit/hands.js`): the wheel and two fingers enlarge under the hand, dragging moves.
The wheel alone enlarges over a drawing, or anywhere when nothing behind the tool scrolls; else the page gets it.
Pages with scroll bars (PDF, Word, Excel) keep the wheel for scrolling and take Ctrl + wheel (`hooks/useHandSize.js`).

A tool that zooms by itself passes `look={false}` and gives one object `{ level, from, move, limit, home, … }` to both
`useRemoteLook` (`kit/bus.js`, the phone) and `useHands` (`kit/hands.js`, wheel and fingers); see `lab/Worldmap.jsx`.

Phones get one control of type `look` (`.mobile/src/screens/LookPad.tsx`). They send `{ g, dx, dy, by, turn }`:
everything since gesture `g` began, in heights of the picture, so a lost step does no harm.

## Writing a function of x

`kit/MathField.jsx`: a field, keys, the function as in a book and what is wrong with it. In a tool's `controls`
a text with `math: true` becomes one, also on the phone (`MathInput.tsx`). Reading is done by `utils/mathExpr.js`:
`compile(text, { a: 2 })`, `whyNot(text, letters)`, `lettersOf`. Tests: `tests/js/mathinput.test.mjs`.

## The picture is the control

What a tool shows can be taken hold of: a part is moved (`<Handle>`, `onPoint`, cards), or dragging the
picture changes its main value without a break (`kit/pull.js`). A new tool has one of the two.

    <Lab tool={tool} drag={{ x: "temp", y: { id: "humid", span: 100 }, parts: { cart: { x: "speed" } } }}>

- An axis is the id of a `step` control, or `{ label, value, set, min, max, step, span, wrap }` for what has none
  (a moment of a run: `case "scrub"` in its `reduce`). `span` is the change over the whole drawing; give it so
  that what is seen follows the hand (negative: the other way). `wrap` goes round and round (months, hours).
- `data-pull="name"` on an element gives that part its own axes. Taps, handles and 3D scenes keep working, and
  with a closer look on, "Elle Gezdir" decides whether the picture or the value is dragged.
- A paired phone gets a surface for it by itself (control of type `pull`, `.mobile/src/screens/PullPad.tsx`); it sends
  `{ g, part, way, by }`, counted from where the gesture `g` began.
- The line that tells it ("Resmi sürükleyerek değiştirin: …") is written by `<Stage>` itself.

A tool's file that does not arrive is asked for again, then the page is opened anew once (`modules/fetchPart.js`);
other parts fetched when needed go through `fetchPart` as well.

## What a button looks like

The look follows from what it does (`modules.css`, for every tool): `choice` is a row of round buttons, `toggle`
a switch (`role="switch"`), `button` a square tinted button, the one with `main` a filled one. In a hand-made
`.chip`: with `aria-pressed` it is a choice, without it an action, with `aria-expanded` or an icon it opens an
editor. Nothing is folded away behind a settings button; `hint` and `note` stand below in small letters.

Settings at the side stay in view when nobody is at the tool; below it they still hide. Only their column scrolls:
the picture is fitted to the height there is (`hooks/useRoom.js`), down to 70 %, after which it scrolls by itself.
