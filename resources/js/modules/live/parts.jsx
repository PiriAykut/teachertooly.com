/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect, useState } from "react";
import { PiCheckBold, PiLockSimpleBold, PiUserMinusBold, PiUsersThreeBold, PiWifiSlashBold } from "react-icons/pi";
import "./live.css";
import { AskButton, Controls } from "../kit/ui";
import { cleanDrawing, COLORS, joinUrl, pathOf, spaced } from "./core";

function Qr({ code, label }) {
  const [image, setImage] = useState(null);
  useEffect(() => {
    let gone = false;
    import("qrcode").then(({ default: QRCode }) => QRCode.toDataURL(joinUrl(code), { width: 480, margin: 1 })).then((url) => { if (!gone) setImage(url); }, () => {});
    return () => { gone = true; };
  }, [code]);
  return image && <img className="lv-qr" src={image} alt={label} width="480" height="480" />;
}

// Before a session: what will happen, in three steps.
function LiveSteps({ w }) {
  return (
    <section className="lv-steps" data-noprint="">
      <h3>{w("how")}</h3>
      <ol>{[w("how1", { start: w("start") }), w("how2", { host: window.location.host }), w("how3")].map((text, n) => <li key={n}><b aria-hidden="true">{n + 1}</b><span>{text}</span></li>)}</ol>
    </section>
  );
}

// What the class needs to join: address, code and QR. Small once the work has begun.
export function JoinCard({ s, w, small = false, watching = false }) {
  if (!s.on) return small || watching ? null : <LiveSteps w={w} />;
  const code = s.live?.code;
  if (!code) return <p className="kit-empty" role="status">{w("opening")}</p>;
  return (
    <div className="lv-join" data-small={small || undefined}>
      <Qr code={code} label={w("qr")} />
      <div>
        <p className="lv-address">{w("joinAt")} <b dir="ltr">{window.location.host}/join</b></p>
        <p className="lv-code" aria-label={`${w("code")}: ${code.split("").join(" ")}`} dir="ltr">{spaced(code)}</p>
        <p className="lv-here" role="status"><PiUsersThreeBold aria-hidden="true" />{w("here", { n: s.live.here ?? 0 })}{s.locked && <PiLockSimpleBold aria-label={w("locked")} />}</p>
      </div>
    </div>
  );
}

// The teacher's part under the picture: who is here, and what went wrong.
export function LivePanel({ tool, live, names = true, only }) {
  const { state: s, w } = tool;
  const [asking, setAsking] = useState(false);
  const waiting = live.people.filter((one) => one.state === "waiting");
  const message = live.problem && (live.problem === "offline" ? "offline" : live.problem === "tool_off" ? "tool_off" : s.on ? "failed" : null);
  return (
    <>
      <Controls tool={tool} only={only ?? ["start", "stop", "lock"]} />
      {!s.on && <p className="tool-hint">{w("privacy")}</p>}
      {message && <p className="tool-error" role="alert"><PiWifiSlashBold aria-hidden="true" className="lv-inline" /> {w(message)}</p>}
      {s.on && !live.host && <p className="tool-hint">{w("elsewhere")}</p>}
      {s.on && live.host && (
        <div className="lv-people">
          {waiting.map((one) => (
            <p key={one.id} className="lv-waiting"><b>{one.name}</b><span>{w("waiting")}</span>
              <button type="button" className="chip" onClick={() => live.person(one.id, "in")}><PiCheckBold aria-hidden="true" />{w("letIn")}</button>
              <button type="button" className="chip" onClick={() => live.person(one.id, "out")}>{w("remove")}</button>
            </p>
          ))}
          {names && <button type="button" className="chip" aria-expanded={asking} onClick={() => setAsking(!asking)}><PiUsersThreeBold aria-hidden="true" />{w("students")} · {live.people.length - waiting.length}</button>}
          {asking && names && (
            <ul className="lv-names">
              {live.people.filter((one) => one.state === "in").map((one) => (
                <li key={one.id} data-away={!one.here || undefined}><span>{one.name}{!one.here && <small> · {w("away")}</small>}</span>
                  <AskButton className="icon-button" label={`${w("remove")}: ${one.name}`} ask={w("removeAsk", { name: one.name })} onYes={() => live.person(one.id, "out")}><PiUserMinusBold aria-hidden="true" /></AskButton>
                </li>
              ))}
              {!live.people.length && <li>{w("nobody")}</li>}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

// How many gave each answer: bars with their numbers, the right ones also marked with a tick.
export function Bars({ rows }) {
  const most = Math.max(1, ...rows.map((row) => row.n));
  return (
    <ul className="lv-bars">
      {rows.map((row, n) => (
        <li key={n} data-good={row.good || undefined}>
          <span>{row.good && <PiCheckBold aria-hidden="true" />}{row.label}</span>
          <i aria-hidden="true"><b style={{ width: `${(row.n / most) * 100}%`, background: row.color }} /></i>
          <strong>{row.n}</strong>
        </li>
      ))}
    </ul>
  );
}

export function Drawing({ value, label, back = "plain", ...rest }) {
  const drawing = cleanDrawing(value);
  const rules = Array.from({ length: 19 }, (_, n) => (n + 1) * 50);
  return (
    <svg viewBox="0 0 1000 750" className="lv-drawing" role="img" aria-label={label} {...rest}>
      <rect width="1000" height="750" fill="#fff" />
      {back !== "plain" && <g stroke="#e2e8f0" strokeWidth="2">{rules.filter((y) => y < 750).map((y) => <line key={y} x2="1000" y1={y} y2={y} />)}{back === "grid" && rules.map((x) => <line key={x} y2="750" x1={x} x2={x} />)}</g>}
      {drawing?.s.map((line, n) => <path key={n} d={pathOf(line)} fill="none" stroke={COLORS[line[0]] ?? COLORS[0]} strokeWidth={Math.min(60, Math.max(2, line[1]))} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}

// The tool as <Stage> is to see it: undo must not end a session, and a saved work holds none.
export const forStage = (tool) => {
  // A step back may lead to when a session was on: that one is over.
  const still = (step) => () => { step(); tool.act("stop"); };
  return { ...tool, state: { ...tool.state, on: false, live: null }, canUndo: tool.canUndo && !tool.state.on, canRedo: tool.canRedo && !tool.state.on, undo: still(tool.undo), redo: still(tool.redo) };
};

// A table as a file any spreadsheet opens. A text that begins like a formula is kept a text.
export const csvOf = (rows) => `\ufeff${rows.map((row) => row.map((cell) => {
  const text = String(cell ?? "");
  return `"${(/^[=+\-@\t]/.test(text) && Number.isNaN(Number(text)) ? `'${text}` : text).replace(/"/g, '""')}"`;
}).join(";")).join("\r\n")}`;
