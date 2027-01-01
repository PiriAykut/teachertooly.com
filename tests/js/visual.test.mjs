// The geometry, geography, dates and games behind Lab's visual tools.
//   node --test tests/js/visual.test.mjs
import "./globals.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./bundle.mjs";

const part = (name) => import(`../../resources/js/modules/lab/visual/${name}.js`);
const near = (a, b, by = 1e-6, text = "") => assert.ok(Math.abs(a - b) <= by, `${text} ${a} ≈ ${b}`);
const board = await part("geoboard");
const plane = await part("plane");
const { guides } = await part("compassWork");
const made = await part("construct");
const solid = await part("solid");
const tan = await part("tangram");
const earth = await part("earth");
const places = await part("places.data");
const dates = await part("dates");
const kinship = await part("family");
const { families } = await part("families");
const graph = await part("graph");
const sets = await part("sets");
const { timelines } = await part("timelines");
const { COUNTRIES } = await import("../../resources/js/pages/admin/worldMap.data.js");
const names = ["Timeline", "Familytree", "Mindmap", "Flowchart", "Venn", "Imagelabel", "Sequence", "Sorting", "Story"];
const defs = await load(names.map((one) => `export { def as ${one} } from "./modules/lab/${one}.jsx";`).join("\n"));
const at = (list, id) => list.find((one) => one.id === id);

test("geoboard: area, Pick's theorem and names", () => {
  const rectangle = board.measure("square", [[0, 0], [1, 0], [3, 0], [3, 2], [0, 2]]);
  assert.deepEqual([rectangle.area, rectangle.border, rectangle.inside, rectangle.name, rectangle.corners.length], [6, 10, 2, "rectangle", 4]);
  near(rectangle.perimeter, 10);
  const name = (...pegs) => board.measure("square", pegs).name;
  assert.equal(name([0, 0], [2, 0], [0, 2]), "rightIsosceles");
  assert.equal(name([0, 1], [1, 0], [2, 1], [1, 2]), "square");
  assert.equal(name([0, 0], [3, 0], [4, 2], [1, 2]), "parallelogram");
  assert.equal(name([0, 0], [4, 0], [3, 2], [1, 2]), "trapezoid");
  assert.equal(name([1, 0], [2, 1], [1, 3], [0, 1]), "kite");
  assert.equal(board.measure("square", [[0, 0], [2, 2], [2, 0], [0, 2]]).crossed, true);
  const triangle = board.measure("triangle", [[0, 0], [2, 0], [1, 2]]);
  assert.deepEqual([triangle.name, triangle.pieces, triangle.border, triangle.inside], ["equilateral", 4, 6, 0]);
});

test("compass: every guide keeps to what it promises", () => {
  const ends = (one) => [0, one.sweep].map((more) => plane.polar([one.x, one.y], one.r, one.from + more));
  const hexagon = guides.hexagon().at(-1);
  hexagon.forEach((side) => near(plane.far(side.a, side.b), 4.5, 1e-9));
  const [, , , sides] = guides.triangle();
  near(plane.far(sides[0].a, sides[0].b), 6);
  near(plane.far(sides[1].a, sides[1].b), 6);
  const [[base], , , [middle]] = guides.midline();
  near(plane.angleAt(base.b, plane.lineLine([base.a, base.b], [middle.a, middle.b])[0], middle.a), 90);
  const [rays, , , [half]] = guides.halve();
  near(plane.angleAt(rays[0].b, half.a, half.b), plane.angleAt(rays[1].b, half.a, half.b));
  assert.ok(Object.values(guides).every((make) => make().flat().filter((one) => one.k === "arc").every((one) => ends(one).flat().every(Number.isFinite))));
});

test("construction: made things follow what they are made from", () => {
  for (const [id, make] of Object.entries(made.ready)) {
    const list = make();
    assert.ok(made.sound(list), id);
    assert.ok([...made.solve(list).values()].every(Boolean), id);
  }
  // The circle through the corners still does so after a corner has moved.
  let list = made.moved(made.ready.circum(), made.ready.circum()[0].id, { to: [3, 9] }, false);
  let map = made.solve(list);
  const circle = map.get(list.find((one) => one.k === "circle").id);
  list.filter((one) => one.k === "free").forEach((one) => near(plane.far(circle.p, map.get(one.id).p), circle.r, 1e-6));
  // Thales: the angle in the half circle is right, wherever the point is.
  list = made.ready.thales();
  for (const t of [20, 100, 200, 340]) {
    const turned = list.map((one) => (one.k === "on" ? { ...one, t } : one));
    near(made.solve(turned).get(turned.find((one) => one.k === "angle").id).size, 90, 1e-6);
  }
  // Without a point nothing made from it is left.
  const rest = made.without(list, list[0].id);
  assert.ok(made.sound(rest) && rest.every((one) => !one.of?.includes(list[0].id)));
  assert.deepEqual(made.settle([2.1, 4.95], true), [2, 5]);
});

test("solids: Euler, nets lie flat and measure the surface", () => {
  const base = { n: 5, a: 3, b: 4, h: 6, r: 2 };
  for (const [name, n] of [["cube", 4], ["box", 4], ["prism", 3], ["prism", 6], ["pyramid", 4], ["pyramid", 5]]) {
    const size = { ...base, solid: name, n };
    const count = solid.counts(size);
    assert.equal(count.faces + count.corners - count.edges, 2, name);
    const model = solid.shape(size);
    assert.equal(model.faces.length, count.faces, name);
    const view = solid.rootView(model);
    const net = solid.unfold(model, 1).map((face) => face.map((p) => solid.look(p, view.yaw, view.pitch)));
    const depth = net.flat().map((p) => p[2]);
    near(Math.max(...depth), Math.min(...depth), 1e-6, `${name} flat`);
    near(net.reduce((sum, face) => sum + plane.polygonArea(face), 0), solid.sums(size).surface, 1e-6, `${name} surface`);
  }
  near(solid.sums({ solid: "box", a: 2, b: 3, h: 4 }).volume, 24);
  near(solid.sums({ solid: "cone", r: 3, h: 4 }).surface, Math.PI * 3 * 8);
  near(solid.sums({ solid: "sphere", r: 3 }).volume, 36 * Math.PI);
});

test("tangram: every puzzle has a solution that fills it", () => {
  for (const [kit, list] of Object.entries(tan.puzzles)) {
    for (const id of list) {
      const pieces = tan.solution(kit, id);
      if (kit === "tangram") {
        assert.deepEqual(pieces.map((one) => one.t).sort(), [...tan.SET].sort(), id);
        near(pieces.reduce((sum, one) => sum + plane.polygonArea(tan.cornersOf(one)), 0), 16, 1e-6, id);
      }
      assert.ok(tan.isSolved(pieces, pieces), id);
      assert.ok(!tan.isSolved(pieces, pieces.slice(1)), id);
    }
  }
});

test("earth: countries, capitals, distances and the sun", () => {
  assert.deepEqual(Object.keys(COUNTRIES).filter((id) => !places.PLACES[id]), []);
  const shapes = Object.fromEntries(Object.entries(COUNTRIES).map(([id, path]) => [id, earth.rings(path)]));
  for (const id of places.WELL_KNOWN) {
    const one = places.PLACES[id];
    const p = earth.project(one.lon, one.lat);
    assert.ok(shapes[id].some((ring) => earth.within(p, ring) || earth.gapTo(p, ring) < 1.5), id);
    assert.ok(places.countryName(id, "tr") && places.countryName(id, "en"), id);
  }
  near(earth.distance([28.98, 41.01], [-74.01, 40.71]), 8070, 40);
  const back = earth.invert(...earth.project(32.85, 39.93));
  near(back[0], 32.85, 0.01);
  near(back[1], 39.93, 0.01);
  near(earth.sunAt(Date.parse("2026-06-21T08:24Z"))[1], 23.44, 0.02);
  near(earth.sunAt(Date.parse("2026-03-20T14:46Z"))[1], 0, 0.02);
  near(earth.dayLength(0, 0), 12.1, 0.05);
  assert.equal(earth.dayLength(80, 23.4), 24);
  assert.equal(earth.dayLength(-80, 23.4), 0);
});

test("dates: read as people write them, and back", () => {
  const read = (text) => { const d = dates.parseDate(text); return d && [d.y, d.m, d.d]; };
  assert.deepEqual(read("1923"), [1923, null, null]);
  assert.deepEqual(read("29.10.1923"), [1923, 10, 29]);
  assert.deepEqual(read("1923-10-29"), [1923, 10, 29]);
  assert.deepEqual(read("29 Ekim 1923"), [1923, 10, 29]);
  assert.deepEqual(read("23 NİSAN 1920"), [1920, 4, 23]);
  assert.deepEqual(read("Ağustos 1922"), [1922, 8, null]);
  assert.deepEqual(read("July 20, 1969"), [1969, 7, 20]);
  assert.deepEqual(read("MÖ 490"), [-490, null, null]);
  // What a language writes, and what its hint tells to type, is read again.
  for (const lang of ["tr", "en", "de", "es", "fr", "pt", "it", "nl", "ru", "ar", "ur", "hi", "bn", "id", "ja"]) {
    for (const date of [{ y: -490, m: null, d: null }, { y: 1969, m: 7, d: 20 }, { y: 1969, m: 3, d: null }, { y: -44, m: 3, d: 15 }]) assert.deepEqual(read(dates.writeDate(date, lang)), [date.y, date.m, date.d], `${lang}: ${dates.writeDate(date, lang)}`);
  }
  for (const text of ["490 v. Chr.", "490 a. C.", "490 a.C.", "490 av. J.-C.", "490 v.Chr.", "490 до н. э.", "490 ق.م", "490 SM", "490 BC"]) assert.deepEqual(read(text), [-490, null, null], text);
  assert.deepEqual(read("44 BC"), [-44, null, null]);
  assert.deepEqual(read("-3200"), [-3200, null, null]);
  for (const text of ["", "0", "32.1.2000", "1.13.2000", "30.2.2000", "dün", "12 foo 1900"]) assert.equal(read(text), null, text);
  for (const [lang, locale] of [["tr", "tr"], ["en", "en-GB"]]) for (let m = 1; m <= 12; m += 1) assert.deepEqual(read(dates.writeDate({ y: 1900, m, d: 7 }, lang, locale)), [1900, m, 7]);
  assert.equal(dates.dateValue({ y: 1 }) - dates.dateValue({ y: -1 }), 1);
  assert.equal(dates.writeSpan({ y: 1919, m: 9, d: 4 }, { y: 1919, m: 9, d: 11 }, "tr"), "4–11 Eylül 1919");
  assert.equal(dates.writeSpan({ y: 1919, m: 7, d: 23 }, { y: 1919, m: 8, d: 7 }, "tr"), "23 Temmuz – 7 Ağustos 1919");
  assert.deepEqual(dates.ticks(-3200, 2026, 9).map((one) => one.y), [-3000, -2000, -1000, 1, 1000, 2000]);
});

test("timeline: in order, and hidden dates do not leave", () => {
  const { def } = { def: defs.Timeline };
  for (const id of Object.keys(timelines)) for (const lang of ["tr", "en"]) {
    const s = def.reduce(def.initial(lang), "load", { id, lang });
    const values = s.events.map((one) => dates.dateValue(one.from));
    assert.deepEqual(values, [...values].sort((a, b) => a - b), id);
    assert.ok(def.check(s), id);
  }
  let s = def.initial("tr");
  s = def.reduce(s, "stepwise", true);
  assert.equal(def.view(s).events.length, 1);
  s = def.reduce(s, "next");
  assert.equal(def.view(s).events.length, 2);
  s = def.reduce(s, "dates", false);
  assert.ok(def.view(s).events.every((one) => one.from === null && one.to === null) && def.check(def.view(s)));
  const first = s.events[0].id;
  assert.equal(def.reduce(s, "event", { id: first, link: "javascript:alert(1)" }), s);
  assert.equal(def.reduce(s, "event", { id: first, from: { y: 1999, m: null, d: null } }).events.at(-1).id, first);
});

test("family: who is who, and nobody stands on another", () => {
  const family = families.family.tr;
  const tr = (id, me = "deniz") => kinship.kin(family, me, id, "tr");
  assert.deepEqual(["zeynep", "hatice", "mehmet", "elif", "okan", "can", "ece", "efe", "ayse"].map((id) => tr(id)), ["Anneanne", "Babaanne", "Dede", "Hala", "Enişte", "Dayı", "Kuzen", "Erkek Kardeş", "Anne"]);
  assert.deepEqual([tr("hatice", "ayse"), tr("ayse", "hatice"), tr("elif", "ayse"), tr("can", "murat"), tr("deniz", "can"), tr("deniz", "ali")], ["Kayınvalide", "Gelin", "Görümce", "Kayınbirader", "Yeğen", "Torun"]);
  const en = (id, me = "emma") => kinship.kin(families.family.en, me, id, "en");
  assert.deepEqual([en("kate"), en("peter"), en("lucy"), en("rose")], ["Aunt", "Uncle", "Cousin", "Grandmother"]);
  assert.equal(kinship.kin(families.tudor.en, "elizabeth1", "mary1", "en"), "Half-Sister");
  for (const [id, { tr: one }] of Object.entries(families)) {
    const { at: where } = kinship.arrange(one);
    const all = [...where.values()];
    all.forEach((p, n) => all.slice(n + 1).forEach((q) => assert.ok(p.y !== q.y || Math.abs(p.x - q.x) >= kinship.CARD.w, id)));
    for (const person of one.people) if (person.from) { const up = one.unions.find((u) => u.id === person.from); assert.ok(where.get(up.a).y < where.get(person.id).y, id); }
  }
  const { Familytree: def } = defs;
  let s = def.initial("tr");
  for (const action of ["child", "partner", "child", "sibling", "left", "right"]) { s = def.reduce(s, action); assert.ok(def.check(s), action); }
  const count = s.people.length;
  s = def.reduce(def.reduce(s, "on", "murat"), "drop");
  assert.ok(def.check(s) && s.people.length === count - 1);
  s = def.reduce(s, "hide", true);
  assert.ok(def.view(s).people.every((one) => one.name === ""));
});

test("graphs: boxes apart, loops drawn, trees kept sound", () => {
  const apart = (nodes, tree, id) => nodes.forEach((a, n) => nodes.slice(n + 1).forEach((b) => {
    const [p, q] = [graph.sizeOf(a, tree && !a.up), graph.sizeOf(b, tree && !b.up)];
    assert.ok(Math.abs(a.x - b.x) >= (p.w + q.w) / 2 - 1 || Math.abs(a.y - b.y) >= (p.h + q.h) / 2 - 1, `${id}: ${a.text} / ${b.text}`);
  }));
  const { Mindmap, Flowchart } = defs;
  for (const id of ["living", "water", "story"]) for (const way of ["both", "right", "down"]) { const s = Mindmap.reduce(Mindmap.reduce(Mindmap.initial("tr"), "load", { id, lang: "tr" }), "way", way); apart(s.nodes, true, `${id} ${way}`); }
  for (const id of ["rain", "even", "gcd"]) {
    const s = Flowchart.reduce(Flowchart.initial("tr"), "load", { id, lang: "tr" });
    apart(s.nodes, false, id);
    for (const link of s.links) {
      const points = graph.route(at(s.nodes, link.a), at(s.nodes, link.b), s.nodes);
      assert.ok(points.flat().every(Number.isFinite));
      // Only level and upright pieces.
      points.slice(1).forEach((p, n) => assert.ok(Math.abs(p[0] - points[n][0]) < 3 || Math.abs(p[1] - points[n][1]) < 3, `${id} ${link.id}`));
    }
  }
  let s = Mindmap.initial("tr");
  s = Mindmap.reduce(s, "on", "n1");
  const all = s.nodes.length;
  const shut = Mindmap.reduce(s, "shut");
  assert.equal(graph.hiddenOf(shut.nodes).size, 2);
  assert.equal(Mindmap.reduce(s, "drop").nodes.length, all - 3);
  assert.equal(Mindmap.check({ ...s, nodes: s.nodes.map((one) => (one.id === "n0" ? { ...one, up: "n1" } : one)) }), null);
  // A run through a loop: yes and no lead on.
  let f = Flowchart.reduce(Flowchart.reduce(Flowchart.initial("tr"), "load", { id: "gcd", lang: "tr" }), "run");
  for (const step of [null, null, "l3", "l4", null]) f = Flowchart.reduce(f, step ? `go:${step}` : "go");
  assert.equal(f.now, "n2");
  // A step added after another goes between it and the next.
  f = Flowchart.reduce(Flowchart.reduce(Flowchart.initial("tr"), "on", "n0"), "add", { shape: "box", names: ["Evet", "Hayır"] });
  assert.ok(f.links.some((one) => one.a === "n0" && one.b === f.on) && f.links.some((one) => one.a === f.on && one.b === "n1") && !f.links.some((one) => one.a === "n0" && one.b === "n1"));
});

test("venn: regions, operations, a place for each card", () => {
  assert.deepEqual([[150, 222], [360, 222], [570, 222], [10, 420]].map((p) => sets.regionAt(2, ...p)), [1, 3, 2, 0]);
  assert.equal(sets.regionAt(3, 360, 200), 7);
  const of = (id, n) => sets.regions(n).filter(sets.OPS[id].of);
  assert.deepEqual([of("union", 2), of("inter", 2), of("aMinus", 2), of("sym", 2), of("outside", 2), of("only3", 3)], [[1, 2, 3], [3], [1], [1, 2], [0], [1]]);
  const { Venn: def } = defs;
  for (const id of ["animals", "numbers", "three"]) {
    let s = def.reduce(def.initial("tr"), "load", { id, lang: "tr" });
    assert.ok(def.view(s).items.every((one) => one.home === null));
    s = def.reduce(def.reduce(s, "solve"), "check");
    assert.ok(Object.values(s.checked).every(Boolean), id);
    s.items.forEach((a, n) => s.items.slice(n + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) > 30 || Math.abs(a.y - b.y) > 30, `${id} ${a.text} ${b.text}`)));
  }
});

test("games: checked rightly, and answers stay with the teacher", () => {
  const { Sequence, Sorting, Imagelabel, Story } = defs;
  let s = Sequence.initial("tr");
  const seen = Sequence.view(s);
  assert.ok(Sequence.check(seen));
  assert.deepEqual(seen.cards.map((one) => one.id), s.order);
  assert.ok(Object.values(Sequence.reduce(s, "check").checked).some((one) => !one));
  s = Sequence.reduce(Sequence.reduce(s, "solve"), "check");
  assert.ok(Object.values(s.checked).every(Boolean));
  const [first] = s.order;
  assert.equal(Sequence.reduce(s, "move", { id: first, to: 3 }).order[3], first);

  s = Sorting.initial("tr");
  assert.ok(Sorting.view(s).cards.every((one) => !one.in.length) && Sorting.check(Sorting.view(s)));
  assert.ok(Object.values(Sorting.reduce(Sorting.reduce(s, "solve"), "check").checked).every(Boolean));
  // "book" may be a noun or a verb.
  const english = Sorting.reduce(s, "load", { id: "words3", lang: "en" });
  const book = english.cards.find((one) => one.text === "book");
  assert.equal(book.in.length, 2);
  for (const to of book.in) assert.equal(Sorting.reduce(Sorting.reduce(english, "move", { id: book.id, to }), "check").checked[book.id], true);

  s = Imagelabel.reduce(Imagelabel.initial("tr"), "mode", "place");
  const shown = Imagelabel.view(s);
  assert.ok(Imagelabel.check(shown) && shown.marks.every((one) => !one.text && !one.k));
  assert.deepEqual(Object.values(shown.names).sort(), s.marks.map((one) => one.text).sort());
  s = Imagelabel.reduce(s, "put", { k: s.marks[0].k, to: s.marks[1].id });
  assert.equal(Imagelabel.reduce(s, "check").checked[s.marks[1].id], false);
  s = Imagelabel.reduce(Imagelabel.reduce(s, "solve"), "check");
  assert.ok(Object.values(s.checked).every(Boolean));
  const present = Imagelabel.reduce(Imagelabel.initial("tr"), "p2");
  assert.deepEqual(Imagelabel.view(present).marks.map((one) => one.text), ["", "Yaprak", "", "", ""]);

  s = Story.initial("tr");
  const told = JSON.stringify(Story.view(s));
  assert.ok(told.includes(s.frames[0].text) && !told.includes(s.frames[0].q) && !told.includes(s.frames[1].text) && Story.check(Story.view(s)));
  let steps = 0;
  for (let next = Story.reduce(s, "next"); next !== s; next = Story.reduce(s, "next")) { s = next; steps += 1; }
  assert.deepEqual([steps, s.at, s.part], [14, 3, 3]);
  const wall = Story.reduce(s, "mode", "board");
  assert.ok(!JSON.stringify(Story.view(wall)).includes(s.frames[0].a));
});
