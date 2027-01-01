// Plates that move towards, away from or past each other.
export const MOST = 400; // km of movement shown
export const kinds = ["subduct", "collide", "diverge", "slide"];
// 1 cm a year is 10 km in a million years.
export const millionYears = (km, speed) => km / (speed * 10);
export const MY = 0.5; // million years in one second
