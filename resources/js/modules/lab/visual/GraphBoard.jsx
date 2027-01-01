/* eslint-disable react/prop-types */
import { useEffect, useRef, useState } from "react";
import { Canvas } from "../../kit/ui";
import { bow, edges, hiddenOf, kidsOf, pathOf, route, sizeOf } from "./graph";
import { soft } from "./parts";

function outline(shape, w, h) {
  if (shape === "ask") return `M0,${-h / 2}L${w / 2},0L0,${h / 2}L${-w / 2},0Z`;
  if (shape === "data") return `M${-w / 2 + 16},${-h / 2}H${w / 2}L${w / 2 - 16},${h / 2}H${-w / 2}Z`;
  const r = shape === "end" ? h / 2 : shape === "box" ? 5 : 14;
  return `M${-w / 2 + r},${-h / 2}H${w / 2 - r}a${r},${r} 0 0 1 ${r},${r}V${h / 2 - r}a${r},${r} 0 0 1 ${-r},${r}H${-w / 2 + r}a${r},${r} 0 0 1 ${-r},${-r}V${-h / 2 + r}a${r},${r} 0 0 1 ${r},${-r}Z`;
}
const Tag = ({ x, y, text, on }) => <g transform={`translate(${x} ${y})`}><rect x={-text.length * 3.9 - 7} y="-11" width={text.length * 7.8 + 14} height="22" rx="7" fill="#fff" stroke={on ? "#0f172a" : "none"} strokeWidth="2" /><text y="5" textAnchor="middle" fontSize="14" className="lab-linktext">{text}</text></g>;

// The drawing both kinds share. Tapped: chosen; dragged: moved; while `from` is set, the next
// box tapped is joined to it. Keys on a box: arrows move, Enter writes, + adds, Delete removes.
export default function GraphBoard({ tool, flow = false, from = null, onJoin, onWrite, onAdd, now = null, label, unnamed, closed, way = "both" }) {
  const { state: s, act, watching } = tool;
  const hidden = hiddenOf(s.nodes);
  const nodes = s.nodes.filter((one) => !hidden.has(one.id));
  const byId = new Map(nodes.map((one) => [one.id, one]));
  const size = new Map(nodes.map((one) => [one.id, sizeOf(one, !flow && !one.up)]));
  const links = s.links.filter((one) => byId.has(one.a) && byId.has(one.b));
  const routes = new Map(links.map((one) => {
    const [a, b] = [byId.get(one.a), byId.get(one.b)];
    return [one.id, flow ? route(a, b, nodes) : bow(a, b, nodes, size)];
  }));
  const held = useRef(null);
  const [frozen, setFrozen] = useState(null);
  const view = frozen ?? edges(nodes, [...routes.values()], flow ? { w: 620, h: 420 } : { w: 820, h: 440 });
  const scroll = useRef(null);
  const first = nodes[0];
  useEffect(() => {
    // Wider than the screen: it opens at the first box.
    const box = scroll.current;
    if (first && box.scrollWidth > box.clientWidth + 2) box.scrollLeft = ((first.x - view.x) / view.w) * box.scrollWidth - box.clientWidth / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first?.id]);
  const nodeAt = (x, y) => [...nodes].reverse().find((one) => { const z = size.get(one.id); return Math.abs(x - one.x) <= z.w / 2 + 4 && Math.abs(y - one.y) <= Math.max(22, z.h / 2) + 4; });
  const badge = (one) => { const z = size.get(one.id); const parent = byId.get(one.up); if (way === "down") return [one.x, one.y + z.h / 2 + 2]; const side = parent && one.x < parent.x ? -1 : 1; return [one.x + side * (z.w / 2 + 2), one.y]; };
  const onPoint = (kind, point, event) => {
    const [x, y] = [point.x + view.x, point.y + view.y];
    if (kind === "down") {
      if (!flow) {
        const shut = nodes.find((one) => one.up && kidsOf(s.nodes, one.id).length && Math.hypot(badge(one)[0] - x, badge(one)[1] - y) < 17);
        if (shut) { act("shut", shut.id); return false; }
      }
      const node = nodeAt(x, y);
      if (node && from) { onJoin(node.id); return false; }
      if (!node) {
        // A line within reach of a finger.
        let best = null;
        let far = 16;
        for (const [id, points] of routes) points.slice(1).forEach((b, n) => { const a = points[n]; const [dx, dy] = [b[0] - a[0], b[1] - a[1]]; const k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); const d = Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy); if (d < far) { far = d; best = id; } });
        act("on", best);
        // The empty page is pushed aside by finger.
        held.current = { pan: event.clientX, left: scroll.current.scrollLeft };
        return true;
      }
      const again = held.current?.id === node.id && Date.now() - held.current.at < 400;
      held.current = { id: node.id, dx: node.x - x, dy: node.y - y, x, y, far: false, at: Date.now() };
      act("on", node.id);
      setFrozen(view);
      if (again) onWrite();
      return true;
    }
    const grip = held.current;
    if (!grip) return true;
    if (grip.left !== undefined) { if (kind === "move") scroll.current.scrollLeft = grip.left - event.clientX + grip.pan; else held.current = null; return true; }
    if (kind === "move") {
      if (!grip.far && Math.hypot(x - grip.x, y - grip.y) < 7) return true;
      grip.far = true;
      act("move", { id: grip.id, x: x + grip.dx, y: y + grip.dy });
    } else setFrozen(null);
    return true;
  };
  const key = (one) => (event) => {
    const step = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[event.key];
    if (step) act("move", { id: one.id, x: one.x + step[0], y: one.y + step[1] });
    else if (event.key === "Enter") { if (from) onJoin(one.id); else { act("on", one.id); onWrite(); } } else if (event.key === " ") act("on", one.id);
    else if (event.key === "Delete") { act("on", one.id); act("drop"); } else if (event.key === "+" || event.key === "Insert") { act("on", one.id); onAdd?.(); } else return;
    event.preventDefault();
  };
  return (
    <div ref={scroll} className="lab-scroll" dir="ltr">
    <Canvas width={view.w} height={view.h} label={label} className="lab-graph" style={{ minWidth: Math.min(1400, view.w * (flow ? 0.5 : 0.7)) }} role="group" onPoint={watching ? undefined : onPoint}>
      <defs><marker id="lab-tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0L10,5L0,10Z" fill="#475569" /></marker></defs>
      <g transform={`translate(${-view.x} ${-view.y})`}>
        {!flow && nodes.filter((one) => byId.has(one.up)).map((one) => {
          const up = byId.get(one.up);
          const [p, q] = [size.get(up.id), size.get(one.id)];
          const side = one.x < up.x ? -1 : 1;
          const a = way === "down" ? [up.x, up.y + p.h / 2] : [up.x + side * p.w / 2, up.y];
          const b = way === "down" ? [one.x, one.y - q.h / 2] : [one.x - side * q.w / 2, one.y];
          const [mx, my] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
          const off = up.up && way !== "down" ? side * 7 : 0;
          return <g key={one.id}><path d={way === "down" ? `M${a}C${a[0]},${my} ${b[0]},${my} ${b}` : `M${a}C${mx},${a[1]} ${mx},${b[1]} ${b}`} fill="none" stroke={one.c} strokeWidth={up.up ? 3 : 4.5} strokeLinecap="round" />{one.label && <Tag x={mx + off} y={my + (way === "down" ? 5 : 0)} text={one.label} />}</g>;
        })}
        {links.map((one) => {
          const points = routes.get(one.id);
          const on = s.on === one.id;
          const [a, b] = points;
          const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          // Beside a box that asks, the answer stands at its way out.
          const away = flow ? Math.min(far / 2, one.text.length * 4 + 20) : far / 2;
          const upright = flow && Math.abs(a[0] - b[0]) < 2;
          const middle = points[Math.floor(points.length / 2)];
          const at = !flow && points.length > 2 ? middle : upright ? [a[0], a[1] + Math.sign(b[1] - a[1]) * Math.min(19, far / 2)] : [a[0] + ((b[0] - a[0]) * away) / far, a[1] + ((b[1] - a[1]) * away) / far];
          return <g key={one.id}><path d={pathOf(points)} fill="none" stroke={on ? "#0f172a" : "#64748b"} strokeWidth={on ? 4.5 : 2.5} strokeDasharray={flow ? undefined : "8 6"} markerEnd="url(#lab-tip)" />{one.text && <Tag x={at[0]} y={at[1]} text={one.text} on={on} />}</g>;
        })}
        {nodes.map((one) => {
          const z = size.get(one.id);
          const main = !flow && !one.up;
          const on = s.on === one.id || from === one.id;
          const live = now === one.id;
          const fill = live ? "#0f172a" : main ? one.c : soft(one.c, 0.13);
          return (
            <g key={one.id} transform={`translate(${one.x} ${one.y})`} className="lab-node" role="button" tabIndex={watching ? undefined : 0} aria-pressed={s.on === one.id} aria-label={one.text || unnamed} onKeyDown={watching ? undefined : key(one)}>
              {on && <path d={outline(one.shape, z.w + (one.shape === "ask" ? 24 : 12), z.h + 12)} fill="none" stroke="#0f172a" strokeWidth="2.5" strokeDasharray={from === one.id ? "6 5" : undefined} />}
              <path d={outline(one.shape, z.w, z.h)} fill={fill} stroke={one.c} strokeWidth="2.5" />
              {z.text.map((line, n) => <text key={n} y={(n - (z.text.length - 1) / 2) * z.size * 1.22 + z.size * 0.35} fontSize={z.size} textAnchor="middle" className={main || live ? "lab-onfill" : undefined} opacity={one.text ? 1 : 0.55}>{one.text ? line : unnamed}</text>)}
            </g>
          );
        })}
        {!flow && nodes.filter((one) => one.up && kidsOf(s.nodes, one.id).length).map((one) => {
          const [x, y] = badge(one);
          return <g key={one.id} transform={`translate(${x} ${y})`} className="lab-badge"><title>{closed}</title><circle r="11" fill={one.shut ? one.c : "#fff"} stroke={one.c} strokeWidth="2.5" />{one.shut ? <text y="4.5" fontSize="13" textAnchor="middle" className="lab-onfill">{kidsOf(s.nodes, one.id).length}</text> : <line x1="-4.5" x2="4.5" stroke={one.c} strokeWidth="2.5" />}</g>;
        })}
      </g>
    </Canvas>
    </div>
  );
}
