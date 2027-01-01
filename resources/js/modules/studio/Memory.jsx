/* eslint-disable react/prop-types, react-refresh/only-export-components */
import { useEffect } from "react";
import { PiAirplaneDuotone, PiBirdDuotone, PiBooksDuotone, PiButterflyDuotone, PiCarDuotone, PiCatDuotone, PiDogDuotone, PiFishDuotone, PiFlowerDuotone, PiHouseDuotone, PiImageBold, PiMoonStarsDuotone, PiRabbitDuotone, PiSailboatDuotone, PiShuffleBold, PiStarDuotone, PiStudentDuotone, PiSunDuotone, PiTrashBold, PiTreeDuotone } from "react-icons/pi";
import { AskButton, IconButton, newId, pickPicture, Rows, Stage, useKitWords } from "../kit/ui";
import useTool from "../kit/useTool";
import { fitText, pairsIn } from "./cardmaker";
import { common, Podium, Tabs, TeamNames, Teams } from "./parts";
import { goodSeed, newSeed, rng, shuffle } from "./seeded";
import { addScore, goodTeams, makeTeams, nameTeam } from "./session";

const words = {
  ...common,
  count: ["Eş Sayısı", "Pairs"], mix: ["Yeniden Dağıt", "Deal Again"], mixAsk: ["Kartlar yeniden karıştırılsın mı? Puanlar sıfırlanır.", "Shuffle the cards again? The scores go back to zero."], ready: ["Hazır Set", "Ready Set"], readyAsk: ["Kartların yerine bu set gelsin mi?", "Replace the cards with this set?"],
  pictures: ["Resimler", "Pictures"], opposites: ["Zıt Anlamlılar", "Opposites"], synonyms: ["Eş Anlamlılar", "Synonyms"], times: ["Çarpım Tablosu", "Times Tables"], capitals: ["Başkentler", "Capitals"], foreign: ["İngilizce Kelimeler", "Spanish Words"],
  a: ["Birinci Kart", "First Card"], b: ["Eşi", "Its Pair"], image: ["Resim Ekle", "Add Picture"], noImage: ["Resmi Kaldır", "Remove Picture"], addPair: ["Eş Ekle", "Add Pair"], quick: ["Hızlı Ekle", "Quick Add"], quickHint: ["Her satıra bir eş: büyük = küçük", "One pair a line: big = small"], addThese: ["Ekle", "Add"],
  closed: ["Kapalı kart {n}", "Closed card {n}"], tries: ["Deneme: {n}", "Tries: {n}"], left: ["Kalan eş: {n}", "Pairs left: {n}"], done: ["Bütün eşler bulundu!", "All pairs found!"], doneIn: ["{n} denemede tamamlandı.", "Finished in {n} tries."], few: ["Oynamak için en az iki dolu eş gerekir.", "You need at least two finished pairs to play."],
  twoCards: ["İki kart açın. Eşleşirse sizin olur ve yeniden oynarsınız.", "Turn over two cards. If they match, you keep them and play again."], drawn: ["Resimli Eş", "Picture Pair"],
};
const ICONS = { cat: PiCatDuotone, dog: PiDogDuotone, fish: PiFishDuotone, bird: PiBirdDuotone, rabbit: PiRabbitDuotone, butterfly: PiButterflyDuotone, tree: PiTreeDuotone, flower: PiFlowerDuotone, sun: PiSunDuotone, star: PiStarDuotone, car: PiCarDuotone, boat: PiSailboatDuotone, plane: PiAirplaneDuotone, house: PiHouseDuotone, moon: PiMoonStarsDuotone, books: PiBooksDuotone, student: PiStudentDuotone };
const hues = ["#2563eb", "#d9480f", "#0f8a5f", "#be185d", "#7c3aed", "#b7791f"];
const lists = {
  tr: {
    opposites: "büyük=küçük|sıcak=soğuk|uzun=kısa|gece=gündüz|açık=kapalı|hızlı=yavaş|ağır=hafif|eski=yeni|dolu=boş|temiz=kirli|erken=geç|ileri=geri",
    synonyms: "okul=mektep|cevap=yanıt|soru=sual|yıl=sene|siyah=kara|beyaz=ak|misafir=konuk|hediye=armağan|doktor=hekim|öğrenci=talebe|kelime=sözcük|hatıra=anı",
    times: "3 × 4=12|6 × 7=42|8 × 8=64|5 × 9=45|7 × 8=56|4 × 6=24|9 × 9=81|3 × 7=21|6 × 9=54|5 × 7=35|8 × 4=32|9 × 7=63",
    capitals: "Türkiye=Ankara|Fransa=Paris|İtalya=Roma|Almanya=Berlin|İspanya=Madrid|Japonya=Tokyo|Mısır=Kahire|Yunanistan=Atina|Azerbaycan=Bakü|Portekiz=Lizbon|Kanada=Ottawa|Norveç=Oslo",
    foreign: "elma=apple|kitap=book|su=water|kapı=door|ağaç=tree|süt=milk|köpek=dog|güneş=sun|kalem=pencil|ev=house|kuş=bird|ekmek=bread",
  },
  en: {
    opposites: "big=small|hot=cold|long=short|night=day|open=closed|fast=slow|heavy=light|old=new|full=empty|clean=dirty|early=late|up=down",
    synonyms: "big=large|happy=glad|quick=fast|begin=start|angry=cross|small=little|finish=end|clever=smart|rich=wealthy|ill=sick|shut=close|gift=present",
    times: "3 × 4=12|6 × 7=42|8 × 8=64|5 × 9=45|7 × 8=56|4 × 6=24|9 × 9=81|3 × 7=21|6 × 9=54|5 × 7=35|8 × 4=32|9 × 7=63",
    capitals: "Türkiye=Ankara|France=Paris|Italy=Rome|Germany=Berlin|Spain=Madrid|Japan=Tokyo|Egypt=Cairo|Greece=Athens|Ireland=Dublin|Portugal=Lisbon|Canada=Ottawa|Norway=Oslo",
    foreign: "apple=manzana|book=libro|water=agua|door=puerta|tree=árbol|milk=leche|dog=perro|sun=sol|pencil=lápiz|house=casa|bird=pájaro|bread=pan",
  },
};
const SETS = ["pictures", "opposites", "synonyms", "times", "capitals", "foreign"];
const setOf = (id, lang) => (id === "pictures" ? Object.keys(ICONS).slice(0, 12).map((icon) => ({ id: newId(), a: "", b: "", icon })) : lists[lang][id].split("|").map((pair) => { const [a, b] = pair.split("="); return { id: newId(), a, b }; }));
const picture = (url) => (typeof url === "string" && /^data:image\/(png|jpeg|webp|gif);base64,/.test(url) && url.length < 400000 ? url : null);
const cleanPair = (one) => {
  const out = { id: typeof one?.id === "string" ? one.id.slice(0, 40) : newId(), a: String(one?.a ?? "").slice(0, 80), b: String(one?.b ?? "").slice(0, 80) };
  if (Object.hasOwn(ICONS, one?.icon ?? "")) out.icon = one.icon;
  for (const key of ["aImage", "bImage"]) if (picture(one?.[key])) out[key] = one[key];
  return out;
};
const face = (pair, side) => (pair.icon ? { icon: pair.icon } : { text: pair[side], image: pair[`${side}Image`] ?? null });
const whole = (pair) => Boolean(pair.icon || ((pair.a.trim() || pair.aImage) && (pair.b.trim() || pair.bImage)));
const MIN = 2;
const MAX = 12;

// The cards on the table: pair n gives cards n-a and n-b. Made from the seed.
export function deal(s) {
  const random = rng(s.seed);
  const pairs = shuffle(random, s.pairs.filter(whole)).slice(0, s.count);
  return shuffle(random, pairs.flatMap((pair) => ["a", "b"].map((side) => ({ pair: pair.id, face: face(pair, side) }))));
}
const same = (one, two) => one.pair === two.pair;
const fresh = (s) => ({ ...s, seed: newSeed(), open: [], found: {}, tries: 0, turn: 0, teams: s.teams.map((team) => ({ ...team, score: 0 })) });
export function tableOf(s) {
  const cards = deal(s);
  const taken = Object.keys(s.found).length;
  return { cards: cards.map((card, n) => { const by = s.found[card.pair]; return { face: by !== undefined || s.open.includes(n) ? card.face : null, by: by ?? null }; }), left: cards.length / 2 - taken, size: cards.length / 2, miss: s.open.length === 2 };
}

export const def = {
  id: "memory",
  words,
  initial: (lang) => ({ lang: lang === "tr" ? "tr" : "en", mode: "play", pairs: setOf("pictures"), count: 6, teams: makeTeams(2, lang), turn: 0, seed: newSeed(), open: [], found: {}, tries: 0 }),
  check(s) {
    if (!Array.isArray(s.pairs) || !goodTeams(s.teams, 1, 4) || !goodSeed(s.seed) || !Number.isInteger(s.count) || s.count < MIN || s.count > MAX || !Array.isArray(s.open) || !Number.isInteger(s.tries) || !Number.isInteger(s.turn) || !s.teams[s.turn]) return null;
    const out = {
      lang: s.lang === "tr" ? "tr" : "en", mode: s.mode === "edit" ? "edit" : "play", pairs: s.pairs.slice(0, 60).map(cleanPair), count: s.count, teams: s.teams, turn: s.turn, seed: s.seed, open: s.open.filter(Number.isInteger).slice(0, 2), tries: s.tries,
      found: Object.fromEntries(Object.entries(s.found ?? {}).filter(([, by]) => Number.isInteger(by) && by >= 0 && by < 4).slice(0, MAX)),
    };
    if (s.screen && Array.isArray(s.screen.cards)) out.screen = { ...s.screen, cards: s.screen.cards.slice(0, MAX * 2).map((card) => ({ by: Number.isInteger(card?.by) ? card.by : null, face: card?.face ? { text: String(card.face.text ?? ""), image: picture(card.face.image), ...(Object.hasOwn(ICONS, card.face.icon ?? "") ? { icon: card.face.icon } : {}) } : null })) };
    return out;
  },
  reduce(s, action, value) {
    switch (action) {
      case "mode": return ["play", "edit"].includes(value) && value !== s.mode ? { ...s, mode: value } : s;
      case "turn": {
        const cards = deal(s);
        const shown = s.open.length === 2 ? [] : s.open;
        const card = cards[value];
        if (!Number.isInteger(value) || !card || s.found[card.pair] !== undefined || shown.includes(value)) return s;
        // A miss still lies open: the next tap closes it and the turn goes on.
        const now = s.open.length === 2 ? { ...s, turn: (s.turn + 1) % s.teams.length } : s;
        if (!shown.length) return { ...now, open: [value] };
        const match = same(cards[shown[0]], card);
        if (!match) return { ...now, open: [shown[0], value], tries: s.tries + 1 };
        return { ...now, open: [], tries: s.tries + 1, found: { ...s.found, [card.pair]: s.turn }, teams: addScore(s.teams, s.turn, 1) };
      }
      case "settle": return s.open.length === 2 ? { ...s, open: [], turn: (s.turn + 1) % s.teams.length } : s;
      case "mix": return fresh(s);
      case "count": return Number.isInteger(value) && value >= MIN && value <= MAX && value !== s.count ? fresh({ ...s, count: value }) : s;
      case "teams": return [1, 2, 3, 4].includes(value) && value !== s.teams.length ? fresh({ ...s, teams: makeTeams(value, s.lang, s.teams) }) : s;
      case "team": return { ...s, teams: nameTeam(s.teams, value) };
      case "pairs": return Array.isArray(value) ? fresh({ ...s, pairs: value.slice(0, 60).map(cleanPair) }) : s;
      default: return SETS.includes(action) ? fresh({ ...s, pairs: setOf(action, s.lang), mode: "play" }) : s;
    }
  },
  controls: (s, w) => [
    { id: "mode", type: "choice", label: w("mode"), value: s.mode, options: ["play", "edit"].map((id) => ({ id, label: w(id) })) },
    { id: "mix", type: "button", label: w("mix"), icon: PiShuffleBold, main: true, confirm: s.tries > 0 && Object.keys(s.found).length < s.count ? w("mixAsk") : undefined },
    { id: "count", type: "step", label: w("count"), value: s.count, min: MIN, max: MAX }, { id: "teams", type: "choice", label: w("teams"), value: s.teams.length, options: [1, 2, 3, 4].map((id) => ({ id, label: String(id) })) },
    ...SETS.map((id) => ({ id, type: "button", label: w(id), confirm: w("readyAsk") })),
  ],
  quiet: ["mode", "settle"],
  secret: true,
  view: (s) => ({ ...s, mode: "play", pairs: [], open: [], found: {}, screen: tableOf(s) }),
};

function Face({ face: one }) {
  if (one.icon) { const Icon = ICONS[one.icon]; return <Icon aria-hidden="true" style={{ color: hues[Object.keys(ICONS).indexOf(one.icon) % hues.length] }} />; }
  return <>{one.image && <img src={one.image} alt="" />}{one.text && <b style={{ fontSize: `${fitText(one.text, 94, one.image ? 32 : 86, 26)}cqw` }}>{one.text}</b>}</>;
}
function Play({ tool, table }) {
  const { state: s, act, w } = tool;
  const { watching } = tool;
  useEffect(() => {
    if (s.open.length < 2 || watching) return undefined;
    const timer = setTimeout(() => act("settle"), 1700);
    return () => clearTimeout(timer);
  }, [s.open, watching, act]);
  if (table.size < 2) return <p className="kit-empty">{w("few")}</p>;
  if (!table.left) return <Podium teams={s.teams}>{s.teams.length === 1 && <p className="kit-big">{w("done")}</p>}<p>{w("doneIn", { n: s.tries })}</p></Podium>;
  const columns = { 2: 2, 3: 3, 4: 4, 5: 5, 6: 4, 7: 5, 8: 4, 9: 6, 10: 5, 11: 6, 12: 6 }[table.size];
  return (
    <>
      <Teams teams={s.teams} turn={s.teams.length > 1 ? s.turn : null} />
      <div className="su-memory" style={{ "--columns": columns, "--rows": Math.ceil((table.size * 2) / columns) }}>{table.cards.map((card, n) => (
        <button key={n} type="button" data-open={Boolean(card.face) || undefined} data-team={card.by ?? undefined} data-miss={(table.miss && card.face && card.by === null) || undefined} disabled={watching || card.by !== null} aria-label={card.face ? card.face.text || card.face.icon || w("drawn") : w("closed", { n: n + 1 })} onClick={() => act("turn", n)}>
          {card.face ? <span><Face face={card.face} />{card.by !== null && s.teams.length > 1 && <i>{card.by + 1}</i>}</span> : <em>{n + 1}</em>}
        </button>))}</div>
      <p className="su-over">{s.tries ? `${w("tries", { n: s.tries })} · ${w("left", { n: table.left })}` : w("twoCards")}</p>
    </>
  );
}
function Edit({ tool }) {
  const { state: s, act, w } = tool;
  const k = useKitWords();
  const side = (pair, change, key) => (
    <div className="su-card-side">
      <input className="tool-input" value={pair[key]} maxLength={80} aria-label={w(key)} placeholder={w(key)} onChange={(event) => change({ ...pair, [key]: event.target.value })} />
      {pair[`${key}Image`] ? <><img src={pair[`${key}Image`]} alt="" /><IconButton Icon={PiTrashBold} label={w("noImage")} onClick={() => change({ ...pair, [`${key}Image`]: null })} /></> : <IconButton Icon={PiImageBold} label={w("image")} onClick={() => pickPicture(k, (url) => change({ ...pair, [`${key}Image`]: url }), 360)} />}
    </div>
  );
  return (
    <div className="su-form">
      <TeamNames teams={s.teams} onName={(value) => act("team", value)} />
      <div className="su-chips" role="group" aria-label={w("ready")}>{SETS.map((id) => <AskButton key={id} label={w(id)} ask={w("readyAsk")} onYes={() => act(id)} />)}</div>
      <Quick w={w} onAdd={(more) => act("pairs", [...s.pairs, ...more])} />
      <Rows items={s.pairs} addLabel={w("addPair")} make={() => ({ id: newId(), a: "", b: "" })} onChange={(pairs) => act("pairs", pairs)} render={(pair, change) => {
        const Icon = ICONS[pair.icon];
        return Icon ? <p className="su-icon-pair"><Icon aria-hidden="true" /><Icon aria-hidden="true" /><span>{w("drawn")}</span></p> : <div className="su-fields">{side(pair, change, "a")}{side(pair, change, "b")}</div>;
      }} />
    </div>
  );
}
function Quick({ w, onAdd }) {
  const add = (event) => {
    event.preventDefault();
    const box = event.currentTarget.elements.quick;
    const found = pairsIn(box.value).filter((pair) => pair.a && pair.b);
    if (found.length) { onAdd(found); box.value = ""; }
  };
  return <form className="su-box" onSubmit={add}><label className="kit-field"><span className="kit-label">{w("quick")}</span><textarea name="quick" className="tool-input" rows={3} placeholder={w("quickHint")} /></label><div><button type="submit" className="chip">{w("addThese")}</button></div></form>;
}

export default function Memory() {
  const tool = useTool(def);
  const { state: s } = tool;
  const edit = s.mode === "edit" && !tool.watching;
  return (
    <Stage tool={tool} keep={edit} picture={!edit} controls={["mode", ...SETS]}>
      <Tabs tool={tool} />
      {edit ? <Edit tool={tool} /> : <Play tool={tool} table={tool.watching && s.screen ? s.screen : tableOf(s)} />}
    </Stage>
  );
}
