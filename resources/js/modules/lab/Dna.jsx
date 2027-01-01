/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { lazy, Suspense, useEffect, useMemo } from "react";
import { PiArrowCounterClockwiseBold, PiArrowRightBold, PiLightningBold } from "react-icons/pi";
import { serverNow } from "../../pair";
import Scene from "../kit/Scene";
import useTool from "../kit/useTool";
import "./biology.css";
import { ease } from "./biology.logic";
import { amino, BASES, codonsOf, effect, messenger, protein } from "./dna.logic";
import { colorOf } from "./dnaParts";
import { clamp, elapsed, flag, goodClock, oneOf, settings, started, stopped } from "./science.logic";
import { Facts, Lab, runButton, runWords, useRedraw } from "./scienceParts";

const words = {
  ...runWords,
  mode: ["Olay", "Process"], look: ["Görünüm", "View"], model: ["3B Model", "3D Model"], drawing: ["Harf Harf Çizim", "Letter By Letter"], names: ["Adları Göster", "Show Names"], copy: ["Eşleme", "Replication"], write: ["Yazılım", "Transcription"], read: ["Çeviri", "Translation"],
  copyText: ["Hidrojen bağları açılır; her zincirin karşısına uygun nükleotitler gelir: A–T, G–C. Birbirinin aynısı iki DNA oluşur.", "The hydrogen bonds open and matching nucleotides join each strand: A–T, G–C. Two identical DNA molecules form."],
  writeText: ["RNA polimeraz DNA’nın kalıp zincirini okur ve mRNA yapar. RNA’da timin yerine urasil (U) bulunur.", "RNA polymerase reads the template strand of DNA and makes mRNA. RNA has uracil (U) in place of thymine."],
  readText: ["Ribozom mRNA’yı üçer üçer (kodon) okur. tRNA’lar her kodona uygun amino asidi getirir.", "The ribosome reads mRNA three letters (a codon) at a time. tRNAs bring the amino acid for each codon."],
  next: ["Sonraki Adım", "Next Step"], again: ["Baştan Başla", "Start Over"], mutate: ["Rastgele Mutasyon", "Random Mutation"], repair: ["Mutasyonu Onar", "Repair The Mutation"], speed: ["Hız", "Speed"], slow: ["Yavaş", "Slow"], normal: ["Normal", "Normal"], fast: ["Hızlı", "Fast"],
  template: ["Kalıp DNA Zinciri", "Template DNA Strand"], coding: ["Karşı DNA Zinciri", "Other DNA Strand"], rna: ["mRNA", "mRNA"], fresh: ["Yeni Zincir", "New Strand"], ribosome: ["Ribozom", "Ribosome"], helicase: ["Helikaz", "Helicase"], polymerase: ["RNA Polimeraz", "RNA Polymerase"], trna: ["tRNA", "tRNA"],
  chain: ["Protein (Amino Asit Zinciri)", "Protein (Chain Of Amino Acids)"], mutation: ["Mutasyonun Etkisi", "Effect Of The Mutation"], pair: ["Eşleşme", "Pairing"], codon: ["Okunan Kodon", "Codon Being Read"], done: ["Tamamlandı", "Finished"],
  same: ["Mutasyon Yok", "No Mutation"], silent: ["Sessiz: Protein Aynı", "Silent: Same Protein"], missense: ["Amino Asit Değişti", "An Amino Acid Changed"], nonsense: ["Erken Durma: Protein Kısa", "Early Stop: Short Protein"], lost: ["Başlama Kodonu Bozuldu", "Start Codon Lost"], rnaName: ["Haberci RNA", "Messenger RNA"], trnaName: ["Taşıyıcı RNA", "Transfer RNA"],
  stop: ["Dur", "Stop"], base: ["{n}. baz {base}: değiştirmek için dokunun", "Base {n}, {base}: tap to change"], scene: ["{name}: {n} baz işlendi", "{name}: {n} bases done"],
  hint: ["Kalıp zincirdeki bir harfe dokunun: bazı değişir (mutasyon) ve proteine etkisi görülür.", "Tap a letter of the template strand: the base changes (a mutation) and you see what it does to the protein."],
  note: ["Şematik model: bir sarmal dönüşünde yaklaşık 10,5 baz çifti vardır; model boyuna biraz uzatılmıştır, renkler gerçek değildir ve genler binlerce baz uzunluğundadır. Eşlemede iki yeni zincir zıt yönlerde ve biri parçalar hâlinde yapılır; burada ikisi birlikte ilerler. Yazılım çekirdekte, çeviri sitoplazmadaki ribozomlarda olur; mRNA’nın işlenmesi gösterilmez. Kalıp zincir 3′ ucundan başlayarak yazılmıştır. AUG başlama kodonudur ve metiyonin (Met) taşır; UAA, UAG ve UGA durdurur. Başlama kodonu bozulunca gerçekte protein çoğunlukla hiç yapılmaz.", "Schematic model: one turn of the helix holds about 10.5 base pairs; the model is stretched a little, the colours are not real, and genes are thousands of bases long. In replication the two new strands are made in opposite directions and one of them in pieces; here both move along together. Transcription happens in the nucleus and translation on ribosomes in the cytoplasm; processing of the mRNA is not shown. The template is written from its 3′ end. AUG is the start codon and codes for methionine (Met); UAA, UAG and UGA stop. When the start codon is lost, usually no protein is made at all."],
};
const GENE = "TACCGAAAACTTGGCATT"; // mRNA AUG GCU UUU GAA CCG UAA
const N = GENE.length;
const speeds = { slow: 0.7, normal: 1.4, fast: 4 }; // bases in one second
const fields = settings({ mode: oneOf("copy", "write", "read"), speed: oneOf("slow", "normal", "fast"), look: oneOf("model", "drawing"), names: flag });
const extras = { look: "model", names: true, turned: null };
const goodView = (view) => view === null || (Array.isArray(view) && view.length === 6 && view.every((v) => Number.isFinite(v) && Math.abs(v) < 200));
const done = (s, now) => clamp(elapsed(s.clock, now, speeds[s.speed]), 0, N);
const unit = (s) => (s.mode === "read" ? 3 : 1);
export const def = {
  id: "dna",
  words,
  quiet: ["turned"],
  initial: () => ({ ...extras, mode: "write", speed: "normal", gene: GENE, clock: started(stopped(5), serverNow()) }),
  check(saved) {
    const s = { ...extras, ...saved };
    return fields.check(s) && typeof s.gene === "string" && s.gene.length === N && [...s.gene].every((base) => BASES.includes(base)) && goodClock(s.clock) && s.clock.at >= 0 && s.clock.at <= N && goodView(s.turned) ? s : null;
  },
  reduce(s, action, value) {
    const now = serverNow();
    const at = done(s, now);
    const change = (n, base) => ({ ...s, gene: s.gene.slice(0, n) + base + s.gene.slice(n + 1) });
    switch (action) {
      case "start": return s.clock.since === null ? { ...s, clock: started(stopped(at >= N ? 0 : at), now) } : s;
      case "pause": return s.clock.since === null ? s : { ...s, clock: stopped(at) };
      case "next": return at >= N ? s : { ...s, clock: stopped(Math.min(N, (Math.floor(at / unit(s) + 1e-6) + 1) * unit(s))) };
      case "again": return { ...s, clock: started(stopped(0), now) };
      case "mode": { const next = fields.put(s, action, value); return next === s ? s : { ...next, clock: started(stopped(0), now) }; }
      case "speed": { const next = fields.put(s, action, value); return next === s || s.clock.since === null ? next : { ...next, clock: started(stopped(at), now) }; }
      case "base": return Number.isInteger(value) && value >= 0 && value < N ? change(value, BASES[(BASES.indexOf(s.gene[value]) + 1) % 4]) : s;
      case "mutate": { const n = 3 + Math.floor(Math.random() * (N - 6)); const others = BASES.filter((base) => base !== s.gene[n]); return change(n, others[Math.floor(Math.random() * 3)]); }
      case "repair": return s.gene === GENE ? s : { ...s, gene: GENE };
      case "turned": return goodView(value) ? { ...s, turned: value } : s;
      case "look": case "names": return fields.put(s, action, value);
      default: return s;
    }
  },
  controls: (s, w) => {
    const at = done(s, serverNow());
    return [
      runButton(w, s.clock.since !== null && at < N),
      { id: "next", type: "button", label: w("next"), icon: PiArrowRightBold, disabled: at >= N },
      { id: "again", type: "button", label: w("again"), icon: PiArrowCounterClockwiseBold },
      ...fields.controls(s, w, ["mode"]),
      { id: "mutate", type: "button", label: w("mutate"), icon: PiLightningBold },
      { id: "repair", type: "button", label: w("repair"), disabled: s.gene === GENE },
      ...fields.controls(s, w, ["look", s.look === "model" && "names", "speed"]),
    ];
  },
};

const Flat = lazy(() => import("./dnaFlat"));
const make = async (stage, THREE) => (await import("./dna3d")).default(stage, THREE);
make.warm = () => import("./dna3d");
const home = { at: [0, 0, 0], far: 11, turn: 0.1, tilt: 0.1, wide: 1.55 };
// Names stand where the process is, so the list changes as it goes on. The helix is as in ./dna3d.js.
const x = (n) => Math.round((clamp(n, -0.5, 18) - 8.5) * 42) / 100;
const on = (n, turn, up = 0) => { const a = (n - 8.5) * 2 * Math.PI / 10.5 + 0.55 + turn; return [x(n), Math.round((Math.cos(a) + up) * 100) / 100, Math.round(Math.sin(a) * 100) / 100]; };
const apart = (n, at) => ease(at + 1.6 - n) * 1.28;
const namesOf = (mode, at) => ({
  copy: { template: on(17, 0, apart(17, at)), coding: on(16, 2.5, -apart(16, at)), helicase: at < N - 1 && [x(Math.floor(at) + 2), 0.3, 0.4], fresh: at > 4 && on(1, 2.5, 1.28) },
  write: { coding: on(17, Math.PI + 2.5), template: on(0, Math.PI), polymerase: at < N && [x(Math.floor(at) - 1), -1.2, 0.6], rna: at > 6 && [x(1), 2.38, 0.35] },
  read: { rna: [x(17), -1.5, 0], ribosome: at < N && [x(Math.min(N - 3, Math.floor(at)) + 1), -1.9, 0.7], trna: at < N - 3 && [x(Math.floor(at / 3) * 3 + 1), 0.1, 0.1] },
})[mode];
const long = { rna: "rnaName", trna: "trnaName" };

export default function Dna() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const now = serverNow();
  const at = done(s, now);
  const running = s.clock.since !== null && at < N;
  useRedraw(running);
  const over = s.clock.since !== null && at >= N && !tool.watching;
  useEffect(() => { if (over) act("pause"); }, [over, act]);
  const mrna = messenger(s.gene);
  const here = protein(mrna);
  const shownCodon = Math.min(5, Math.floor(at / 3));
  const read = here.chain.slice(0, Math.floor(at / 3 + 1e-6));
  const stop = w("stop");
  const change = effect(GENE, s.gene);
  const data = useMemo(() => ({ read: () => done(s, serverNow()), gene: s.gene, first: GENE, mode: s.mode, running, stop, free: !tool.watching }), [s, running, stop, tool.watching]);
  const names = s.names ? Object.entries(namesOf(s.mode, at)).filter(([, place]) => place).map(([id, place]) => ({ id, text: w(long[id] ?? id), at: place })) : [];
  const flat = <Suspense fallback={null}><Flat s={s} w={w} at={at} act={tool.watching ? null : act} gene={GENE} /></Suspense>;
  return (
    <Lab tool={tool} more={["speed", "names"]} hint={w("hint")} note={w("note")}>
      <p className="lab-sc-say" role="status" style={{ minHeight: "3.2rem" }}><b>{w(s.mode)}</b><span>{w(`${s.mode}Text`)}</span></p>
      {s.look === "model" ? <Scene make={make} data={data} home={home} view={s.turned} onView={tool.watching ? undefined : (view) => act("turned", view)} names={names} onPick={tool.watching ? null : (id) => { if (/^b\d+$/.test(id)) act("base", Number(id.slice(1))); }} tall={0.52} label={w("scene", { name: w(s.mode), n: Math.floor(at + 1e-6) })} flat={flat} /> : flat}
      <div className="lab-bi-chain" aria-label={w("chain")}>
        <span>{w("chain")}</span>
        {here.chain.map((name, n) => <b key={n} style={{ background: colorOf(name), opacity: s.mode === "read" && n >= read.length ? 0.28 : 1 }}>{name}</b>)}{here.stopped && <b data-stop>{w("stop")}</b>}
      </div>
      <Facts items={[s.mode === "read" ? { label: w("codon"), value: at >= N ? w("done") : `${codonsOf(mrna)[shownCodon]} → ${amino(codonsOf(mrna)[shownCodon]) === "stop" ? w("stop") : amino(codonsOf(mrna)[shownCodon])}` } : { label: w("pair"), value: s.mode === "copy" ? "A–T · G–C" : "A–U · T–A · G–C" }, { label: w("mutation"), value: w(change === "start" ? "lost" : change), color: s.gene === GENE ? "#16a34a" : "#dc2626" }]} />
    </Lab>
  );
}
