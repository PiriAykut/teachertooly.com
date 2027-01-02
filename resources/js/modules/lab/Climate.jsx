/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiCheckCircleFill, PiQuestionBold, PiXCircleFill } from "react-icons/pi";
import { serverNow } from "../../pair";
import { userCountry } from "../../utils/country";
import { Canvas } from "../kit/ui";
import useTool from "../kit/useTool";
import { ids, isDry, places, summary } from "./climate.data";
import { mod, noise, on } from "./earth.logic";
import { Glow } from "./earthParts";
import { clamp, elapsed, flag, goodClock, oneOf, range, settings, shuffled, started, stopped, within } from "./science.logic";
import { Facts, Lab, runButton, runWords, Spot, T, useNumber, useRedraw } from "./scienceParts";

const words = {
  ...runWords, start: ["Yılı Oynat", "Play The Year"],
  place: ["Yer", "Place"], other: ["Karşılaştırılan Yer", "Compare With"], compare: ["Karşılaştır", "Compare"], month: ["Ay", "Month"], dryShow: ["Kurak Ayları Göster", "Show Dry Months"],
  antalya: ["Antalya", "Antalya"], istanbul: ["İstanbul", "Istanbul"], rize: ["Rize", "Rize"], konya: ["Konya", "Konya"], erzurum: ["Erzurum", "Erzurum"], london: ["Londra (İngiltere)", "London (England)"], cairo: ["Kahire (Mısır)", "Cairo (Egypt)"], manaus: ["Manaus (Brezilya)", "Manaus (Brazil)"], mumbai: ["Mumbai (Hindistan)", "Mumbai (India)"], nuuk: ["Nuuk (Grönland)", "Nuuk (Greenland)"],
  mediterranean: ["Akdeniz İklimi", "Mediterranean"], transition: ["Marmara (Geçiş) İklimi", "Marmara (Transitional)"], blacksea: ["Karadeniz İklimi", "Black Sea (Humid Temperate)"], continental: ["Karasal İklim", "Continental"], harsh: ["Sert Karasal İklim", "Harsh Continental"], oceanic: ["Ilıman Okyanusal İklim", "Oceanic"], desert: ["Çöl İklimi", "Desert"], equatorial: ["Ekvatoral İklim", "Equatorial"], monsoon: ["Muson İklimi", "Monsoon"], tundra: ["Tundra İklimi", "Tundra"],
  mediterraneanText: ["Yazlar sıcak ve kurak, kışlar ılık ve yağışlıdır. Bitki örtüsü makidir.", "Hot dry summers, mild rainy winters. The typical plants are maquis shrubs."],
  transitionText: ["Yazlar sıcak ve az yağışlı, kışlar serin ve yağışlıdır; komşu iklimlerin özelliklerini taşır.", "Warm summers with little rain, cool rainy winters: a mix of the climates around it."],
  blackseaText: ["Her mevsim yağışlıdır; en çok yağış sonbaharda düşer. Bitki örtüsü ormandır.", "Rain in every season, most of it in autumn. The natural plant cover is forest."],
  continentalText: ["Yazlar sıcak ve kurak, kışlar soğuktur. Yağış az, en çok ilkbaharda; bitki örtüsü bozkırdır.", "Warm dry summers, cold winters, little rain with a peak in spring. The plant cover is steppe."],
  harshText: ["Kışlar çok soğuk ve karlı, yazlar serindir. En çok yağış ilkbahar sonunda düşer; çayırlar yaygındır.", "Very cold snowy winters and cool summers. Most rain falls in late spring; meadows are common."],
  oceanicText: ["Kışlar ılık, yazlar serindir; yağış yıl boyunca düzenlidir.", "Mild winters, cool summers and rain spread evenly over the year."],
  desertText: ["Neredeyse hiç yağmur yağmaz; yazlar çok sıcaktır.", "Hardly any rain at all, and very hot summers."],
  equatorialText: ["Yıl boyunca sıcak ve yağışlıdır; aylar arasında sıcaklık farkı çok azdır.", "Hot and rainy all year; the temperature hardly changes from month to month."],
  monsoonText: ["Yazın denizden esen muson çok yağmur getirir; kışlar kuraktır.", "In summer the monsoon from the sea brings very heavy rain; winters are dry."],
  tundraText: ["Kışlar uzun ve soğuktur; yazın bile hava serindir. Ağaç yetişmez, yosun ve liken görülür.", "Long cold winters, and even summers are cool. No trees grow, only moss and lichen."],
  quiz: ["İklimi Bul", "Guess The Climate"], guess: ["Hangi İklim?", "Which Climate?"], next: ["Sıradaki Soru", "Next Question"], endQuiz: ["Bitir", "End"], ask: ["Bu Grafik Hangi İklimin?", "Which Climate Is This?"], askText: ["En sıcak ve en soğuk aya, yağışın hangi mevsimde düştüğüne bakın.", "Look at the warmest and coldest month and at the season of the rain."], right: ["Doğru!", "Right!"], wrong: ["{name} değil. Yeniden deneyin.", "Not {name}. Try again."], score: ["Doğru: {n} / {all}", "Right: {n} / {all}"],
  mean: ["Yıllık Ortalama", "Yearly Mean"], span: ["Yıllık Sıcaklık Farkı", "Yearly Range"], rain: ["Yıllık Yağış", "Yearly Rainfall"], dry: ["Kurak Ay", "Dry Months"], graph: ["{name}: aylara göre sıcaklık ve yağış", "{name}: temperature and rainfall by month"],
  note: ["Değerler yaklaşık 1991–2020 dönemine ait uzun yıllar ortalamalarının yuvarlanmışıdır; kaynaklara göre biraz değişir. Günlük hava çok farklı olabilir: iklim, uzun yılların ortalamasıdır. Kurak ay, milimetre olarak yağışı, sıcaklığının iki katından az olan aydır (Gaussen). Bir kent, bütün bölgeyi temsil etmez.", "Values are rounded long-term averages of about 1991–2020 and differ a little between sources. The weather of a day can be very different: climate is the average of many years. A month counts as dry when its rain in millimetres is less than twice its temperature (Gaussen). One city does not stand for a whole region."],
};
const RATE = 1 / 1.3; // months in a second
const fields = settings({ place: oneOf(...ids), other: oneOf(...ids), compare: flag, dryShow: flag });
const month = range(1, 12);
const monthOf = (s, now) => Math.floor(mod(elapsed(s.clock, now, RATE), 12)) + 1;
const question = (quiz) => {
  const id = shuffled(ids.filter((one) => one !== quiz.id))[0];
  return { ...quiz, id, options: shuffled([id, ...shuffled(ids.filter((one) => one !== id)).slice(0, 3)]), wrong: [], done: false };
};
const isIds = (list) => Array.isArray(list) && list.length <= 4 && list.every((id) => ids.includes(id));
// Where this device is in the country of one of the places, the tool opens with that one.
const near = () => { const place = { GB: "london", IE: "london", EG: "cairo", BR: "manaus", IN: "mumbai", GL: "nuuk" }[userCountry()]; return place ? { place, other: "antalya" } : { place: "antalya", other: "erzurum" }; };
export const def = {
  id: "climate",
  words,
  initial: () => ({ ...near(), compare: false, dryShow: true, clock: started(stopped(6), serverNow()), quiz: null }),
  check: (s) => (fields.check(s) && goodClock(s.clock) && s.clock.at >= 0 && (s.quiz === null || (ids.includes(s.quiz.id) && isIds(s.quiz.options) && s.quiz.options.includes(s.quiz.id) && isIds(s.quiz.wrong) && typeof s.quiz.done === "boolean" && within(s.quiz.score, 0, 1e6) && within(s.quiz.all, 0, 1e6))) ? s : null),
  reduce(s, action, value) {
    const now = serverNow();
    switch (action) {
      case "start": return on(s) ? s : { ...s, clock: started(s.clock, now) };
      case "pause": return on(s) ? { ...s, clock: stopped(mod(elapsed(s.clock, now, RATE), 12)) } : s;
      case "month": return month.good(value) ? { ...s, clock: stopped(Math.round(value) - 0.5) } : s;
      case "quiz": return { ...s, compare: false, quiz: question({ id: null, score: 0, all: 0 }) };
      case "next": return s.quiz?.done ? { ...s, quiz: question(s.quiz) } : s;
      case "endQuiz": return s.quiz ? { ...s, quiz: null } : s;
      case "guess": {
        const q = s.quiz;
        if (!q || q.done || !q.options.includes(value) || q.wrong.includes(value)) return s;
        if (value !== q.id) return { ...s, quiz: { ...q, wrong: [...q.wrong, value] } };
        return { ...s, quiz: { ...q, done: true, all: q.all + 1, score: q.score + (q.wrong.length ? 0 : 1) } };
      }
      default: return fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const q = s.quiz;
    const play = runButton(w, on(s), !q);
    const step = { id: "month", type: "step", label: w("month"), value: monthOf(s, serverNow()), min: 1, max: 12, step: 1 };
    if (q) {
      return [
        { id: "guess", type: "choice", label: w("guess"), value: q.done ? q.id : q.wrong[q.wrong.length - 1] ?? "", options: q.options.map((id) => ({ id, label: w(places[id].kind) })) },
        { id: "next", type: "button", label: w("next"), main: true, disabled: !q.done }, { id: "endQuiz", type: "button", label: w("endQuiz") }, step,
      ];
    }
    return [play, ...fields.controls(s, w, ["place", "compare", s.compare && "other"]), { id: "quiz", type: "button", label: w("quiz"), icon: PiQuestionBold }, step, ...fields.controls(s, w, ["dryShow"])];
  },
};

const LOW = -20;
const SPAN = 60;
function Graph({ id, x, wide, most, now, s, letters, onMonth, name }) {
  const { t, p } = places[id];
  const [top, base] = [48, 292];
  const [left, right] = [x + 38, x + wide - 40];
  const each = (right - left) / 12;
  const Y = (temp) => base - ((temp - LOW) / SPAN) * (base - top);
  const R = (mm) => (mm / most) * (base - top);
  const X = (n) => left + each * (n + 0.5);
  return (
    <g>
      <T x={(left + right) / 2} y="26" >{name}</T>
      <T x={left - 32} y="34" anchor="start" size="s" color="#dc2626" className="lab-sc-wide" style={{ fontSize: 12 }}>°C</T><T x={right + 32} y="34" anchor="end" size="s" color="#1d4ed8" className="lab-sc-wide" style={{ fontSize: 12 }}>mm</T>
      {[-20, -10, 0, 10, 20, 30, 40].map((temp) => <g key={temp}><line x1={left} x2={right} y1={Y(temp)} y2={Y(temp)} stroke={temp === 0 ? "#94a3b8" : "#e2e8f0"} strokeWidth={temp === 0 ? 1.8 : 1} /><T x={left - 6} y={Y(temp) + 4} anchor="end" size="s" color="#dc2626" className="lab-sc-wide" style={{ fontSize: 12 }}>{temp}</T><T x={right + 6} y={Y(temp) + 4} anchor="start" size="s" color="#1d4ed8" className="lab-sc-wide" style={{ fontSize: 12 }}>{Math.round(((temp - LOW) / SPAN) * most)}</T></g>)}
      {t.map((temp, n) => (
        <Spot key={n} label={`${letters.long[n]}: ${temp} °C, ${p[n]} mm`} pressed={now === n + 1} onPress={onMonth && (() => onMonth(n + 1))}>
          <rect x={left + each * n} y={top} width={each} height={base - top + 28} fill={now === n + 1 ? "rgb(var(--brand-100))" : s.dryShow && isDry(temp, p[n]) ? "#fdeecb" : "transparent"} opacity={now === n + 1 ? 0.9 : 0.75} />
          <rect x={left + each * n + each * 0.16} y={base - R(p[n])} width={each * 0.68} height={R(p[n])} rx="3" fill={now === n + 1 ? "#1d4ed8" : "url(#ea-cl-rain)"} />
          <T x={X(n)} y={base + 19} size="s" style={{ fontWeight: now === n + 1 ? 800 : 500 }}>{letters.short[n]}</T>
        </Spot>
      ))}
      <g pointerEvents="none"><polyline points={t.map((temp, n) => `${X(n)},${Y(temp)}`).join(" ")} fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" /><polyline points={t.map((temp, n) => `${X(n)},${Y(temp)}`).join(" ")} fill="none" stroke="#dc2626" strokeWidth="4" strokeLinejoin="round" />{t.map((temp, n) => <circle key={n} cx={X(n)} cy={Y(temp)} r={now === n + 1 ? 8 : 4.5} fill="#dc2626" stroke="#fff" strokeWidth="2" />)}</g>
    </g>
  );
}

const Bush = ({ x, y, k, fill }) => <g transform={`translate(${x} ${y}) scale(${k})`} fill={fill}><circle cx="-11" cy="-7" r="10" /><circle cx="2" cy="-12" r="13" /><circle cx="14" cy="-6" r="9" /></g>;
const Broad = ({ x, y, k, fill }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-3 0L-2 -34H3L4 0Z" fill="#6b4a2b" /><g fill={fill}><circle cx="0" cy="-48" r="19" /><circle cx="-14" cy="-38" r="14" /><circle cx="14" cy="-38" r="14" /></g></g>;
const Palm = ({ x, y, k, fill }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-3 0Q2 -32 0 -62H4Q7 -30 4 0Z" fill="#7a5a35" />{[-150, -115, -65, -30, 5, 175].map((a) => <path key={a} d="M0 0Q16 -11 34 3Q16 -1 0 0Z" transform={`translate(2 -62) rotate(${a})`} fill={fill} stroke={fill} strokeWidth="3" />)}</g>;
// The place in one month: what grows there, how warm it is, what falls.
function Country({ id, n, time, hidden, number }) {
  const { t, p, plant } = places[id];
  const [temp, mm] = [t[n], p[n]];
  const snow = temp <= 1;
  const white = temp <= -1;
  const dry = isDry(temp, mm);
  const green = white ? "#dfe9ee" : dry ? "#9aa04f" : "#3f8f4d";
  const ground = white ? "#f1f6fa" : plant === "sand" ? "#ecd08c" : plant === "moss" ? "#8c9a68" : dry ? "#d3c27a" : "#7dbb62";
  const cover = clamp(mm / 120, 0, 1);
  const level = clamp((temp + 20) / 60, 0.02, 1) * 118;
  const plants = {
    maquis: [[574, 262, 1.1], [610, 272, 0.9], [652, 264, 1.2], [700, 274, 1]].map(([x, y, k]) => <Bush key={x} x={x} y={y} k={k} fill={white ? green : "#5b8a3c"} />),
    mixed: [<Broad key="1" x={584} y={264} k={1} fill={green} />, <Bush key="2" x={630} y={272} k={1} fill="#5b8a3c" />, <Broad key="3" x={684} y={266} k={0.9} fill={green} />],
    forest: [[566, 258, 0.9], [600, 268, 1.15], [640, 258, 1], [676, 270, 1.2], [712, 260, 0.95]].map(([x, y, k]) => <Broad key={x} x={x} y={y} k={k} fill={temp < 7 ? "#6f8f58" : "#2f7f45"} />),
    steppe: Array.from({ length: 24 }, (_, m) => <path key={m} d={`M${552 + m * 8} ${262 + noise(m) * 26}q-4 -10 -5 -15m5 15q0 -11 1 -18m-1 18q4 -9 7 -13`} stroke={white ? "#a8a37c" : dry ? "#b39b45" : "#6d9440"} strokeWidth="2" fill="none" />),
    meadow: [...Array.from({ length: 22 }, (_, m) => <path key={m} d={`M${552 + m * 9} ${266 + noise(m) * 20}q-3 -14 -5 -20m5 20q1 -16 2 -22m-2 22q4 -12 8 -17`} stroke={white ? "#c5cfc0" : "#4f8f43"} strokeWidth="2" fill="none" />), ...[586, 690].map((x) => <path key={x} d={`M${x} ${200}l17 52h-34z`} fill={white ? "#8fa99b" : "#2f6f48"} />)],
    sand: [<path key="1" d="M540 262Q590 226 640 262Z" fill="#e0bd72" />, <path key="2" d="M620 268Q690 222 760 268Z" fill="#d9b262" />, <Palm key="3" x={586} y={278} k={0.8} fill="#5c8a3f" />],
    jungle: [[560, 262, 1], [592, 274, 1.3], [634, 260, 1.1], [676, 276, 1.35], [714, 262, 1]].flatMap(([x, y, k], m) => [<Palm key={x} x={x} y={y} k={k} fill={dry ? "#7c9a45" : "#217a3c"} />, <Bush key={`b${x}`} x={x + 16} y={y + 6} k={0.9} fill={m % 2 ? "#2f8f4b" : "#3c9a55"} />]),
    moss: [...[[570, 274], [606, 264], [652, 276], [700, 266]].map(([x, y]) => <path key={x} d={`M${x - 20} ${y}q8 -13 20 -11t20 11z`} fill={white ? "#cfd8de" : "#8d9197"} />), ...[586, 630, 676, 716].map((x) => <ellipse key={x} cx={x} cy={280} rx="15" ry="5" fill={white ? "#e2eaef" : "#6f8a3c"} />)],
  }[plant];
  const drops = Math.round(Math.min(60, mm / 5 + (mm > 4 ? 3 : 0)));
  return (
    <g>
      <clipPath id="ea-cl-view"><rect x="536" y="14" width="254" height="306" rx="16" /></clipPath>
      <g clipPath="url(#ea-cl-view)">
        <rect x="536" y="14" width="254" height="306" fill="url(#ea-cl-sky)" /><rect x="536" y="14" width="254" height="306" fill="#64748b" opacity={cover * 0.5} />
        {hidden ? <><rect x="536" y="14" width="254" height="306" fill="rgb(var(--brand-100))" /><T x="640" y="206" size="l" color="rgb(var(--brand-600))" style={{ fontSize: 110 }}>?</T></> : (
          <>
            <g transform="translate(584 58)" opacity={1 - cover * 0.85}><Glow r={17 + clamp(temp, 0, 30) * 0.3} id="ea-cl-sun" /></g>
            {plant !== "sand" && plant !== "moss" && <path d="M536 240L590 190L632 226L690 176L760 232L790 214V260H536Z" fill={white ? "#dbe6ee" : "#8fb3a2"} />}
            <path d="M536 246Q620 234 700 244T790 240V320H536Z" fill={ground} />{plants}
            {cover > 0.1 && [[600, 62], [676, 50]].slice(0, cover > 0.5 ? 2 : 1).map(([x, y]) => <g key={x} fill={cover > 0.7 ? "#94a3b8" : "#f1f5f9"}><circle cx={x - 22} cy={y} r="15" /><circle cx={x} cy={y - 9} r="20" /><circle cx={x + 24} cy={y - 1} r="16" /><rect x={x - 37} y={y} width="76" height="15" rx="7" /></g>)}
            {Array.from({ length: drops }, (_, m) => { const y = mod(noise(m) * 220 + time * (snow ? 46 : 300), 220) + 76; const x = 544 + noise(m + 90) * 174; return snow ? <circle key={m} cx={x + Math.sin(time + m) * 5} cy={y} r="2.6" fill="#fff" /> : <line key={m} x1={x} x2={x - 2} y1={y} y2={y + 12} stroke="#2563eb" strokeWidth="2.2" strokeLinecap="round" opacity=".75" />; })}
          </>
        )}
      </g>
      <rect x="728" y="22" width="56" height="290" rx="14" fill="#fff" opacity=".92" />
      <rect x="748" y="34" width="16" height="130" rx="8" fill="#fff" stroke="#475569" strokeWidth="2.5" /><circle cx="756" cy="172" r="13" fill={temp < 0 ? "#3b82f6" : "#ef4444"} stroke="#475569" strokeWidth="2.5" /><rect x="752" y={162 - level} width="8" height={level + 4} fill={temp < 0 ? "#3b82f6" : "#ef4444"} />
      <T x="756" y="202" size="s" color="#b91c1c" style={{ fontWeight: 800 }} className="lab-sc-wide">{`${number(temp, 0)} °C`}</T>
      <path d="M740 212V288H772V212" fill="#f8fafc" stroke="#475569" strokeWidth="2.5" /><rect x="742" y={287 - Math.min(72, mm * 0.24)} width="28" height={Math.min(72, mm * 0.24)} fill="#3b82f6" />
      <T x="756" y="305" size="s" color="#1d4ed8" style={{ fontWeight: 800, fontSize: 12 }} className="lab-sc-wide">{`${mm} mm`}</T>
    </g>
  );
}

export default function Climate() {
  const tool = useTool(def);
  const { state: s, act, w } = tool;
  const number = useNumber(tool);
  const q = s.quiz;
  const id = q ? q.id : s.place;
  useRedraw(on(s) || !s.compare);
  const time = serverNow();
  const now = monthOf(s, time);
  const [short, long] = ["narrow", "long"].map((style) => { const format = new Intl.DateTimeFormat(tool.locale, { month: style, timeZone: "UTC" }); return Array.from({ length: 12 }, (_, n) => format.format(Date.UTC(2025, n, 15))); });
  const shown = s.compare && !q ? [id, s.other] : [id];
  const peak = Math.max(...shown.flatMap((one) => places[one].p));
  const most = [150, 300, 450, 600, 900].find((v) => v >= peak);
  const press = tool.watching ? null : (n) => act("month", n);
  const hidden = Boolean(q && !q.done);
  const sum = summary(id);
  const last = q?.wrong[q.wrong.length - 1];
  return (
    <Lab tool={tool} drag={s.quiz ? null : { x: { id: "month", span: s.compare ? 31 : 21, wrap: true } }} more={["dryShow", "month"]} note={w("note")}>
      {q ? (
        <div className="lab-sc-quiz" role="status" data-good={q.done || undefined}>
          {q.done ? <><em data-good><PiCheckCircleFill aria-hidden="true" />{w("right")}</em><b>{w(places[id].kind)}</b><span>{w(id)}</span></> : <><b>{w("ask")}</b>{last ? <em data-bad><PiXCircleFill aria-hidden="true" />{w("wrong", { name: w(places[last].kind) })}</em> : <span>{w("askText")}</span>}</>}
          <small>{w("score", { n: q.score, all: q.all })}</small>
        </div>
      ) : <p className="lab-sc-say"><b>{w(places[id].kind)}</b><span>{w(`${places[id].kind}Text`)}</span></p>}
      <Canvas width={800} height={330} label={w("graph", { name: hidden ? "?" : w(id) })}>
        <linearGradient id="ea-cl-rain" x2="0" y2="1"><stop offset="0" stopColor="#7cb8f5" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
        <linearGradient id="ea-cl-sky" x2="0" y2="1"><stop offset="0" stopColor="#6fbdec" /><stop offset="1" stopColor="#e6f5fd" /></linearGradient>
        {shown.map((one, n) => <Graph key={`${one}${n}`} id={one} x={n * 402 + 4} wide={shown.length > 1 ? 394 : 522} most={most} now={now} s={s} letters={{ short, long }} onMonth={press} name={hidden ? "?" : w(one)} />)}
        {shown.length === 1 && <Country id={id} n={now - 1} time={(time / 1000) % 100000} hidden={hidden} number={number} />}
      </Canvas>
      {shown.length > 1 ? (
        <Facts items={shown.flatMap((one, n) => { const total = summary(one); return [{ key: `t${n}`, label: `${w(one).split(" (")[0]}: ${w("mean")}`, value: `${number(total.mean, 0)} °C` }, { key: `p${n}`, label: `${w(one).split(" (")[0]}: ${w("rain")}`, value: `${number(total.rain, 0)} mm` }]; })} />
      ) : <Facts items={[{ label: long[now - 1], value: `${number(places[id].t[now - 1], 0)} °C, ${places[id].p[now - 1]} mm`, color: "rgb(var(--brand-600))" }, { label: w("mean"), value: `${number(sum.mean, 0)} °C` }, { label: w("span"), value: `${number(sum.span, 0)} °C` }, { label: w("rain"), value: `${number(sum.rain, 0)} mm` }, { label: w("dry"), value: number(sum.dry, 0) }]} />}
    </Lab>
  );
}
