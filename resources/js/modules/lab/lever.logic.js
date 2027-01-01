// Simple machines without weight and friction of their own (friction on the ramp can be added).
// Lever: places along a beam of 0–10 m. `down`: which way the effort has to push.
export function leverOf({ fulcrum, load, effort, weight, force }) {
  const loadArm = Math.abs(load - fulcrum);
  const effortArm = Math.abs(effort - fulcrum);
  const same = Math.sign(load - fulcrum) === Math.sign(effort - fulcrum);
  const needed = (weight * loadArm) / effortArm;
  const turning = force * effortArm - weight * loadArm; // above 0: the effort wins
  return {
    loadArm, effortArm, needed, kind: !same || !loadArm ? 1 : effortArm >= loadArm ? 2 : 3, down: !same,
    gain: loadArm ? effortArm / loadArm : Infinity, state: Math.abs(turning) < 0.5 ? "balanced" : turning > 0 ? "lifts" : "stays",
  };
}
// Ropes carrying the lower block: each has the same pull.
export const pulleyOf = ({ ropes, weight, lift }) => ({ needed: weight / ropes, pulled: lift * ropes, work: weight * lift });
export function rampOf({ length, rise, weight, mu }) {
  const sin = rise / length;
  const cos = Math.sqrt(1 - sin * sin);
  const along = weight * sin;
  const friction = mu * weight * cos;
  return { angle: (Math.asin(sin) * 180) / Math.PI, along, friction, needed: along + friction, normal: weight * cos, gain: 1 / sin, work: (along + friction) * length, direct: weight * rise };
}
export const wheelOf = ({ wheel, axle, weight }) => ({ needed: (weight * axle) / wheel, gain: wheel / axle });
