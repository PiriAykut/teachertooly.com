/* eslint-disable react/prop-types */
// The foods of the digestion tool, drawn around (0, 0).
export function Food({ kind, k = 1 }) {
  const draw = {
    bread: <><path d="M-22 -8C-30 -22 -14 -26 0 -26S30 -22 22 -8V18H-22Z" fill="#f4d19b" stroke="#a8672a" strokeWidth="5" /><path d="M-10 -8v0M6 -12v0M10 4v0M-6 8v0" stroke="#d8a765" strokeWidth="5" /></>,
    chicken: <><path d="M12 10L26 24" stroke="#fff7ea" strokeWidth="8" /><circle cx="28" cy="22" r="5" fill="#fff7ea" /><circle cx="23" cy="27" r="5" fill="#fff7ea" /><path d="M14 12C4 22 -20 14 -24 -4C-26 -22 -4 -28 8 -18C18 -10 22 2 14 12Z" fill="#c97a34" stroke="#7d4216" strokeWidth="3" /><path d="M-14 -8q4 -10 14 -9" stroke="#f0b87a" strokeWidth="4" fill="none" /></>,
    cheese: <><path d="M-26 6L20 -18L26 -4V18H-26Z" fill="#fcd34d" stroke="#b7791f" strokeWidth="3" /><path d="M-26 6L26 -2" stroke="#b7791f" strokeWidth="2" /><circle cx="-8" cy="10" r="4" fill="#e0a72a" /><circle cx="12" cy="8" r="5" fill="#e0a72a" /></>,
    beans: <>{[[-12, -4, 20], [10, -8, -30], [0, 12, 70]].map(([x, y, turn]) => <path key={x} d="M-12 -4C-10 -12 10 -12 12 -4C14 6 6 8 2 3C-2 8 -14 6 -12 -4Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill="#f7ead2" stroke="#a98757" strokeWidth="2.4" />)}</>,
    apple: <><path d="M0 -12C-12 -22 -26 -12 -24 4C-22 20 -8 28 0 22C8 28 22 20 24 4C26 -12 12 -22 0 -12Z" fill="#e5484d" stroke="#8f1d22" strokeWidth="3" /><path d="M0 -12q0 -10 6 -14" fill="none" stroke="#6b4632" strokeWidth="4" /><path d="M4 -18q10 -10 18 -2q-10 8 -18 2z" fill="#4d9a4b" /><path d="M-15 -4q2 -8 8 -8" stroke="#fff" strokeWidth="4" fill="none" opacity=".7" /></>,
  };
  return <g transform={`scale(${k})`} strokeLinecap="round" strokeLinejoin="round">{draw[kind]}</g>;
}
