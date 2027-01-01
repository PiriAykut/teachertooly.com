// Melting and boiling points at normal pressure, °C.
export const substances = {
  water: { melt: 0, boil: 100, color: "#3b82f6" },
  alcohol: { melt: -114, boil: 78, color: "#a78bfa" },
  oxygen: { melt: -219, boil: -183, color: "#ef4444" },
  mercury: { melt: -39, boil: 357, color: "#94a3b8" },
  iron: { melt: 1538, boil: 2862, color: "#f97316" },
};
// Heat given so far, 0–100: the solid warms, melts, the liquid warms, boils, the gas warms.
export const STOPS = [0, 18, 38, 60, 84, 100];
export const phaseNames = ["solid", "melting", "liquid", "boiling", "gas"];
export function stateAt(id, heat) {
  const { melt, boil } = substances[id];
  const spare = Math.max(40, (boil - melt) * 0.4);
  const temps = [Math.max(-265, melt - spare), melt, melt, boil, boil, boil + spare];
  const part = Math.min(4, STOPS.findLastIndex((stop) => heat >= stop));
  const along = (heat - STOPS[part]) / (STOPS[part + 1] - STOPS[part]);
  return {
    phase: phaseNames[part], temp: temps[part] + (temps[part + 1] - temps[part]) * along,
    melted: part === 0 ? 0 : part === 1 ? along : 1, boiled: part < 3 ? 0 : part === 3 ? along : 1, temps,
  };
}

// --- Particles in a closed vessel: a picture of the kinetic model, not a measurement ---
export const BOX = { width: 320, height: 300, r: 9 };
const COLS = 11;
export const COUNT = 77;
const GAP = 19;
const siteOf = (n) => {
  const row = Math.floor(n / COLS);
  return { x: BOX.width / 2 - ((COLS - 1) * GAP) / 2 + (n % COLS) * GAP + (row % 2 ? GAP / 2 : 0) - GAP / 4, y: BOX.height - BOX.r - row * GAP * 0.87 };
};
export const makeParticles = () => Array.from({ length: COUNT }, (_, n) => {
  const site = siteOf(n);
  // The top and the edges melt first; the order of boiling has no pattern.
  return { ...site, vx: 0, vy: 0, site, melts: (COUNT - n - 0.5) / COUNT, boils: (((n * 37) % COUNT) + 0.5) / COUNT };
});
export function moveParticles(list, { heat, melted, boiled }, dt, random = Math.random) {
  const kick = 0.35 + heat / 100;
  for (const p of list) {
    p.phase = boiled > p.boils ? 2 : melted > p.melts ? 1 : 0;
    if (p.phase === 2) {
      // Free flight; the speed follows the temperature.
      const speed = Math.hypot(p.vx, p.vy) || 1;
      const wanted = 90 + heat * 1.1;
      const fix = 1 + (wanted / speed - 1) * Math.min(1, dt * 3);
      p.vx = p.vx * fix + (random() - 0.5) * 30;
      p.vy = p.vy * fix + (random() - 0.5) * 30;
      if (Math.abs(p.vy) + Math.abs(p.vx) < 5) p.vy = -60;
    } else if (p.phase === 1) {
      p.vx += (random() - 0.5) * 900 * kick * dt * 4;
      p.vy += 420 * dt + (random() - 0.5) * 600 * kick * dt * 4;
      p.vx *= 1 - Math.min(1, 2.2 * dt);
      p.vy *= 1 - Math.min(1, 2.2 * dt);
    } else {
      const shake = 260 * (0.3 + heat / 18);
      p.vx += (p.site.x - p.x) * 220 * dt + (random() - 0.5) * shake * dt * 8;
      p.vy += (p.site.y - p.y) * 220 * dt + (random() - 0.5) * shake * dt * 8;
      p.vx *= 1 - Math.min(1, 7 * dt);
      p.vy *= 1 - Math.min(1, 7 * dt);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  // Two particles are never in the same place.
  const near = BOX.r * 2;
  for (let a = 0; a < list.length; a += 1) for (let b = a + 1; b < list.length; b += 1) {
    const [p, q] = [list[a], list[b]];
    if (!p.phase && !q.phase) continue;
    const [dx, dy] = [q.x - p.x, q.y - p.y];
    const far = Math.hypot(dx, dy) || 0.01;
    if (far >= near) continue;
    const push = ((near - far) / far) * 0.4;
    const [mp, mq] = [p.phase ? 1 : 0.1, q.phase ? 1 : 0.1];
    p.x -= dx * push * mp; p.y -= dy * push * mp;
    q.x += dx * push * mq; q.y += dy * push * mq;
    const along = ((q.vx - p.vx) * dx + (q.vy - p.vy) * dy) / (far * far);
    if (along < 0) { p.vx += dx * along * mp; p.vy += dy * along * mp; q.vx -= dx * along * mq; q.vy -= dy * along * mq; }
  }
  for (const p of list) {
    if (p.x < BOX.r) { p.x = BOX.r; p.vx = Math.abs(p.vx); } else if (p.x > BOX.width - BOX.r) { p.x = BOX.width - BOX.r; p.vx = -Math.abs(p.vx); }
    if (p.y < BOX.r) { p.y = BOX.r; p.vy = Math.abs(p.vy); } else if (p.y > BOX.height - BOX.r) { p.y = BOX.height - BOX.r; p.vy = -Math.abs(p.vy) * (p.phase === 2 ? 1 : 0.2); }
  }
  return list;
}

// --- The same in space: a round jar, y upwards. Lengths are in the scene's units ---
export const JAR = { r: 1.1, high: 3.3 };
export const BALL = 0.27; // how near two particles of a liquid come
export const BALLS = 150;
// How the particles stand in the solid: ice is an open lattice of four neighbours each, iron is
// body-centred, the others are packed as close as can be.
const lattices = { water: "ice", iron: "body" };
function latticeOf(kind) {
  const list = [];
  const put = (x, y, z) => { if (y > -0.01) list.push([x, y, z]); };
  if (kind === "ice") {
    const d = BALL / 1.2;
    const [a, c] = [d * 1.633, d * 2.667];
    for (let i = -6; i <= 6; i += 1) for (let j = -6; j <= 6; j += 1) for (let k = 0; k < 5; k += 1) {
      for (const [u, v, h] of [[0, 0, 0], [0, 0, 0.375], [1, 1, 0.5], [1, 1, 0.875]]) put((i + j / 2 + u / 2) * a, (k + h) * c, (j + (v + 1) / 3) * a * 0.866);
    }
  } else if (kind === "body") {
    const a = BALL * 1.12;
    for (let i = -6; i <= 6; i += 1) for (let j = -6; j <= 6; j += 1) for (let k = 0; k < 14; k += 1) put((i + (k % 2) / 2) * a, (k * a) / 2, (j + (k % 2) / 2) * a);
  } else {
    const d = BALL * 1.03;
    for (let i = -8; i <= 8; i += 1) for (let j = -8; j <= 8; j += 1) for (let k = 0; k < 9; k += 1) put((i + (Math.abs(j) % 2) / 2 + (k % 3) / 2) * d, k * d * 0.8165, (j + (k % 3) / 3) * d * 0.866);
  }
  return list;
}
export function sitesOf(id) {
  const far = ([x, y, z]) => Math.max(Math.abs(x), Math.abs(z), y / 2.3) + (x + z * 1.3) * 1e-4;
  const list = latticeOf(lattices[id] ?? "close").sort((a, b) => far(a) - far(b)).slice(0, BALLS);
  const mid = [0, 2].map((k) => list.reduce((sum, p) => sum + p[k], 0) / list.length);
  return list.map(([x, y, z]) => ({ x: x - mid[0], y: y + BALL * 0.5, z: z - mid[1] }));
}
export function makeBalls(id) {
  const sites = sitesOf(id);
  const top = Math.max(...sites.map((p) => p.y));
  // What lies at the surface melts first; the order of boiling has no pattern.
  const order = sites.map((p, n) => [Math.max(Math.hypot(p.x, p.z) / 0.8, p.y / top), n]).sort((a, b) => b[0] - a[0]);
  const rank = [];
  order.forEach(([, n], k) => { rank[n] = (k + 0.5) / sites.length; });
  return sites.map((site, n) => ({ ...site, vx: 0, vy: 0, vz: 0, site, melts: rank[n], boils: (((n * 67) % BALLS) + 0.5) / BALLS, phase: 0 }));
}
export function moveBalls(list, { heat, melted, boiled }, dt, random = Math.random) {
  const kick = () => random() - 0.5;
  for (const p of list) {
    const was = p.phase;
    p.phase = boiled > p.boils ? 2 : melted > p.melts ? 1 : 0;
    if (p.phase === 2) {
      if (was !== 2) { p.vx = kick() * 2; p.vz = kick() * 2; p.vy = 2.2; }
      const fix = 1 + ((1.1 + heat * 0.016) / (Math.hypot(p.vx, p.vy, p.vz) || 1) - 1) * Math.min(1, dt * 3);
      p.vx = p.vx * fix + kick() * 0.2; p.vy = p.vy * fix + kick() * 0.2; p.vz = p.vz * fix + kick() * 0.2;
    } else if (p.phase === 1) {
      const push = (2.4 + heat * 0.035) * Math.sqrt(dt), slow = Math.max(0, 1 - 3.2 * dt);
      p.vx = (p.vx + kick() * push) * slow; p.vz = (p.vz + kick() * push) * slow;
      p.vy = (p.vy + kick() * push - 15 * dt) * slow;
    } else {
      const push = (1.4 + Math.min(heat, 30) * 0.14) * Math.sqrt(dt), slow = Math.max(0, 1 - 7 * dt);
      for (const k of ["x", "y", "z"]) p[`v${k}`] = (p[`v${k}`] + (p.site[k] - p[k]) * 190 * dt + kick() * push) * slow;
    }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  for (let a = 0; a < list.length; a += 1) for (let b = a + 1; b < list.length; b += 1) {
    const p = list[a], q = list[b];
    if (!p.phase && !q.phase) continue;
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, square = dx * dx + dy * dy + dz * dz;
    if (square >= BALL * BALL) continue;
    const far = Math.sqrt(square) || 0.001, push = ((BALL - far) / far) * 0.45, mp = p.phase ? 1 : 0.05, mq = q.phase ? 1 : 0.05;
    p.x -= dx * push * mp; p.y -= dy * push * mp; p.z -= dz * push * mp;
    q.x += dx * push * mq; q.y += dy * push * mq; q.z += dz * push * mq;
    const along = ((q.vx - p.vx) * dx + (q.vy - p.vy) * dy + (q.vz - p.vz) * dz) / square * (p.phase === 2 && q.phase === 2 ? 1 : 0.5);
    if (along < 0) { p.vx += dx * along * mp; p.vy += dy * along * mp; p.vz += dz * along * mp; q.vx -= dx * along * mq; q.vy -= dy * along * mq; q.vz -= dz * along * mq; }
  }
  const r = BALL / 2, wall = JAR.r - r;
  for (const p of list) {
    const out = Math.hypot(p.x, p.z);
    if (out > wall) {
      const [nx, nz] = [p.x / out, p.z / out], speed = p.vx * nx + p.vz * nz;
      p.x = nx * wall; p.z = nz * wall;
      if (speed > 0) { const back = p.phase === 2 ? 2 : 1.2; p.vx -= nx * speed * back; p.vz -= nz * speed * back; }
    }
    if (p.y < r) { p.y = r; p.vy = Math.abs(p.vy) * (p.phase === 2 ? 1 : 0.2); } else if (p.y > JAR.high - r) { p.y = JAR.high - r; p.vy = -Math.abs(p.vy); }
  }
  return list;
}
// How high the liquid stands.
export function levelOf(list) {
  const high = list.filter((p) => p.phase === 1).map((p) => p.y).sort((a, b) => a - b);
  return high.length < 6 ? 0 : high[Math.floor(high.length * 0.93)] + BALL / 2;
}
