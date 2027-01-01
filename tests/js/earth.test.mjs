// The sums behind the earth, sky and geography tools of the laboratory.
import assert from "node:assert/strict";
import test from "node:test";

const lab = (name) => import(`../../resources/js/modules/lab/${name}.js`);
const [moon, seasons, volcano, quake, plates, rock, weather, green, contour, climate, zones, people] = await Promise.all(["moonphases.logic", "seasons.logic", "volcano.logic", "earthquake.logic", "plates.logic", "rockcycle.logic", "weatherlab.logic", "greenhouse.logic", "contour.logic", "climate.data", "timezones.logic", "populationpyramid.logic"].map(lab));
const near = (value, wanted, off, what = "") => assert.ok(Math.abs(value - wanted) <= off, `${what} ${value}, not ${wanted}`);

test("moon: phases in order, eclipses only now and then", () => {
  assert.deepEqual([0, 0.25, 0.5, 0.75].map((part) => moon.nameOf(moon.phaseAt(moon.MONTH * part))), ["newMoon", "firstQuarter", "fullMoon", "lastQuarter"]);
  near(moon.litPart(0), 0, 1e-9); near(moon.litPart(90), 0.5, 1e-9); near(moon.litPart(180), 1, 1e-9);
  const year = Array.from({ length: 25 }, (_, n) => moon.eclipseAt(n));
  const count = year.filter(Boolean).length;
  assert.ok(count >= 2 && count <= 7, `${count} eclipses in a year`);
  year.forEach((kind, n) => { if (kind) assert.equal(kind.startsWith(n % 2 ? "lunar" : "solar"), true); });
  assert.ok(Array.from({ length: 25 }, (_, n) => moon.eclipseAt(n, false)).every(Boolean), "without the lean: an eclipse each half month");
  const next = moon.nextEclipse(0);
  assert.ok(moon.eclipseNow(next, true).kind);
});
test("seasons: length of day and height of the Sun", () => {
  const june = seasons.overhead(172, 23.44);
  near(june, 23.44, 0.05);
  near(seasons.hoursOf(39.9, june), 14.85, 0.1, "Ankara in June");
  near(seasons.hoursOf(39.9, seasons.overhead(355, 23.44)), 9.15, 0.1, "Ankara in December");
  near(seasons.noonHeight(39.9, june), 73.5, 0.1);
  assert.equal(seasons.hoursOf(80, june), 24); assert.equal(seasons.hoursOf(-80, june), 0);
  near(seasons.hoursOf(0, june), 12, 1e-9);
  for (const day of [1, 100, 200, 300]) assert.equal(seasons.hoursOf(60, seasons.overhead(day, 0)), 12);
  assert.deepEqual([100, 200, 300, 20].map((day) => seasons.seasonAt(day, 23.4)), [0, 1, 2, 3]);
  assert.equal(seasons.seasonAt(100, 0), null);
});
test("volcano: kinds of eruption", () => {
  const kind = (id) => volcano.kindOf(...volcano.examples[id]);
  assert.equal(kind("vesuvius"), "plinian"); assert.equal(kind("helens"), "dome"); assert.equal(kind("stromboli"), "strombolian");
  assert.ok(["flow", "fountain"].includes(kind("kilauea"))); assert.equal(kind("etna"), "fountain");
  assert.ok(volcano.silica(1) > 70 && volcano.silica(10) < 50, "thick magma is rich in silica");
  assert.ok(volcano.heat(10) > volcano.heat(1));
  assert.ok(volcano.ashKm(...volcano.examples.vesuvius) > 20);
});
test("earthquake: waves, distance and energy", () => {
  const { far, p, s } = quake.arrivals(80, 10);
  assert.ok(p < s); near((s - p) * quake.PER_SECOND, far, 1e-6); near(quake.PER_SECOND, 8.4, 0.01);
  near(quake.energy(6), 31.6, 0.1); near(quake.energy(7), 1000, 1e-6);
  assert.ok(quake.intensity(7, 20, true) > quake.intensity(7, 20, false));
  assert.ok(quake.intensity(7, 20, false) > quake.intensity(7, 200, false));
  assert.ok(quake.damage(8, true) < quake.damage(8, false));
  assert.equal(quake.ground(p - 0.1, { p, s }), 0);
});
test("plates: 2.5 cm a year is 25 km in a million years", () => { near(plates.millionYears(50, 2.5), 2, 1e-9); });
test("rocks: every way leads to a rock, and round again", () => {
  for (const id of rock.ids) {
    for (const [way, to] of Object.entries(rock.rocks[id].ways)) { assert.ok(rock.processes.includes(way)); assert.ok(rock.rocks[to]); }
    const seen = new Set([id]);
    for (const at of seen) Object.values(rock.rocks[at].ways).forEach((to) => seen.add(to));
    assert.equal(seen.size, rock.ids.length, `from ${id} all can be reached`);
  }
  assert.equal(rock.rocks.limestone.ways.heat, "marble"); assert.equal(rock.rocks.sandstone.ways.heat, "quartzite");
});
test("weather: dew point, clouds and each example", () => {
  near(weather.dewPoint(20, 50), 9.3, 0.1); near(weather.dewPoint(15, 100), 15, 1e-6); near(weather.vapour(20, 100), 17.3, 0.2);
  near(weather.cloudBase(20, 50), 1340, 30);
  const kinds = Object.fromEntries(Object.entries(weather.presets).map(([id, [temp, humid, pressure]]) => [id, weather.weather({ temp, humid, pressure }).kind]));
  assert.deepEqual(kinds, { sunny: "clear", rain: "rain", snow: "snow", storm: "storm", fog: "fog" });
});
test("greenhouse: temperatures, and no ray is lost for ever", () => {
  near(green.surface(0), -18, 1e-6); near(green.surface(280), 14, 1e-6); near(green.surface(560), 17, 1e-6); near(green.surface(425), 15.8, 0.05);
  assert.ok(green.surface(425, 40) < green.surface(425, 30));
  const sky = green.makeSky();
  for (let n = 0; n < 3000; n += 1) green.moveRays(sky, { ppm: 1120, albedo: 30 }, 0.03);
  assert.ok(sky.rays.length > 3 && sky.rays.length <= 140);
  assert.ok(sky.rays.every((ray) => Number.isFinite(ray.x) && Number.isFinite(ray.y)));
  for (let n = 0; n < 60; n += 1) { const [x, y] = green.spot(n); assert.ok(x > 0 && x < green.W - 90 && y > 60 && y < green.SOIL - 20); }
});
test("contour: closed lines at the right height", () => {
  const rings = (id, level) => contour.ringsAt(contour.gridOf(contour.presets[id]), level);
  assert.equal(rings("peak", 800).length, 1); assert.equal(rings("twins", 1200).length, 2); assert.equal(rings("twins", 400).length, 1);
  assert.equal(rings("crater", 1000).length, 2, "the rim and the hollow");
  assert.equal(rings("peak", 5000).length, 0);
  for (const id of Object.keys(contour.presets)) {
    for (const level of [300, 500, 900]) {
      for (const ring of rings(id, level)) {
        ring.forEach(([x, y], n) => {
          const [nx, ny] = ring[(n + 1) % ring.length];
          assert.ok(Math.hypot(nx - x, ny - y) < 3.2, `${id} ${level}: a gap`);
          if (x > 0.5 && y > 0.5 && x < contour.WIDE - 0.5 && y < contour.DEEP - 0.5) near(contour.heightAt(contour.presets[id], x, y), level, 25, id);
        });
      }
    }
  }
  const top = contour.topOf(contour.gridOf(contour.presets.peak));
  near(top.h, 1600, 1); assert.deepEqual([top.x, top.y], [50, 40]);
  const cut = contour.profile(contour.presets.peak, [20, 40], [80, 40]);
  near(cut.km, 60 * contour.UNIT, 1e-9); near(Math.max(...cut.line), 1600, 1e-6);
  near(contour.profile(contour.presets.peak, [50, 40], [50, 40]).steep, 0, 1e-9);
});
test("climate: twelve months each, and the marks of each climate", () => {
  for (const id of climate.ids) { const { t, p } = climate.places[id]; assert.equal(t.length, 12); assert.equal(p.length, 12); assert.ok(t.every((v) => v > -20 && v < 40) && p.every((v) => v >= 0 && v <= 900)); }
  const sum = Object.fromEntries(climate.ids.map((id) => [id, climate.summary(id)]));
  near(sum.antalya.rain, 1050, 80); near(sum.rize.rain, 2250, 120); near(sum.konya.rain, 325, 30); near(sum.erzurum.rain, 410, 30); near(sum.cairo.rain, 25, 8); near(sum.london.rain, 615, 40);
  assert.equal(sum.rize.dry, 0); assert.equal(sum.cairo.dry, 12); assert.ok(sum.antalya.dry >= 4);
  assert.ok(sum.manaus.span <= 3 && sum.erzurum.span >= 28);
  assert.ok(Math.max(...climate.places.nuuk.t) < 10, "tundra: no month reaches 10 °C");
});
test("time zones: daylight saving, half hours and dates", () => {
  const at = (...date) => Date.UTC(...date);
  const gap = (a, b, ms) => zones.between(zones.cities[a][0], zones.cities[b][0], ms) / 60;
  const [january, july] = [at(2026, 0, 15, 12), at(2026, 6, 15, 12)];
  assert.equal(gap("istanbul", "london", january), -3); assert.equal(gap("istanbul", "london", july), -2);
  assert.equal(gap("istanbul", "newyork", january), -8); assert.equal(gap("istanbul", "newyork", july), -7);
  assert.equal(gap("istanbul", "delhi", july), 2.5); assert.equal(gap("istanbul", "tokyo", july), 6);
  assert.equal(gap("istanbul", "sydney", january), 8); assert.equal(gap("istanbul", "sydney", july), 7);
  const late = at(2026, 6, 15, 19);
  assert.equal(zones.dayApart("Europe/Istanbul", "Asia/Tokyo", late), 1); assert.equal(zones.dayApart("Asia/Tokyo", "Europe/Istanbul", late), -1);
  for (const id of zones.ids) {
    for (const date of [null, [3, 21], [6, 21], [12, 21]]) {
      const [zone] = zones.cities[id];
      const clock = zones.clockIn(zone, zones.momentAt(zone, january, 9, date));
      assert.deepEqual([clock.hour, clock.minute], [9, 0], id);
      if (date) assert.deepEqual([clock.m, clock.d], date, id);
    }
  }
  for (const sun of [[0, 23.4], [120, -23.4], [-170, 0]]) assert.ok(zones.nightShape(sun).every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) < 90.001));
});
test("population: life table, balance and the kinds", () => {
  for (const years of [45, 60, 78, 88]) near(people.lifeTable(years).mean, years, 0.1, "life expectancy");
  for (const id of people.presets) {
    const start = people.startOf(id);
    const next = people.forward(start, start);
    const count = ({ m, f }) => [...m, ...f].reduce((a, b) => a + b, 0);
    near(count(next), count(start) + next.born - next.died, 1e-6); assert.ok(next.died > 0 && next.born > 0);
    for (let g = 1; g < people.GROUPS - 1; g += 1) assert.ok(next.m[g] <= start.m[g - 1] && next.f[g] <= start.f[g - 1], "nobody is added to a generation");
    const far = people.advance(start, { births: 7, life: 88 }, 30);
    assert.ok([...far.m, ...far.f].every((v) => Number.isFinite(v) && v >= 0 && v < 1e6));
  }
  const about = (id) => { const start = people.startOf(id); return people.facts(start, start); };
  near(about("turkiye").all, 85.7, 0.01); near(about("turkiye").median, 34.4, 1); near(about("old").median, 49.5, 1.5); near(about("young").median, 15.5, 1.5);
  near(about("turkiye").births, 11, 1); near(about("turkiye").deaths, 6, 1.5); near(about("old").deaths, 12.5, 2.5);
  assert.deepEqual(people.presets.map((id) => about(id).type), ["shrink", "grow", "shrink", "stay"]);
  const steady = people.startOf("steady");
  const later = people.facts(people.advance(steady, steady, 20), steady);
  near(later.all, 100, 6, "about the same after 100 years");
});
