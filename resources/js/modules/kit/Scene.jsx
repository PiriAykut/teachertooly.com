/* eslint-disable react/prop-types */
import { fetchPart } from "../fetchPart";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { PiArrowsClockwiseBold, PiHandGrabbingBold, PiHouseBold, PiMagnifyingGlassMinusBold, PiMagnifyingGlassPlusBold } from "react-icons/pi";
import { useRemoteLook } from "./bus";
import { OwnLook } from "./look";
import useLookShare from "./lookShare";
import { kitWords } from "./words";
import { useWords } from "./useTool";
import { IconButton, stillness } from "./ui";

const words = {
  spin: ["Kendi Kendine Döndür", "Turn By Itself"], bigger: ["Yakınlaştır", "Zoom In"], smaller: ["Uzaklaştır", "Zoom Out"], home: ["İlk Görünüm", "First View"],
  hand: ["Elle Gezdir", "Move By Hand"],
  loading: ["3B model hazırlanıyor…", "Preparing the 3D model…"],
};
let can = null;
export const has3D = () => {
  if (can === null) {
    try {
      const gl = document.createElement("canvas").getContext("webgl2");
      can = Boolean(gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      can = false;
    }
  }
  return can;
};

// A 3D model in a tool.
//   make(stage, THREE)  fills the scene (may be async) and gives back { update(data), frame(dt) → drawn again? };
//              an update may be async too: a sign turns until it is there. make.warm(data) starts its downloads early
//   roam       false: the model only turns, it is not moved about when close
//   data       what the model shows; update(data) runs when it changes
//   home       the first view (./scene3d.js); view: where it was turned to (null: home), told by onView
//   names      [{ id, text, at: [x, y, z], strong }] with lines; onPick(id): a part was tapped
//   onDrag     (name, { x, y, z }, "down" | "move"): a thing with userData.drag = name was moved by hand
//   floor      pixels above the buttons that the names leave free (the tool has something there)
//   flat       what is shown instead where 3D does not work
export default function Scene({ make, roam = true, data, home, view: given, onView: givenTell, names = [], onPick, onDrag, label, flat = null, tall = 1, floor = 0, children }) {
  const w = useWords(words);
  const host = useRef(null);
  const live = useRef(null);
  const [state, setState] = useState("wait");
  const [spin, setSpin] = useState(false);
  const [hand, setHand] = useState(false);
  const [busy, setBusy] = useState(false);
  const own = useContext(OwnLook);
  const claim = own?.claim;
  useEffect(() => claim?.(), [claim]);
  // A tool that does not keep the view itself has it here; the other screens follow.
  const [mine, setMine] = useState(null);
  const alone = given === undefined;
  const told = useLookShare(alone && own ? `turn:${own.id}` : null, ({ view: next }) => { if (next === null || (Array.isArray(next) && next.length === 6 && next.every(Number.isFinite))) setMine(next); });
  const tell = useCallback((next) => { setMine(next); told({ view: next }); }, [told]);
  const view = alone ? mine : given, onView = alone ? tell : givenTell;
  const [level, setLevel] = useState(1);
  const kw = useWords(kitWords);
  // Only what takes a moment shows the sign.
  const wait = useRef(0);
  const during = (work) => {
    if (!work?.then) return;
    const mine = ++wait.current;
    const sign = setTimeout(() => { if (mine === wait.current) setBusy(true); }, 120);
    work.catch((error) => console.warn(error)).finally(() => { clearTimeout(sign); if (mine === wait.current) setBusy(false); });
  };
  const latest = useRef({});
  latest.current = { data, view, home, names, onView, onPick, onDrag };

  useEffect(() => {
    let gone = false;
    let stage = null;
    if (!has3D()) { setState("none"); return undefined; }
    make.warm?.(latest.current.data)?.catch(() => {});
    (async () => {
      const { openScene, THREE } = await fetchPart(() => import("./scene3d"));
      if (gone) return;
      stage = openScene(host.current, { home: latest.current.home, roam, onHand: setHand, onLevel: setLevel, onView: (next) => latest.current.onView?.(next), onPick: (id) => latest.current.onPick?.(id), onDrag: latest.current.onDrag && ((...told) => latest.current.onDrag?.(...told)) });
      const model = await fetchPart(() => make(stage, THREE));
      if (gone) return;
      live.current = { stage, model };
      if (model.frame) stage.onFrame((dt) => model.frame(dt, stillness()));
      const shown = latest.current.data;
      await model.update?.(shown);
      if (gone) return;
      if (latest.current.data !== shown) model.update?.(latest.current.data);
      stage.show(latest.current.view, true);
      await stage.ready();
      if (gone) return;
      stage.setNames(latest.current.names);
      setState("ready");
    })().catch((error) => { if (!gone) { console.warn(error); setState("none"); } });
    return () => { gone = true; wait.current += 1; live.current = null; stage?.close(); };
  }, [make, roam]);

  const ready = state === "ready";
  useEffect(() => { if (ready) { during(live.current.model.update?.(data)); live.current.stage.redraw(); } }, [ready, data]);
  const homeKey = JSON.stringify(home);
  const first = useRef(homeKey);
  useEffect(() => {
    if (!ready) return;
    if (first.current !== homeKey) { first.current = homeKey; live.current.stage.setHome(JSON.parse(homeKey)); }
    live.current.stage.show(view);
  }, [ready, homeKey, view]);
  const nameKey = JSON.stringify(names);
  useEffect(() => { if (ready) live.current.stage.setNames(JSON.parse(nameKey)); }, [ready, nameKey]);
  useEffect(() => { if (ready) live.current.stage.setFloor(floor); }, [ready, floor]);
  useEffect(() => { if (ready) live.current.stage.spin(spin); }, [ready, spin]);

  const back = () => { setSpin(false); live.current?.stage.hand(null); live.current?.stage.setHome(home); live.current?.stage.show(null); onView?.(null); };
  useRemoteLook(own?.id, ready && own && !own.watching ? { level, turns: roam || "only", words: Object.fromEntries(["look", "bigger", "smaller", "whole", "hand", "turn"].map((id) => [id, kw(id)])), from: () => live.current?.stage.from(), move: (from, step) => from && live.current?.stage.move(from, step), home: back } : null);

  if (state === "none") return flat;
  return (
    <div className="kit-scene" style={{ "--tall": tall }} data-state={state} data-busy={busy || undefined}>
      <div ref={host} className="kit-scene-host" role="img" aria-label={label} />
      {children}
      {(state === "wait" || busy) && <p className="kit-scene-wait" role="status"><i aria-hidden="true" /><span>{w("loading")}</span></p>}
      {ready && (
        <div className="kit-scene-tools" data-noprint>
          <IconButton Icon={PiArrowsClockwiseBold} label={w("spin")} pressed={spin} onClick={() => setSpin(!spin)} />
          <IconButton Icon={PiMagnifyingGlassPlusBold} label={w("bigger")} onClick={() => live.current?.stage.nudge(0.75)} />
          <IconButton Icon={PiMagnifyingGlassMinusBold} label={w("smaller")} onClick={() => live.current?.stage.nudge(1.33)} />
          {roam && <IconButton Icon={PiHandGrabbingBold} label={w("hand")} pressed={hand} onClick={() => live.current?.stage.hand(!hand)} />}
          <IconButton Icon={PiHouseBold} label={w("home")} onClick={back} />
        </div>
      )}
    </div>
  );
}
