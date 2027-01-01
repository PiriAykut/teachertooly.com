// Boxes and the lines between them: a mind map (a tree by `up`, with further links) and a
// flowchart (links only). One set of contents and changes for both.
//   node: { id, x, y (middle), text, c, shape, up: id or null, label (on the line to `up`), shut }
//   link: { id, a, b, text }
import { clamp, isColor, isId, isList, isNum, isText, makeId, uniqueIds } from "./sound.js";

export const SHAPES = ["round", "box", "end", "ask", "data"];
export const MOST = 80;
const wrap = (text, wide) => {
  const out = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    if (line && line.length + word.length + 1 > wide) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    while (line.length > wide) { out.push(line.slice(0, wide)); line = line.slice(wide); }
  }
  if (line || !out.length) out.push(line);
  return out;
};
export function sizeOf(node, main = false) {
  const text = wrap(node.text, node.shape === "ask" ? 16 : 20);
  const size = main ? 20 : 16;
  const wide = Math.max(...text.map((line) => line.length)) * size * 0.58;
  const high = text.length * size * 1.22;
  if (node.shape === "ask") return { text, size, w: Math.max(150, wide * 1.35 + 60), h: Math.max(84, high * 1.5 + 44) };
  return { text, size, w: Math.max(node.shape === "round" ? 84 : 130, wide + (node.shape === "data" ? 62 : 36)), h: Math.max(44, high + 22) };
}
export const kidsOf = (nodes, id) => nodes.filter((one) => one.up === id);
// Who is out of sight: everything under a closed branch.
export function hiddenOf(nodes) {
  const byId = new Map(nodes.map((one) => [one.id, one]));
  return new Set(nodes.filter((one) => { for (let up = byId.get(one.up); up; up = byId.get(up.up)) if (up.shut) return true; return false; }).map((one) => one.id));
}
export function under(nodes, id) {
  const out = new Set([id]);
  for (const one of out) for (const kid of kidsOf(nodes, one)) out.add(kid.id);
  return out;
}

// --- Arranging ------------------------------------------------------------
export function arrangeTree(nodes, way = "both") {
  const place = new Map();
  const size = new Map(nodes.map((one) => [one.id, sizeOf(one, !one.up)]));
  const down = way === "down";
  const gap = down ? 22 : 16;
  const open = (id) => (nodes.find((one) => one.id === id).shut ? [] : kidsOf(nodes, id));
  const across = (id) => (down ? size.get(id).w : size.get(id).h);
  const span = (id) => { const kids = open(id); return Math.max(across(id), kids.reduce((sum, one) => sum + span(one.id) + gap, -gap)); };
  const grow = (kids, from, side, parent) => {
    // The line between has room for the words written on it.
    const label = Math.max(0, ...kids.map((one) => one.label.length));
    const far = down ? 54 + (label ? 16 : 0) : Math.max(52, label * 8 + 46);
    let at = from - (kids.reduce((sum, one) => sum + span(one.id) + gap, 0) - gap) / 2;
    for (const one of kids) {
      const room = span(one.id);
      const mine = size.get(one.id);
      const base = place.get(parent);
      const p = down ? { x: at + room / 2, y: base.y + size.get(parent).h / 2 + far + mine.h / 2 } : { x: base.x + side * (size.get(parent).w / 2 + far + mine.w / 2), y: at + room / 2 };
      place.set(one.id, p);
      grow(open(one.id), down ? p.x : p.y, side, one.id);
      at += room + gap;
    }
  };
  let top = 0;
  for (const root of nodes.filter((one) => !one.up)) {
    const kids = open(root.id);
    let split = kids.length;
    if (way === "both" && kids.length > 1) {
      // As many on each side as make the two sides equally high; the order goes round the middle.
      const sizes = kids.map((one) => span(one.id) + gap);
      const all = sizes.reduce((a, b) => a + b, 0);
      let sum = 0;
      let best = Infinity;
      sizes.forEach((one, n) => { sum += one; if (Math.abs(all - 2 * sum) < best - 1e-6) { best = Math.abs(all - 2 * sum); split = n + 1; } });
    }
    const sides = [kids.slice(0, split), kids.slice(split).reverse()];
    const room = down ? size.get(root.id).h : Math.max(size.get(root.id).h, ...sides.map((list) => list.reduce((sum, one) => sum + span(one.id) + gap, -gap)));
    place.set(root.id, { x: 0, y: top + room / 2 });
    grow(sides[0], down ? 0 : top + room / 2, 1, root.id);
    grow(sides[1], top + room / 2, -1, root.id);
    const mine = under(nodes, root.id);
    top = Math.max(...[...place].filter(([id]) => mine.has(id)).map(([id, p]) => p.y + size.get(id).h / 2)) + 40;
  }
  return nodes.map((one) => { const p = place.get(one.id); return p ? { ...one, x: Math.round(p.x), y: Math.round(p.y) } : one; });
}

export function arrangeFlow(nodes, links) {
  const outs = (id) => links.filter((one) => one.a === id && one.b !== id);
  const into = new Set(links.filter((one) => one.a !== one.b).map((one) => one.b));
  const starts = [...nodes.filter((one) => !into.has(one.id)), ...nodes];
  // Arrows that lead back (a loop) do not push what they lead to further down.
  const state = new Map();
  const back = new Set();
  const order = [];
  const walk = (id) => {
    state.set(id, 1);
    for (const link of outs(id)) { if (state.get(link.b) === 1) back.add(link.id); else if (!state.has(link.b)) walk(link.b); }
    state.set(id, 2);
    order.unshift(id);
  };
  starts.forEach((one) => { if (!state.has(one.id)) walk(one.id); });
  const row = new Map(nodes.map((one) => [one.id, 0]));
  for (const id of order) for (const link of outs(id)) if (!back.has(link.id)) row.set(link.b, Math.max(row.get(link.b), row.get(id) + 1));
  const col = new Map();
  const full = new Set();
  const put = (id, want) => {
    let c = want;
    while (full.has(`${row.get(id)}:${c}`)) c += 1;
    full.add(`${row.get(id)}:${c}`);
    col.set(id, c);
    outs(id).filter((link) => !back.has(link.id)).forEach((link, n) => { if (!col.has(link.b)) put(link.b, c + n); });
  };
  starts.forEach((one) => { if (!col.has(one.id)) put(one.id, col.size ? Math.max(...col.values()) + 1 : 0); });
  const size = new Map(nodes.map((one) => [one.id, sizeOf(one)]));
  const pile = (key, of, gap) => {
    const most = [];
    nodes.forEach((one) => { const n = key.get(one.id); most[n] = Math.max(most[n] ?? 0, of(size.get(one.id))); });
    let at = 0;
    return Array.from(most, (one = 0) => { const middle = at + one / 2; at += one + gap; return middle; });
  };
  const xs = pile(col, (one) => one.w, 70);
  const ys = pile(row, (one) => one.h, 46);
  return nodes.map((one) => ({ ...one, x: Math.round(xs[col.get(one.id)]), y: Math.round(ys[row.get(one.id)]) }));
}

// The corners an arrow of a flowchart goes through, and where its words stand.
export function route(a, b, nodes) {
  const [p, q] = [{ ...sizeOf(a), x: a.x, y: a.y }, { ...sizeOf(b), x: b.x, y: b.y }];
  const others = nodes.filter((one) => one.id !== a.id && one.id !== b.id).map((one) => { const s = sizeOf(one); return { l: one.x - s.w / 2 - 8, r: one.x + s.w / 2 + 8, t: one.y - s.h / 2 - 8, b: one.y + s.h / 2 + 8 }; });
  const top = q.y - q.h / 2;
  const bottom = p.y + p.h / 2;
  const free = (x, y1, y2) => !others.some((one) => x > one.l && x < one.r && Math.max(y1, y2) > one.t && Math.min(y1, y2) < one.b);
  const level = (y, x1, x2) => !others.some((one) => y > one.t && y < one.b && Math.max(x1, x2) > one.l && Math.min(x1, x2) < one.r);
  const side = Math.sign(q.x - p.x) || 1;
  const edge = p.x + side * (p.w / 2 - (a.shape === "data" ? 8 : 0));
  if (a.id === b.id) return [[p.x + p.w / 2, p.y], [p.x + p.w / 2 + 30, p.y], [p.x + p.w / 2 + 30, p.y - p.h / 2 - 22], [p.x, p.y - p.h / 2 - 22], [p.x, p.y - p.h / 2]];
  if (top >= bottom + 14) {
    if (Math.abs(p.x - q.x) < 3 && free(p.x, bottom, top)) return [[p.x, bottom], [q.x, top]];
    // A decision lets its second way out at the side.
    if (a.shape === "ask" && Math.abs(q.x - p.x) > p.w / 2 + 6 && free(q.x, p.y, top) && level(p.y, edge, q.x)) return [[edge, p.y], [q.x, p.y], [q.x, top]];
    for (const middle of [top - 20, bottom + 20]) if (free(p.x, bottom, middle) && level(middle, p.x, q.x) && free(q.x, middle, top)) return [[p.x, bottom], [p.x, middle], [q.x, middle], [q.x, top]];
  } else if (Math.abs(p.y - q.y) < (p.h + q.h) / 2 && Math.abs(q.x - p.x) > (p.w + q.w) / 2 + 10) {
    const end = q.x - side * (q.w / 2 - (b.shape === "data" ? 8 : 0));
    const half = (edge + end) / 2;
    return Math.abs(p.y - q.y) < 3 ? [[edge, p.y], [end, q.y]] : [[edge, p.y], [half, p.y], [half, q.y], [end, q.y]];
  }
  // Around what stands between, on the nearer side, and in from above.
  const over = top - 20;
  const [y1, y2] = [Math.min(p.y, over), Math.max(p.y, over)];
  const way = (s) => {
    let x = s > 0 ? Math.max(p.x + p.w / 2, top < p.y ? q.x + q.w / 2 : q.x) + 24 : Math.min(p.x - p.w / 2, top < p.y ? q.x - q.w / 2 : q.x) - 24;
    if (Math.abs(q.x - p.x) > (p.w + q.w) / 2) x = p.x + s * (p.w / 2 + 24);
    for (let n = 0; n < 40 && !free(x, y1, y2); n += 1) x += s * 14;
    // Nothing further out on this side: there it crosses nobody's way.
    const outer = !others.some((one) => (s > 0 ? one.r > p.x + p.w / 2 : one.l < p.x - p.w / 2) && y2 > one.t && y1 < one.b);
    return { x, cost: (outer ? -250 : 0) + Math.abs(x - p.x) + Math.abs(x - q.x) + (level(over, x, q.x) ? 0 : 400) + (level(p.y, x, p.x) ? 0 : 400) };
  };
  const [left, right] = [way(-1), way(1)];
  const best = left.cost <= right.cost ? left : right;
  return [[p.x + Math.sign(best.x - p.x) * (p.w / 2), p.y], [best.x, p.y], [best.x, over], [q.x, over], [q.x, top]];
}
// A free link between two ideas: straight, or in a bow over what stands between.
export function bow(a, b, nodes, size) {
  const cut = (p, q) => { const z = size.get(p.id); const [dx, dy] = [q.x - p.x, q.y - p.y]; const k = Math.min(1, 1 / Math.max(Math.abs(dx) / (z.w / 2 + 5), Math.abs(dy) / (z.h / 2 + 5), 1e-6)); return [p.x + dx * k, p.y + dy * k]; };
  const [from, to] = [cut(a, b), cut(b, a)];
  const between = nodes.filter((one) => one.id !== a.id && one.id !== b.id).map((one) => ({ one, z: size.get(one.id) }));
  const tied = a.up === b.id || b.up === a.id;
  const hit = ([x, y]) => between.some(({ one, z }) => Math.abs(x - one.x) < z.w / 2 + 6 && Math.abs(y - one.y) < z.h / 2 + 6);
  const line = (n, steps = 24) => [from[0] + ((to[0] - from[0]) * n) / steps, from[1] + ((to[1] - from[1]) * n) / steps];
  if (!tied && !Array.from({ length: 25 }, (_, n) => line(n)).some(hit)) return [from, to];
  const curve = (way, lift) => {
    const p = [a.x, a.y + way * (size.get(a.id).h / 2 + 4)];
    const q = [b.x, b.y + way * (size.get(b.id).h / 2 + 4)];
    const c = [(p[0] + q[0]) / 2, (way < 0 ? Math.min(p[1], q[1]) : Math.max(p[1], q[1])) + way * lift];
    return Array.from({ length: 21 }, (_, n) => { const t = n / 20; return [0, 1].map((k) => (1 - t) ** 2 * p[k] + 2 * t * (1 - t) * c[k] + t * t * q[k]); });
  };
  for (let lift = 60; lift <= 400; lift += 40) for (const way of [-1, 1]) { const points = curve(way, lift); if (!points.some(hit)) return points; }
  return curve(-1, 100);
}
// Corners made round.
export function pathOf(points, r = 9) {
  let d = `M${points[0]}`;
  for (let n = 1; n < points.length - 1; n += 1) {
    const [a, b, c] = [points[n - 1], points[n], points[n + 1]];
    const cut = (from) => { const far = Math.hypot(from[0] - b[0], from[1] - b[1]) || 1; const k = Math.min(r, far / 2) / far; return [b[0] + (from[0] - b[0]) * k, b[1] + (from[1] - b[1]) * k]; };
    d += `L${cut(a)}Q${b} ${cut(c)}`;
  }
  return `${d}L${points[points.length - 1]}`;
}

// --- Contents -------------------------------------------------------------
export const newNode = (more = {}) => ({ id: makeId(), x: 0, y: 0, text: "", c: "#2563eb", shape: "round", up: null, label: "", shut: false, ...more });
export function checkGraph(s) {
  if (!isText(s.title, 120) || !isList(s.nodes, MOST, (one) => isId(one.id) && isNum(one.x, -9000, 9000) && isNum(one.y, -9000, 9000) && isText(one.text, 120) && isColor(one.c) && SHAPES.includes(one.shape) && (one.up === null || isId(one.up)) && isText(one.label, 40) && typeof one.shut === "boolean") || !uniqueIds(s.nodes)) return false;
  const byId = new Map(s.nodes.map((one) => [one.id, one]));
  for (const one of s.nodes) {
    let steps = 0;
    for (let up = one.up; up; up = byId.get(up).up) { if (!byId.has(up) || (steps += 1) > MOST) return false; }
  }
  return isList(s.links, 160, (one) => isId(one.id) && byId.has(one.a) && byId.has(one.b) && isText(one.text, 40)) && uniqueIds(s.links)
    && (s.on === null || byId.has(s.on) || s.links.some((one) => one.id === s.on));
}
const near = (nodes, x, y) => { const at = { x, y }; while (nodes.some((one) => Math.abs(one.x - at.x) < 60 && Math.abs(one.y - at.y) < 44)) at.y += 62; return at; };

// `tidy(s)` puts everything in its place; it runs after changes while `auto` is on.
export function reduceGraph(s, action, value, tidy) {
  const settle = (next) => (next.auto ? tidy(next) : next);
  const node = s.nodes.find((one) => one.id === s.on);
  const link = s.links.find((one) => one.id === s.on);
  const put = (change) => ({ ...s, nodes: s.nodes.map((one) => (one === node ? { ...one, ...change } : one)) });
  switch (action) {
    case "on": return value === s.on || !(value === null || s.nodes.some((one) => one.id === value) || s.links.some((one) => one.id === value)) ? s : { ...s, on: value };
    case "title": return isText(value, 120) ? { ...s, title: value } : s;
    case "add": {
      if (s.nodes.length >= MOST) return s;
      const from = node ?? s.nodes[s.nodes.length - 1];
      const one = newNode({ shape: value?.shape ?? "round", c: value?.c ?? "#2563eb", ...near(s.nodes, from?.x ?? 0, from ? from.y + 90 : 0) });
      // In a flowchart the next box follows on the chosen one.
      let links = s.links;
      if (value?.follow && node && s.links.length < 159) {
        // Between a step and the only one after it, the new box is put in the way.
        const outs = s.links.filter((item) => item.a === node.id);
        const after = node.shape !== "ask" && value.shape !== "end" && outs.length === 1 ? outs[0] : null;
        links = [...(after ? s.links.map((item) => (item === after ? { ...item, a: one.id } : item)) : s.links), { id: makeId(), a: node.id, b: one.id, text: "" }];
      }
      return settle({ ...s, nodes: [...s.nodes, one], links, on: one.id });
    }
    case "child": case "sibling": {
      const up = action === "child" ? node ?? s.nodes[0] : s.nodes.find((one) => one.id === node?.up);
      if (!up || s.nodes.length >= MOST) return s;
      const colors = value?.colors ?? [];
      const one = newNode({ up: up.id, c: up.up || !colors.length ? up.c : colors[kidsOf(s.nodes, up.id).length % colors.length], ...near(s.nodes, up.x + 190, up.y) });
      const at = action === "sibling" ? s.nodes.indexOf(node) + 1 : s.nodes.length;
      const nodes = [...s.nodes.slice(0, at), one, ...s.nodes.slice(at)].map((item) => (item.id === up.id ? { ...item, shut: false } : item));
      return settle({ ...s, nodes, on: one.id });
    }
    case "text": return !isText(value, 120) ? s : node ? settle(put({ text: value })) : link ? { ...s, links: s.links.map((one) => (one === link ? { ...one, text: value.slice(0, 40) } : one)) } : s;
    case "label": return node?.up && isText(value, 40) ? settle(put({ label: value })) : s;
    case "color": {
      if (!node || !isColor(value)) return s;
      // A branch has one colour, down to its twigs.
      const all = under(s.nodes, node.id);
      return { ...s, nodes: s.nodes.map((one) => (one === node || (node.up && all.has(one.id)) ? { ...one, c: value } : one)) };
    }
    case "shape": return node && SHAPES.includes(value) ? settle(put({ shape: value })) : s;
    case "move": {
      const moved = s.nodes.find((one) => one.id === value?.id);
      if (!moved || ![value.x, value.y].every(Number.isFinite)) return s;
      const [x, y] = [Math.round(clamp(value.x, -9000, 9000)), Math.round(clamp(value.y, -9000, 9000))];
      if (x === moved.x && y === moved.y) return s;
      // What hangs on it comes along.
      const all = under(s.nodes, moved.id);
      return { ...s, auto: false, nodes: s.nodes.map((one) => (all.has(one.id) ? { ...one, x: clamp(one.x + x - moved.x, -9000, 9000), y: clamp(one.y + y - moved.y, -9000, 9000) } : one)) };
    }
    case "link": {
      const ok = value && value.a !== value.b && [value.a, value.b].every((id) => s.nodes.some((one) => one.id === id)) && s.links.length < 160 && !s.links.some((one) => one.a === value.a && one.b === value.b);
      if (!ok) return s;
      const one = { id: makeId(), a: value.a, b: value.b, text: "" };
      return settle({ ...s, links: [...s.links, one], on: one.id });
    }
    case "turn": return link && !s.links.some((one) => one.a === link.b && one.b === link.a) ? settle({ ...s, links: s.links.map((one) => (one === link ? { ...one, a: link.b, b: link.a } : one)) }) : s;
    case "drop": {
      if (link) return settle({ ...s, links: s.links.filter((one) => one !== link), on: null });
      if (!node) return s;
      const gone = under(s.nodes, node.id);
      return settle({ ...s, nodes: s.nodes.filter((one) => !gone.has(one.id)), links: s.links.filter((one) => !gone.has(one.a) && !gone.has(one.b)), on: node.up });
    }
    case "shut": {
      const id = value ?? s.on;
      if (!kidsOf(s.nodes, id).length) return s;
      const nodes = s.nodes.map((one) => (one.id === id ? { ...one, shut: !one.shut } : one));
      return settle({ ...s, nodes, on: id });
    }
    case "shutAll": return settle({ ...s, on: null, nodes: s.nodes.map((one) => ({ ...one, shut: kidsOf(s.nodes, one.id).length > 0 })) });
    case "openAll": return s.nodes.some((one) => one.shut) ? settle({ ...s, nodes: s.nodes.map((one) => ({ ...one, shut: false })) }) : s;
    case "auto": return value ? tidy({ ...s, auto: true }) : { ...s, auto: false };
    case "tidy": return tidy(s);
    case "clear": return { ...s, title: "", nodes: [], links: [], on: null };
    default: return null;
  }
}
// The drawing's edges, never smaller than a good empty page.
export function edges(nodes, routes = [], least = { w: 760, h: 420 }, pad = 26) {
  if (!nodes.length) return { x: 0, y: 0, ...least };
  const size = nodes.map((one) => ({ ...sizeOf(one, !one.up), x: one.x, y: one.y }));
  const [xs, ys] = [0, 1].map((n) => routes.flat().map((p) => p[n]));
  const x1 = Math.min(...size.map((one) => one.x - one.w / 2), ...xs) - pad;
  const x2 = Math.max(...size.map((one) => one.x + one.w / 2), ...xs) + pad;
  const y1 = Math.min(...size.map((one) => one.y - one.h / 2), ...ys) - pad;
  const y2 = Math.max(...size.map((one) => one.y + one.h / 2), ...ys) + pad;
  const [w, h] = [Math.max(least.w, x2 - x1), Math.max(least.h, y2 - y1)];
  return { x: (x1 + x2 - w) / 2, y: (y1 + y2 - h) / 2, w, h };
}
