/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useRef, useState } from "react";
import { PiCheckBold, PiImageBold, PiTrashBold } from "react-icons/pi";
import { IconButton, pickPicture, SearchChoice, useKitWords } from "../../kit/ui";
import { useWords } from "../../kit/useTool";

// Calm colours that stay apart on white and on a projector; each has a name for who cannot see it.
export const COLORS = ["#2563eb", "#dc2626", "#059669", "#d97706", "#7c3aed", "#0e7490", "#be185d", "#475569"];
const names = {
  color: ["Renk", "Colour"],
  c0: ["Mavi", "Blue"], c1: ["Kırmızı", "Red"], c2: ["Yeşil", "Green"], c3: ["Turuncu", "Orange"],
  c4: ["Mor", "Purple"], c5: ["Petrol Mavisi", "Teal"], c6: ["Pembe", "Pink"], c7: ["Gri", "Grey"],
};
// The same colour, light: behind dark text.
export const soft = (hex, part = 0.14) => {
  const n = parseInt(hex.slice(1), 16);
  return `#${[n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(255 - (255 - v) * part).toString(16).padStart(2, "0")).join("")}`;
};

export function Swatches({ value, onChange, label }) {
  const w = useWords(names);
  return (
    <div className="kit-field" role="group" aria-label={label ?? w("color")}>
      <span className="kit-label" aria-hidden="true">{label ?? w("color")}</span>
      <span className="lab-swatches">
        {COLORS.map((color, n) => (
          <button key={color} type="button" aria-label={w(`c${n}`)} title={w(`c${n}`)} aria-pressed={value === color} style={{ "--swatch": color }} onClick={() => onChange(color)}>
            {value === color && <PiCheckBold aria-hidden="true" />}
          </button>
        ))}
      </span>
    </div>
  );
}

// What a tap on the drawing does: pictures with their names under them, in a row that wraps.
export function Palette({ label, value, options, onChange }) {
  return (
    <div className="lab-palette" role="group" aria-label={label}>
      {options.map(({ id, label: text, Icon }) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}><Icon aria-hidden="true" /><span>{text}</span></button>
      ))}
    </div>
  );
}

// A choice the tool offers, always as a list: for the ones that are seldom needed.
export function Pick({ tool, id }) {
  const item = tool.controls.find((one) => one.id === id);
  if (!item) return null;
  if (item.search) return <SearchChoice className="lab-pick" label={item.label} value={item.value} options={item.options} onChange={(value) => tool.act(id, value)} />;
  return (
    <label className="lab-pick">
      <span className="kit-label">{item.label}</span>
      <select className="tool-input" value={item.value} onChange={(event) => tool.act(id, item.options.find((one) => String(one.id) === event.target.value)?.id)}>
        {item.options.map((one) => <option key={one.id} value={one.id}>{one.label}</option>)}
      </select>
    </label>
  );
}

export function PicField({ value, onChange, side = 600, label }) {
  const k = useKitWords();
  return (
    <span className="lab-picfield">
      {value && <img src={value} alt="" />}
      <button type="button" className="chip" onClick={() => pickPicture(k, onChange, side)}><PiImageBold aria-hidden="true" />{label ?? k("image")}</button>
      {value && <IconButton Icon={PiTrashBold} label={k("remove")} onClick={() => onChange(null)} />}
    </span>
  );
}

// Words cut into lines of a drawing; the last line says when there was more.
export function lines(text, wide, most = 3) {
  const out = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    let rest = word;
    if (line && `${line} ${rest}`.length <= wide) {
      line = `${line} ${rest}`;
      continue;
    }
    if (line) out.push(line);
    while (rest.length > wide) {
      out.push(`${rest.slice(0, wide - 1)}-`);
      rest = rest.slice(wide - 1);
    }
    line = rest;
  }
  if (line) out.push(line);
  if (out.length > most) return [...out.slice(0, most - 1), `${out[most - 1].slice(0, Math.max(1, wide - 1))}…`];
  return out;
}
export function Lines({ text, x = 0, y = 0, wide = 16, most = 3, size = 16, leading = 1.18, ...rest }) {
  const list = Array.isArray(text) ? text : lines(text, wide, most);
  return (
    <text x={x} y={y} fontSize={size} textAnchor="middle" {...rest}>
      {list.map((line, n) => <tspan key={n} x={x} y={y + (n - (list.length - 1) / 2) * size * leading + size * 0.35}>{line}</tspan>)}
    </text>
  );
}

// Cards of the page carried to a place by finger or mouse; or tapped (or Enter) and then the
// place tapped. Places are elements with data-drop="name". `onDrop(card, place, point)`. `onTap`
// (what is in hand, the card tapped) may take a tap on a second card for itself: then true.
export function useCarry(onDrop, off = false, onTap = null) {
  const [picked, setPicked] = useState(null);
  const [moving, setMoving] = useState(null);
  const held = useRef(null);
  const placeAt = (event, self) => {
    for (const element of document.elementsFromPoint(event.clientX, event.clientY)) {
      if (self.contains(element)) continue;
      const place = element.closest("[data-drop]");
      if (place && !self.contains(place)) return place;
    }
    return null;
  };
  const tap = (id) => {
    if (picked !== null && picked !== id && onTap?.(picked, id)) setPicked(null);
    else setPicked(picked === id ? null : id);
  };
  const end = (event, dropped) => {
    const from = held.current;
    held.current = null;
    setMoving(null);
    if (!from) return;
    from.element.style.translate = "";
    if (!dropped) return;
    if (!from.far) {
      tap(from.id);
      return;
    }
    setPicked(null);
    const place = placeAt(event, from.element);
    if (place) {
      const box = place.getBoundingClientRect();
      onDrop(from.id, place.dataset.drop, { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height });
    }
  };
  const card = (id) => (off ? {} : {
    "data-carry": moving === id ? "" : undefined,
    "aria-pressed": picked === id,
    onPointerDown: (event) => {
      if (event.button > 0 || !event.isPrimary) return;
      const element = event.currentTarget;
      element.setPointerCapture(event.pointerId);
      const box = element.getBoundingClientRect();
      held.current = { id, element, x: event.clientX, y: event.clientY, scale: box.width / element.offsetWidth || 1, far: false };
    },
    onPointerMove: (event) => {
      const from = held.current;
      if (!from || from.id !== id) return;
      const x = event.clientX - from.x;
      const y = event.clientY - from.y;
      if (!from.far && Math.hypot(x, y) < 7) return;
      if (!from.far) {
        from.far = true;
        setMoving(id);
      }
      from.element.style.translate = `${x / from.scale}px ${y / from.scale}px`;
    },
    onPointerUp: (event) => end(event, true),
    onPointerCancel: (event) => end(event, false),
    onKeyDown: (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        tap(id);
      } else if (event.key === "Escape") setPicked(null);
    },
  });
  const drop = (name) => ({
    "data-drop": name,
    ...(off ? {} : {
      "data-open": picked !== null ? "" : undefined,
      onClick: (event) => {
        if (picked === null || event.target.closest("[data-card]")) return;
        onDrop(picked, name, null);
        setPicked(null);
      },
      ...(picked !== null ? {
        tabIndex: 0,
        role: "button",
        onKeyDown: (event) => {
          if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
          event.preventDefault();
          onDrop(picked, name, null);
          setPicked(null);
        },
      } : {}),
    }),
  });
  return { picked, setPicked, moving, card, drop };
}

// What a check has found, in words and a number.
export function Result({ checked, locale, good, more }) {
  const list = Object.values(checked);
  const right = list.filter(Boolean).length;
  const n = new Intl.NumberFormat(locale);
  return <p className="lab-verdict" role="status" data-good={right === list.length ? "" : undefined} data-bad={right < list.length ? "" : undefined}><b>{n.format(right)} / {n.format(list.length)}</b> {right === list.length ? good : more}</p>;
}
export const isMarks = (v) => v === null || (typeof v === "object" && Object.entries(v).length <= 80 && Object.entries(v).every(([id, one]) => /^[\w-]{1,24}$/.test(id) && typeof one === "boolean"));
