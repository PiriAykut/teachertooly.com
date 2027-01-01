// The planets (NASA planetary fact sheets, rounded) and the geometry of days, seasons and eclipses.
// km: diameter; far: million km from the Sun; year: days; spin: hours for one turn (negative:
// the other way round); tilt: degrees; temp: mean °C; g: m/s²; moons: known in 2025.
export const planets = [
  { id: "mercury", km: 4879, far: 57.9, year: 88, spin: 1407.6, tilt: 0, moons: 0, temp: 167, g: 3.7, color: "#a8a29e" },
  { id: "venus", km: 12104, far: 108.2, year: 224.7, spin: -5832.5, tilt: 177.4, moons: 0, temp: 464, g: 8.9, color: "#eab676" },
  { id: "earth", km: 12756, far: 149.6, year: 365.25, spin: 23.9, tilt: 23.4, moons: 1, temp: 15, g: 9.8, color: "#3b82f6" },
  { id: "mars", km: 6792, far: 228, year: 687, spin: 24.6, tilt: 25.2, moons: 2, temp: -65, g: 3.7, color: "#dc6b3f" },
  { id: "jupiter", km: 142984, far: 778.5, year: 4331, spin: 9.9, tilt: 3.1, moons: 97, temp: -110, g: 23.1, color: "#d8a878" },
  { id: "saturn", km: 120536, far: 1432, year: 10747, spin: 10.7, tilt: 26.7, moons: 274, temp: -140, g: 9, color: "#e6cf96" },
  { id: "uranus", km: 51118, far: 2867, year: 30589, spin: -17.2, tilt: 97.8, moons: 29, temp: -195, g: 8.7, color: "#8fd6dc" },
  { id: "neptune", km: 49528, far: 4515, year: 59800, spin: 16.1, tilt: 28.3, moons: 16, temp: -200, g: 11, color: "#4f6fe0" },
];
export const SUN_KM = 1392700;

const rad = Math.PI / 180;
export const TILT = 23.44;
// How far round the year the Earth is: 0 on the March equinox, 90 in June. Day 1 is 1 January.
export const yearAngle = (day) => (((day - 80) * 360) / 365.25 + 360) % 360;
// The latitude the Sun stands above at noon.
export const sunLatitude = (day) => Math.asin(Math.sin(TILT * rad) * Math.sin(yearAngle(day) * rad)) / rad;
// Hours between sunrise and sunset, with the Sun as a point and no air bending its light.
export function dayLength(latitude, day) {
  const cos = -Math.tan(latitude * rad) * Math.tan(sunLatitude(day) * rad);
  return (2 * Math.acos(Math.min(1, Math.max(-1, cos)))) / rad / 15;
}
// 0 spring, 1 summer, 2 autumn, 3 winter (north of the equator; south is two further).
export const seasonOf = (day) => Math.floor(yearAngle(day) / 90);

export const MONTH = 29.53; // days from one new moon to the next
export const phaseNames = ["newMoon", "waxingCrescent", "firstQuarter", "waxingGibbous", "fullMoon", "waningGibbous", "lastQuarter", "waningCrescent"];
export const phaseAngle = (age) => ((age / MONTH) * 360) % 360;
export const phaseOf = (age) => phaseNames[Math.round(phaseAngle(age) / 45) % 8];
export const litPart = (age) => (1 - Math.cos(phaseAngle(age) * rad)) / 2;
// Only with the Moon near the plane of the Earth's orbit do the three stand in one line.
export function eclipseOf(age, aligned) {
  if (!aligned) return null;
  const angle = phaseAngle(age);
  if (Math.min(angle, 360 - angle) < 7) return "solar";
  return Math.abs(angle - 180) < 7 ? "lunar" : null;
}

// The cities of the day and night view, the first at home, and their solar time at `s.hour` there.
export function citiesAt(s, lang) {
  const home = lang === "tr" ? ["ankara", 40, 33] : ["london", 51, 0];
  return {
    cities: [home, ["newyork", 41, -74], ["tokyo", 36, 140]],
    timeAt: (longitude) => (((s.hour + (longitude - home[2]) / 15) % 24) + 24) % 24,
    clock: (hours) => `${String(Math.floor(hours + 1e-6)).padStart(2, "0")}:${String(Math.floor(((hours + 1e-6) % 1) * 60)).padStart(2, "0")}`,
  };
}
