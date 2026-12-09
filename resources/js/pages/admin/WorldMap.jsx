/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import Loader from "./Loader";

// Where the visitors are: the world, each country darker the more it was used. Rows are the
// API's countries ({ country_code, guest, member }). The drawing itself is a file of its own
// and is fetched only when a map is shown. Pointing at (or tabbing to) a country reads out
// its numbers; the card's "Table" button gives the same as a list.
export default function WorldMap({ rows, w, number, region }) {
  const [shapes, setShapes] = useState(null);
  const [over, setOver] = useState(null);
  useEffect(() => {
    let gone = false;
    import("./worldMap.data").then((data) => { if (!gone) setShapes(data); });
    return () => { gone = true; };
  }, []);
  if (!shapes) return <Loader />;

  const counts = new Map(rows.filter((row) => row.country_code).map((row) => [row.country_code, { guest: Number(row.guest), member: Number(row.member) }]));
  const total = (code) => (counts.has(code) ? counts.get(code).guest + counts.get(code).member : 0);
  const max = Math.max(1, ...[...counts.keys()].map(total));
  // A square-root scale, so the countries after the first are still told apart.
  const shade = (code) => (total(code) ? 0.18 + 0.82 * Math.sqrt(total(code) / max) : 0);
  const [width, height] = shapes.VIEW;
  const text = (code) => `${region(code)}: ${w("guest")} ${number(counts.get(code)?.guest ?? 0)} · ${w("member")} ${number(counts.get(code)?.member ?? 0)}`;
  // Countries with visits are drawn last, so their outline is never under a neighbour's.
  const codes = Object.keys(shapes.COUNTRIES).sort((a, b) => total(a) - total(b));

  return (
    <div className="an-map">
      <p className="an-readout" aria-live="polite">{over ? text(over) : w("mapHint")}</p>
      <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={w("map")} onPointerLeave={() => setOver(null)}>
        {codes.map((code) => {
          const known = !code.startsWith("x-");
          return (
            <path key={code} d={shapes.COUNTRIES[code]} data-used={total(code) > 0 ? "" : undefined} data-over={over === code ? "" : undefined}
              style={total(code) ? { fill: `rgb(var(--brand-600) / ${shade(code).toFixed(2)})` } : undefined}
              tabIndex={total(code) ? 0 : undefined} aria-label={total(code) ? text(code) : undefined}
              onPointerEnter={known ? () => setOver(code) : undefined} onFocus={known ? () => setOver(code) : undefined} onBlur={() => setOver(null)}>
              {known && <title>{text(code)}</title>}
            </path>
          );
        })}
      </svg>
      <p className="an-map-scale" aria-hidden="true"><span>{w("fewer")}</span><i /><span>{w("more")}</span></p>
    </div>
  );
}
