import { useEffect, useRef, useSyncExternalStore } from "react";
import { cached, getPair, isReady, onRemote, publish, serverNow, usePair } from "../../pair";
import { toolOn } from "../visibility";
import { accept, commandGate, offered } from "./commands";

// Every open tool of the modules, by its id, so that a paired phone can press its buttons.
// The pairing's owner (the board whose code was read) carries a command out and the result
// reaches the other screens as the tool's state does. One tool is open once on a screen, so
// its id also names the one that is meant.
const open = new Map();
const gate = commandGate();

// What can be looked at closer, by the tool's id: { level, turns, words, from(), move(from, step), home() }.
// A step is { dx, dy } in heights of the picture, { by } times larger and `turn` instead of moving.
const looks = new Map();
// What dragging the picture changes, by the tool's id: { list(): the control, run(step) } (./pull.js).
const pulls = new Map();
const told = new Set();
const gesture = new Map();
const listen = (run) => { told.add(run); return () => told.delete(run); };
const closer = (id) => {
  const look = looks.get(id)?.current;
  const pull = pulls.get(id)?.current?.list() ?? [];
  return look ? [...pull, { id: "look", type: "look", label: look.words.look, value: Math.round(look.level * 10) / 10, turns: look.turns, words: look.words }] : pull;
};
export function useRemoteLook(id, look) {
  const latest = useRef(null);
  latest.current = look;
  const on = Boolean(id && look);
  useEffect(() => {
    if (!on) return undefined;
    looks.set(id, latest);
    return () => { if (looks.get(id) === latest) looks.delete(id); for (const run of told) run(); };
  }, [id, on]);
  const level = on ? Math.round(look.level * 10) / 10 : 0;
  useEffect(() => { for (const run of told) run(); }, [id, on, level]);
}
export function useRemotePull(id, pull) {
  const latest = useRef(null);
  latest.current = pull;
  const on = Boolean(id && pull);
  useEffect(() => {
    if (!on) return undefined;
    pulls.set(id, latest);
    return () => { if (pulls.get(id) === latest) pulls.delete(id); for (const run of told) run(); };
  }, [id, on]);
  const list = on ? JSON.stringify(pull.list()) : "";
  useEffect(() => { for (const run of told) run(); }, [id, on, list]);
}
function runLook(id, step) {
  const look = looks.get(id)?.current;
  if (!look) return false;
  if (step.home) look.home();
  else {
    if (gesture.get(id)?.g !== step.g) gesture.set(id, { g: step.g, from: look.from() });
    look.move(gesture.get(id).from, step);
  }
  return true;
}

export const openTools = () => [...open.keys()];
const owner = () => isReady() && getPair().room?.is_owner;

export function runCommand(command, now = serverNow()) {
  const problem = gate(command, now);
  if (problem === "again") return null;
  const answer = (ok, error = null) => ({ id: command?.id ?? null, tool: command?.tool ?? null, ok, error, at: now });
  if (problem) return answer(false, problem);
  if (!toolOn(command.tool)) return answer(false, "off");
  const tool = open.get(command.tool);
  if (!tool) return answer(false, "closed");
  const found = accept([...tool.current.controls(), ...closer(command.tool)], command.action, command.value);
  if (!found) return answer(false, "refused");
  if (command.action === "look" && looks.has(command.tool)) runLook(command.tool, found.value);
  else if (command.action === "pull" && pulls.has(command.tool)) pulls.get(command.tool).current.run(found.value);
  else tool.current.act(command.action, found.value);
  return answer(true);
}

onRemote((changes) => {
  if (!owner()) return;
  const found = changes.find(({ key }) => key === "cmd:tool")?.value;
  if (!found) return;
  const result = runCommand(found);
  if (result) publish("ack:tool", result);
});

// Puts a tool within reach of the phones while it is open.
export function useRemoteTool(id, act, controls) {
  const { room } = usePair();
  const latest = useRef(null);
  latest.current = { act, controls };
  useEffect(() => {
    open.set(id, latest);
    return () => {
      if (open.get(id) === latest) open.delete(id);
      if (owner()) publish(`remote:${id}`, null);
    };
  }, [id]);
  const mine = Boolean(room?.is_owner);
  // Without a pairing nobody asks for the list, and a moving tool comes by here on every frame.
  const near = useSyncExternalStore(listen, () => (mine ? JSON.stringify(closer(id)) : "[]"), () => "[]");
  const list = mine ? JSON.stringify(offered([...controls(), ...JSON.parse(near)])) : "";
  useEffect(() => {
    if (!mine) return undefined;
    const send = () => owner() && publish(`remote:${id}`, { controls: JSON.parse(list) });
    send();
    // Until the pairing has started syncing nothing can be sent.
    const timer = setInterval(() => { if (isReady() && !cached(`remote:${id}`)) send(); }, 1500);
    return () => clearInterval(timer);
  }, [id, list, mine]);
}
