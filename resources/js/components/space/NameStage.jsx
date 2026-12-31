import PropTypes from "prop-types";
import { useMemo, useState } from "react";
import { useTheme } from "../../theme";
import { reelOf, wheelOf } from "../../utils/names";

// Both ways of drawing move in one single run, from the start to the end of the countdown, so
// nothing stops or jumps as the seconds pass. A device that joins halfway starts from there.
const useRun = (at, ends, now) => {
  const [run] = useState(() => ({ animationDuration: `${ends - at}ms`, animationDelay: `${at - now}ms` }));
  return run;
};
const runShape = { at: PropTypes.number.isRequired, ends: PropTypes.number.isRequired, now: PropTypes.number.isRequired };

function Turning({ at, ends, now, angle, children }) {
  return <div className="wheel-turn" style={{ "--to": `${angle}deg`, ...useRun(at, ends, now) }}>{children}</div>;
}
Turning.propTypes = { ...runShape, angle: PropTypes.number.isRequired, children: PropTypes.node.isRequired };

/** The names on a wheel; the one at the pointer, on the right, is picked. */
export function NameWheel({ names, prize, seconds, running, at, ends, now, children }) {
  const theme = useTheme();
  const palette = [[theme.main, "#ffffff"], [theme.accent, theme.ink], [theme.dark, "#ffffff"], [theme.scale[100], theme.dark], ["#64748b", "#ffffff"]];
  const { slices, rest, turns } = wheelOf(names, prize, seconds, at);
  const wheel = (
    <svg viewBox="-104 -104 208 208" aria-hidden="true">
      {slices.map(({ path, turn, text, size, color }, index) => (
        <g key={index} transform={`rotate(${turn})`}>
          {path ? <path d={path} fill={palette[color][0]} /> : <circle r="100" fill={palette[color][0]} />}
          <text x="83" textAnchor="end" dominantBaseline="central" fontSize={size} fill={palette[color][1]}>{text}</text>
        </g>
      ))}
      <circle className="wheel-rim" r="101" />
    </svg>
  );
  return (
    <div className="name-wheel">
      {running
        ? <Turning key={`turn-${at}`} at={at} ends={ends} now={now} angle={turns * 360 + rest}>{wheel}</Turning>
        : <div className="wheel-turn" style={{ transform: `rotate(${rest}deg)` }}>{wheel}</div>}
      <svg className="wheel-pointer" viewBox="0 0 40 30" aria-hidden="true"><path d="M2 15 24 3a14 14 0 1 1 0 24Z" /></svg>
      {children}
    </div>
  );
}
NameWheel.propTypes = { ...runShape, names: PropTypes.arrayOf(PropTypes.string).isRequired, prize: PropTypes.number.isRequired, seconds: PropTypes.number.isRequired, running: PropTypes.bool.isRequired, children: PropTypes.node };

function Strip({ at, ends, now, items }) {
  return <ul className="reel-strip" style={{ "--steps": items.length - 3, ...useRun(at, ends, now) }}><Names items={items} /></ul>;
}
Strip.propTypes = { ...runShape, items: PropTypes.arrayOf(PropTypes.string).isRequired };

const Names = ({ items }) => items.map((name, index) => <li key={index} style={{ "--chars": Math.max(4, name.length) }}><span>{name}</span></li>);

/** Names running past one after the other, for a class of any size. */
export function NameReel({ names, prize, seconds, running, winner, at, ends, now }) {
  const list = names.join("\n");
  const items = useMemo(() => reelOf(list.split("\n"), prize, seconds), [list, prize, seconds]);
  const still = winner ? items.slice(-3) : [names[0] ?? "", "?", names[1] ?? ""];
  return (
    <div className="name-reel" data-won={!!winner} aria-hidden="true">
      {running
        ? <Strip key={at} at={at} ends={ends} now={now} items={items} />
        : <ul key={at} className="reel-strip"><Names items={still} /></ul>}
    </div>
  );
}
NameReel.propTypes = { ...runShape, names: PropTypes.arrayOf(PropTypes.string).isRequired, prize: PropTypes.number.isRequired, seconds: PropTypes.number.isRequired, running: PropTypes.bool.isRequired, winner: PropTypes.string };
