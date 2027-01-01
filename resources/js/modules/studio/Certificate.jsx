/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { PiImageBold, PiTrashBold } from "react-icons/pi";
import { Paper, pickPicture, Stage, TextField, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { fitText } from "./cardmaker";
import { ClassButton, common, Pages, Side } from "./parts";
import { rng } from "./seeded";

const words = {
  ...common,
  design: ["Tasarım", "Design"], classic: ["Klasik", "Classic"], modern: ["Modern", "Modern"], stars: ["Yıldızlı", "Starry"], school: ["Okul", "School"], plain: ["Sade", "Plain"], tone: ["Renk", "Colour"],
  navy: ["Lacivert", "Navy"], red: ["Bordo", "Maroon"], green: ["Yeşil", "Green"], purple: ["Mor", "Purple"], gold: ["Altın", "Gold"],
  ready: ["Hazır Metin", "Ready Text"], success: ["Başarı", "Achievement"], thanks: ["Teşekkür", "Thanks"], reading: ["Okuma", "Reading"], behaviour: ["Örnek Davranış", "Kindness"], taking: ["Katılım", "Participation"],
  who: ["Kime", "For"], one: ["Tek Öğrenci", "One Student"], class: ["Bütün Liste", "Whole List"], name: ["Öğrencinin Adı", "Student's Name"], names: ["Öğrenciler (Her Satıra Bir Ad)", "Students (One Name A Line)"],
  lead: ["İsmin Üstündeki Yazı", "Line Above The Name"], body: ["Metin", "Text"], bodyHint: ["Metinde {ad} yazan yere öğrencinin adı gelir.", "Where the text says {name}, the student's name is put."], school_: ["Okul", "School"], date: ["Tarih", "Date"], signA: ["Sol İmza", "Left Signature"], signB: ["Sağ İmza", "Right Signature"],
  logo: ["Logo Ekle", "Add Logo"], noLogo: ["Logoyu Kaldır", "Remove Logo"], pages: ["{n} belge", "{n} certificates"],
};
const texts = {
  tr: {
    lead: "Sayın", signA: "Sınıf Öğretmeni", signB: "Okul Müdürü", name: "Elif Yılmaz", names: "Elif Yılmaz\nMert Demir\nZeynep Kaya",
    success: ["Başarı Belgesi", "Derslerindeki çalışkanlığı ve gösterdiği üstün başarı nedeniyle bu belgeyi almaya hak kazanmıştır."], thanks: ["Teşekkür Belgesi", "Sınıfımıza yaptığı değerli katkılar için kendisine teşekkür ederiz."], reading: ["Okuma Belgesi", "Okumaya gösterdiği ilgi ve bitirdiği kitaplar için bu belgeyle kutlarız."],
    behaviour: ["Örnek Öğrenci Belgesi", "Arkadaşlarına karşı nazik, yardımsever ve örnek davranışları için tebrik ederiz."], taking: ["Katılım Belgesi", "Etkinliğimize katılarak gösterdiği emek ve heyecan için teşekkür ederiz."],
  },
  en: {
    lead: "This certificate is proudly presented to", signA: "Class Teacher", signB: "Head Teacher", name: "Emma Johnson", names: "Emma Johnson\nLiam Brown\nOlivia Davis",
    success: ["Certificate Of Achievement", "for hard work and outstanding success in class."], thanks: ["Certificate Of Thanks", "with our gratitude for the valuable contribution to our class."], reading: ["Reading Award", "for the love of reading and for all the books finished this term."],
    behaviour: ["Kindness Award", "for being kind and helpful and setting a good example to others."], taking: ["Certificate Of Participation", "for taking part in our event with effort and enthusiasm."],
  },
};
const READY = ["success", "thanks", "reading", "behaviour", "taking"];
const DESIGNS = ["classic", "modern", "stars", "school", "plain"];
const tones = { navy: ["#1e3a6e", "#c9a227", "#eef3fb"], red: ["#7f1d34", "#c9a227", "#fdf2f4"], green: ["#14532d", "#d4a017", "#effaf2"], purple: ["#56248f", "#f0a81f", "#f6f0fd"], gold: ["#7a5208", "#c9952b", "#fdf8ea"] };
const FIELDS = { title: 80, lead: 120, body: 400, school: 120, date: 60, signA: 60, signB: 60, name: 80, names: 4000 };
const MOST = 60;
const logoOf = (url) => (typeof url === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && url.length < 800000 ? url : null);
const listOf = (s) => (s.who === "one" ? [s.name.trim()] : s.names.split("\n").map((name) => name.trim()).filter(Boolean).slice(0, MOST));

export const def = {
  id: "certificate",
  words,
  initial(lang) {
    const t = texts[lang === "tr" ? "tr" : "en"];
    return { lang: lang === "tr" ? "tr" : "en", design: "classic", tone: "navy", title: t.success[0], lead: t.lead, body: t.success[1], who: "one", name: t.name, names: t.names, school: "", date: new Intl.DateTimeFormat(lang, { dateStyle: "long" }).format(new Date()), signA: t.signA, signB: t.signB, logo: null };
  },
  check(s) {
    if (!DESIGNS.includes(s.design) || !tones[s.tone] || !["one", "class"].includes(s.who) || Object.keys(FIELDS).some((key) => typeof s[key] !== "string")) return null;
    return { lang: s.lang === "tr" ? "tr" : "en", design: s.design, tone: s.tone, who: s.who, ...Object.fromEntries(Object.entries(FIELDS).map(([key, max]) => [key, s[key].slice(0, max)])), logo: logoOf(s.logo) };
  },
  reduce(s, action, value) {
    if (FIELDS[action]) return typeof value === "string" && value !== s[action] ? { ...s, [action]: value.slice(0, FIELDS[action]) } : s;
    if (READY.includes(action)) { const [title, body] = texts[s.lang][action]; return { ...s, title, body }; }
    if (action === "design") return DESIGNS.includes(value) && value !== s.design ? { ...s, design: value } : s;
    if (action === "tone") return tones[value] && value !== s.tone ? { ...s, tone: value } : s;
    if (action === "who") return ["one", "class"].includes(value) && value !== s.who ? { ...s, who: value } : s;
    if (action === "logo") return { ...s, logo: logoOf(value) };
    return s;
  },
  controls: (s, w) => {
    const pick = (id, list) => ({ id, type: "choice", label: w(id), value: s[id], options: list.map((one) => ({ id: one, label: w(one) })) });
    return [pick("design", DESIGNS), pick("tone", Object.keys(tones)), ...READY.map((id) => ({ id, type: "button", label: w(id) })), pick("who", ["one", "class"]), { id: "title", type: "text", label: w("title"), value: s.title, max: 80 }, s.who === "one" && { id: "name", type: "text", label: w("name"), value: s.name, max: 80 }];
  },
  // The list of the class stays with the teacher; the class sees the first page.
  secret: true,
  view: (s) => ({ ...s, who: "one", name: listOf(s)[0] ?? "", names: "" }),
};

const W = 1123;
const H = 794;
const star = (x, y, r, turn = 0) => Array.from({ length: 10 }, (_, n) => { const a = turn + (n * Math.PI) / 5 - Math.PI / 2; const l = n % 2 ? r * 0.45 : r; return `${n ? "L" : "M"}${(x + l * Math.cos(a)).toFixed(1)} ${(y + l * Math.sin(a)).toFixed(1)}`; }).join("") + "Z";
// A seal with a ribbon, used by several designs.
const Seal = ({ x, y, ink, gold, r = 46 }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-r * 0.55} ${r * 0.5}L${-r * 0.85} ${r * 2}L${-r * 0.3} ${r * 1.65}L0 ${r * 2}L0 ${r * 0.6}Z`} fill={ink} /><path d={`M${r * 0.55} ${r * 0.5}L${r * 0.85} ${r * 2}L${r * 0.3} ${r * 1.65}L0 ${r * 2}L0 ${r * 0.6}Z`} fill={ink} opacity=".82" />
    <path d={Array.from({ length: 40 }, (_, n) => { const a = (n * Math.PI) / 20; const l = n % 2 ? r * 0.9 : r; return `${n ? "L" : "M"}${(l * Math.cos(a)).toFixed(1)} ${(l * Math.sin(a)).toFixed(1)}`; }).join("") + "Z"} fill={gold} />
    <circle r={r * 0.72} fill="none" stroke="#fff" strokeWidth="2.5" /><path d={star(0, 0, r * 0.5)} fill="#fff" />
  </g>
);
const corners = [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]];
function Back({ design, tone }) {
  const [ink, gold, soft] = tones[tone];
  const at = (x, y, a, b, children) => <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${a} ${b})`}>{children}</g>;
  if (design === "classic") return (
    <>
      <rect width={W} height={H} fill="#fffdf7" /><rect x="28" y="28" width={W - 56} height={H - 56} fill="none" stroke={ink} strokeWidth="10" /><rect x="44" y="44" width={W - 88} height={H - 88} fill="none" stroke={gold} strokeWidth="2.5" />
      {corners.map(([x, y, a, b]) => at(x, y, a, b, <g fill="none" stroke={gold} strokeWidth="3" strokeLinecap="round"><path d="M28 28H150V46H46V150H28Z" fill={ink} stroke="none" /><path d="M62 140C62 96 96 62 140 62M62 140C84 140 92 124 88 112C84 100 68 102 70 114M140 62C140 84 124 92 112 88C100 84 102 68 114 70" /><path d="M84 84L112 112" /><circle cx="118" cy="118" r="5" fill={gold} /></g>))}
      <Seal x={W / 2} y={H - 182} ink={ink} gold={gold} r={37} />
    </>
  );
  if (design === "modern") return (
    <>
      <rect width={W} height={H} fill="#fff" /><path d={`M0 0H330L0 400Z`} fill={ink} /><path d="M330 0H385L0 467V400Z" fill={gold} /><path d={`M${W} ${H}H${W - 330}L${W} ${H - 400}Z`} fill={ink} /><path d={`M${W - 330} ${H}H${W - 385}L${W} ${H - 467}V${H - 400}Z`} fill={gold} />
      <rect x="40" y="40" width={W - 80} height={H - 80} fill="none" stroke="#fff" strokeWidth="2" opacity=".55" /><Seal x={W - 135} y={95} ink={ink} gold={gold} r={48} />
    </>
  );
  if (design === "stars") {
    const random = rng(12);
    const dots = Array.from({ length: 210 }, () => [random() * W, random() * H, 7 + random() * 15, random() * 3]).filter(([x, y]) => (x < 64 || x > W - 64 || y < 50 || y > H - 50) && Math.abs(x - W / 2) > 70);
    return <><rect width={W} height={H} fill={soft} /><rect x="74" y="60" width={W - 148} height={H - 120} rx="34" fill="#fff" stroke={ink} strokeWidth="5" /><rect x="86" y="72" width={W - 172} height={H - 144} rx="25" fill="none" stroke={gold} strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" />{dots.map(([x, y, r, turn], n) => <path key={n} d={star(x, y, r, turn)} fill={n % 3 ? gold : ink} opacity={n % 3 ? 0.9 : 0.55} />)}<path d={star(W / 2, 62, 44)} fill={gold} stroke="#fff" strokeWidth="6" /></>;
  }
  if (design === "school") return (
    <>
      <rect width={W} height={H} fill="#fff" />
      {Array.from({ length: 24 }, (_, n) => <path key={n} d={`M0 ${120 + n * 28}H${W}`} stroke={soft} strokeWidth="2" />)}
      <rect width={W} height="26" fill={ink} /><rect y={H - 26} width={W} height="26" fill={ink} /><rect y="26" width={W} height="7" fill={gold} /><rect y={H - 33} width={W} height="7" fill={gold} />
      <g transform="translate(96 112) rotate(-32)"><rect x="-58" y="-11" width="100" height="22" fill={gold} /><rect x="-58" y="-3.5" width="100" height="7" fill="#fff" opacity=".35" /><path d="M42 -11L72 0L42 11Z" fill="#f5dcb8" /><path d="M62 -3.7L72 0L62 3.7Z" fill="#111827" /><rect x="-72" y="-11" width="14" height="22" rx="4" fill="#e88a9a" /></g>
      <g transform={`translate(${W - 108} 116)`}><path d="M0 -22C-14 -34 -40 -34 -58 -26V26C-40 18 -14 18 0 30C14 18 40 18 58 26V-26C40 -34 14 -34 0 -22Z" fill={ink} /><path d="M-4 -17C-16 -26 -36 -27 -50 -21V16C-36 11 -16 12 -4 20ZM4 -17C16 -26 36 -27 50 -21V16C36 11 16 12 4 20Z" fill="#fff" /><path d="M-42 -11C-32 -14 -20 -13 -11 -8M-42 0C-32 -3 -20 -2 -11 3M42 -11C32 -14 20 -13 11 -8M42 0C32 -3 20 -2 11 3" fill="none" stroke={ink} strokeWidth="2.5" opacity=".5" /></g>
      <Seal x={W / 2} y={H - 182} ink={ink} gold={gold} r={37} />
    </>
  );
  return <><rect width={W} height={H} fill="#fff" /><rect x="40" y="40" width={W - 80} height={H - 80} fill="none" stroke={ink} strokeWidth="1.5" /><path d={`M${W / 2 - 60} 40H${W / 2 + 60}`} stroke={gold} strokeWidth="8" /><path d={`M${W / 2 - 60} ${H - 40}H${W / 2 + 60}`} stroke={gold} strokeWidth="8" /></>;
}

function Page({ s, name }) {
  const [ink, gold] = tones[s.tone];
  const body = s.body.replaceAll("{ad}", name).replaceAll("{name}", name);
  return (
    <div className="su-certificate" data-design={s.design} style={{ "--ink": ink, "--gold": gold }}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><Back design={s.design} tone={s.tone} /></svg>
      <div>
        <div className="su-certificate-top">{s.logo && <img src={s.logo} alt="" />}{s.school && <p>{s.school}</p>}</div>
        <h1 style={{ fontSize: fitText(s.title, 800, 80, 58) }}>{s.title}</h1>
        <p className="su-certificate-lead">{s.lead}</p>
        <p className="su-certificate-name" style={{ fontSize: fitText(name || " ", 720, 90, 64) }}>{name || "\u00a0"}</p>
        <p className="su-certificate-body" style={{ fontSize: fitText(body, 690, 120, 24) }}>{body}</p>
      </div>
      <div className="su-certificate-foot"><span><i />{s.signA}</span><b>{s.date}</b><span><i />{s.signB}</span></div>
    </div>
  );
}

export default function Certificate() {
  const tool = useTool(def);
  const k = useKitWords();
  const { state: s, act, w } = tool;
  const names = listOf(s);
  const field = (key, rest) => <TextField label={w(key === "school" ? "school_" : key)} max={FIELDS[key]} value={s[key]} onChange={(value) => act(key, value)} {...rest} />;

  return (
    <Stage tool={tool} keep sheets landscape className="su-split" title={s.title} controls={false} aside={(
      <Side tool={tool} without={[...READY, "title", "name"]} after={(
        <>
          {field("title")}
          <div className="su-chips" role="group" aria-label={w("ready")}>{READY.map((id) => <button key={id} type="button" className="chip" onClick={() => act(id)}>{w(id)}</button>)}</div>
          {field("lead")}{field("body", { area: true, rows: 3 })}<p className="tool-hint">{w("bodyHint", { ad: "{ad}", name: "{name}" })}</p>
          {field("date")}{field("school")}{field("signA")}{field("signB")}
          <div className="su-chips"><button type="button" className="chip" onClick={() => pickPicture(k, (url) => act("logo", url), 500)}><PiImageBold aria-hidden="true" />{w("logo")}</button>{s.logo && <button type="button" className="chip" onClick={() => act("logo", null)}><PiTrashBold aria-hidden="true" />{w("noLogo")}</button>}</div>
        </>
      )}>
        {s.who === "one" ? field("name") : <>{field("names", { area: true, rows: 4 })}<div className="su-chips"><ClassButton onNames={(list) => act("names", list.join("\n"))} /><span className="kit-info">{w("pages", { n: names.length })}</span></div></>}
      </Side>
    )}>
      <Pages><Paper landscape pages={(names.length ? names : [""]).map((name, n) => <Page key={n} s={s} name={name} />)} /></Pages>
    </Stage>
  );
}
