/* eslint-disable react/prop-types, react-refresh/only-export-components */
import "./newhumanities.css";
import { useEffect, useRef, useState } from "react";
import { PiArrowCounterClockwiseBold, PiBackpackDuotone, PiBusDuotone, PiCookieDuotone, PiFilmSlateDuotone, PiForkKnifeDuotone, PiGameControllerDuotone, PiHouseLineDuotone, PiIceCreamDuotone, PiLightningDuotone, PiPiggyBankDuotone, PiScalesBold, PiShuffleBold, PiTShirtDuotone } from "react-icons/pi";
import { Canvas, Handle, stillness, useFrame } from "../kit/ui";
import useTool from "../kit/useTool";
import { CURRENCIES, currencyChoice, moneyFormat, signOf, userCurrency } from "../../utils/currencies";
import { balance, elasticity, eventAmount, eventIds, freshPlan, inMoney, kindOf, MIDDLE, MOVE, news, newsIds, offered, planIds, plans, priceOf, slopes, summary, SUPPLY, TOP, wanted } from "./market.logic";
import { clamp, flag, oneOf, range, settings, within } from "./science.logic";
import { Arrow, Facts, Lab, Slide, T, useNumber } from "./scienceParts";

const words = {
  money: ["Para Birimi", "Currency"],
  mode: ["Konu", "Topic"], budget: ["Bütçe Yap", "Make A Budget"], trade: ["Arz Ve Talep", "Supply And Demand"], plan: ["Bütçe", "Budget"], pocket: ["Haftalık Harçlık", "Weekly Pocket Money"], family: ["Aile Bütçesi (Aylık)", "Family Budget (Monthly)"],
  income: ["Gelir", "Income"], expenses: ["Gider", "Spending"], left: ["Kalan", "Left Over"], short: ["Bütçe Açığı", "Short By"], need: ["İhtiyaçlar", "Needs"], want: ["İstekler", "Wants"], save: ["Birikim", "Saving"],
  snack: ["Beslenme", "School Lunch"], travel: ["Ulaşım", "Travel"], supplies: ["Kırtasiye", "School Supplies"], games: ["Oyun Ve Eğlence", "Games And Fun"], treats: ["Dondurma Ve Çikolata", "Ice Cream And Sweets"], saving: ["Kumbara", "Savings"], rent: ["Kira", "Rent"], groceries: ["Mutfak", "Groceries"], bills: ["Faturalar", "Bills"], transport: ["Ulaşım", "Transport"], fun: ["Eğlence Ve Gezi", "Fun And Trips"], clothing: ["Yeni Giysiler", "New Clothes"],
  goal: ["Hedef: Almak İstediğimiz Şey", "Goal: What We Save For"], inWeeks: ["{n} haftada hedefe ulaşırsınız.", "You reach the goal in {n} weeks."], inMonths: ["{n} ayda hedefe ulaşırsınız.", "You reach the goal in {n} months."], noneLeft: ["Bütçe açık verirken birikim yapılamaz.", "You cannot save while you spend more than you have."], noGoal: ["Birikim yapmadan hedefe ulaşılamaz.", "Without saving you will not reach the goal."],
  event: ["Beklenmedik Olay", "Something Happens"], undoEvent: ["Olayı Kaldır", "Take The Event Away"], bike: ["Bisikletin lastiği patladı.", "A bicycle tyre burst."], gift: ["Bayramda harçlık ya da ikramiye geldi.", "A holiday gift or bonus came in."], school: ["Okul gezisi için para gerekti.", "A school trip has to be paid."], sale: ["Kullanılmayan eşyalar satıldı.", "Things no longer used were sold."], broken: ["Bir eşya bozuldu, onarılacak.", "Something broke and needs repair."],
  fine: ["Bütçe Denk", "The Budget Balances"], good: ["Para Artıyor", "There Is Money Left"], bad: ["Gider Gelirden Fazla!", "Spending Is More Than Income!"], fineText: ["Gelirin tamamı bir yere ayrıldı.", "All of the income has a place."], goodText: ["Kalan parayı birikime ekleyebilirsiniz.", "You can add what is left to your savings."], badText: ["Önce isteklerden kısmayı deneyin.", "Try cutting the wants first."],
  product: ["Ürün", "Product"], lemonade: ["Limonata", "Lemonade"], bread: ["Simit", "Bagels"], book: ["Defter", "Notebooks"], demand: ["Talep", "Demand"], supply: ["Arz", "Supply"], d: ["Talebin Kayması", "Shift Of Demand"], s: ["Arzın Kayması", "Shift Of Supply"], price: ["Fiyat", "Price"], amount: ["Miktar (günde)", "Quantity (a day)"],
  settle: ["Dengeye Getir", "Go To Balance"], clear: ["Eğrileri Sıfırla", "Lines Back To Start"], news: ["Haber", "News"], random: ["Rastgele Haber", "Random News"], slope: ["Talep Esnekliği", "How Demand Reacts"], low: ["Az Esnek", "Little"], normal: ["Orta", "Medium"], high: ["Çok Esnek", "Strongly"], ghost: ["İlk Eğrileri Göster", "Show The First Lines"],
  hot: ["Hava Çok Isındı", "A Heat Wave"], rain: ["Tatil Başladı, Okul Boş", "Holidays: The School Is Empty"], incomeUp: ["Alıcıların Geliri Arttı", "Buyers Earn More"], rival: ["Rakip Ürün Ucuzladı", "A Rival Product Got Cheaper"], harvest: ["Ham Madde Bollaştı", "Raw Materials Are Plentiful"], frost: ["Ham Madde Azaldı", "Raw Materials Are Scarce"], machine: ["Yeni Makine Alındı", "A New Machine"], cost: ["Üretim Maliyeti Arttı", "Making It Costs More"], none: ["Haber Yok", "No News"],
  "t.hot": ["Aynı fiyattan daha çok kişi almak ister: talep sağa kayar.", "More is wanted at every price: demand moves right."], "t.rain": ["Aynı fiyattan daha az kişi almak ister: talep sola kayar.", "Less is wanted at every price: demand moves left."], "t.income": ["Gelir artınca talep artar: eğri sağa kayar.", "With more income demand grows: the line moves right."], "t.rival": ["Alıcılar rakibe yönelir: talep sola kayar.", "Buyers go to the rival: demand moves left."],
  "t.harvest": ["Üretmek kolaylaşır: arz sağa kayar.", "It is easier to make: supply moves right."], "t.frost": ["Üretmek zorlaşır: arz sola kayar.", "It is harder to make: supply moves left."], "t.machine": ["Aynı maliyetle daha çok üretilir: arz sağa kayar.", "More is made for the same cost: supply moves right."], "t.cost": ["Her fiyattan daha az ürün sunulur: arz sola kayar.", "Less is offered at every price: supply moves left."],
  shortage: ["Kıtlık (Talep Fazlası)", "Shortage"], surplus: ["Arz Fazlası", "Surplus"], equal: ["Piyasa Dengede", "The Market Is In Balance"], shortageText: ["Fiyat düşük: {n} kişi eli boş döner. Fiyat yükselme eğilimindedir.", "The price is low: {n} buyers go home with nothing. The price tends to rise."], surplusText: ["Fiyat yüksek: {n} ürün elde kalır. Fiyat düşme eğilimindedir.", "The price is high: {n} pieces are not sold. The price tends to fall."], equalText: ["Satılmak istenen miktar, alınmak istenen miktara eşit.", "What sellers offer is just what buyers want."],
  wanted: ["Talep Edilen", "Wanted"], offered: ["Arz Edilen", "Offered"], sold: ["Satılan", "Sold"], takings: ["Toplam Satış Geliri", "Takings"], elastic: ["Esneklik (|e|)", "Elasticity (|e|)"], point: ["Denge", "Balance"], people: ["Almak İsteyenler", "Buyers"], goods: ["Satışa Sunulanlar", "On Sale"], pieces: ["Her simge 10 adet", "Each picture is 10"],
  graph: ["Arz ve talep grafiği", "Graph of supply and demand"], moveD: ["Talep eğrisini kaydır", "Move the demand line"], moveS: ["Arz eğrisini kaydır", "Move the supply line"], moveP: ["Fiyatı değiştir: {n}", "Change the price: {n}"], donut: ["Gelirin dağılımı", "Where the income goes"],
  hintTrade: ["Fiyat çizgisini ve eğrileri sürükleyin ya da bir haber seçin.", "Drag the price line and the curves, or choose some news."],
  noteBudget: ["Tutarlar örnektir; kendi yaşadığınız yere göre değiştirin. İhtiyaç ve istek ayrımı aileden aileye değişebilir. Yaygın bir öneri gelirin yaklaşık yarısını ihtiyaçlara, %30’unu isteklere, %20’sini birikime ayırmaktır; herkes için uygun olmayabilir.", "The amounts are examples; change them to suit where you live. What is a need or a want differs between families. A common rule of thumb is about half for needs, 30% for wants and 20% for saving; it does not suit everyone."],
  noteTrade: ["Model tek bir ürünün rekabetçi piyasasını doğru çizgilerle gösterir; gerçek eğriler düz değildir ve fiyat hemen dengeye gelmez. Dengenin altında belirlenen tavan fiyat kıtlığa, üstünde belirlenen taban fiyat arz fazlasına yol açar: fiyat çizgisini sürükleyerek deneyin.", "The model shows a competitive market for one product with straight lines; real curves bend and prices take time. A price ceiling below the balance causes a shortage, a price floor above it a surplus: try it with the price line."],
};
const fields = settings({ mode: oneOf("budget", "trade"), plan: oneOf(...planIds), product: oneOf("lemonade", "bread", "book"), slope: oneOf(...Object.keys(slopes)), ghost: flag, d: range(-MOVE, MOVE, 1), s: range(-MOVE, MOVE, 1), price: range(1, 19, 0.5) });
const goodBudget = ({ most, goalMost, items }, b) => b && within(b.income, 0, most) && within(b.goal, 0, goalMost) && b.items && Object.keys(b.items).sort().join() === Object.keys(items).sort().join() && Object.values(b.items).every((n) => within(n, 0, most));
const named = (w, id) => w(id === "income" ? "incomeUp" : id);

export const def = {
  id: "market",
  words,
  initial: (lang) => ({ mode: "trade", plan: "pocket", money: userCurrency(lang), pocket: freshPlan("pocket", userCurrency(lang)), family: freshPlan("family", userCurrency(lang)), event: null, product: "lemonade", d: 0, s: 0, price: 6, slope: "normal", ghost: true, news: null }),
  check: (saved) => {
    // Works made before there were more currencies than two.
    const s = { ...saved, money: { "₺": "TRY", $: "USD" }[saved.money] ?? saved.money };
    return fields.check(s) && Object.hasOwn(CURRENCIES, s.money) && planIds.every((id) => goodBudget(plans[s.money][id], s[id])) && (s.event === null || eventIds.includes(s.event)) && (s.news === null || newsIds.includes(s.news)) ? s : null;
  },
  reduce(s, action, value) {
    const now = s[s.plan];
    const { most, goalMost, step } = plans[s.money][s.plan];
    if (action.startsWith("item:")) {
      const item = action.slice(5);
      return Object.hasOwn(now.items, item) && Number.isFinite(value) && clamp(value, 0, most) !== now.items[item] ? { ...s, [s.plan]: { ...now, items: { ...now.items, [item]: clamp(value, 0, most) } } } : s;
    }
    switch (action) {
      case "income": return Number.isFinite(value) ? { ...s, [s.plan]: { ...now, income: clamp(value, 0, most) } } : s;
      case "goal": return Number.isFinite(value) ? { ...s, [s.plan]: { ...now, goal: clamp(value, 0, goalMost) } } : s;
      case "money": return value === s.money || !Object.hasOwn(CURRENCIES, value) ? s : { ...s, money: value, ...Object.fromEntries(planIds.map((id) => [id, inMoney(id, s[id], s.money, value)])) };
      case "plan": { const next = fields.put(s, action, value); return next === s ? s : { ...next, event: null }; }
      case "event": { const list = eventIds.filter((id) => id !== s.event && (id !== "bike" || s.plan === "pocket")); return { ...s, event: list[Math.floor(Math.random() * list.length)] }; }
      case "undoEvent": return s.event ? { ...s, event: null } : s;
      case "settle": return { ...s, price: Number(balance(s.d, s.s, s.slope).price.toFixed(2)) };
      case "clear": return { ...s, d: 0, s: 0, price: MIDDLE.price, news: null };
      case "random": case "news": {
        const id = action === "news" ? value : newsIds.filter((one) => one !== s.news)[Math.floor(Math.random() * (newsIds.length - (s.news ? 1 : 0)))];
        if (!newsIds.includes(id)) return value === "none" ? { ...s, d: 0, s: 0, news: null } : s;
        // The old price stays for a moment: the gap it makes is the point of the lesson.
        return { ...s, d: news[id].d, s: news[id].s, price: MIDDLE.price, news: id };
      }
      case "d": case "s": { const next = fields.put(s, action, Number.isFinite(value) ? Math.round(value) : value); return next === s ? s : { ...next, news: null }; }
      default: return step && fields.put(s, action, value);
    }
  },
  controls(s, w) {
    const { most, step, goalMost, items } = plans[s.money][s.plan];
    const sign = signOf(s.money);
    const money = currencyChoice("money", w("money"), s.money, w.site ?? w.lang);
    if (s.mode === "budget") {
      return [
        ...fields.controls(s, w, ["mode", "plan"]), money,
        { id: "event", type: "button", label: w("event"), icon: PiShuffleBold, main: true }, s.event && { id: "undoEvent", type: "button", label: w("undoEvent") },
        { id: "income", type: "step", label: `${w("income")} (${sign})`, value: s[s.plan].income, min: 0, max: most, step },
        ...Object.keys(items).map((id) => ({ id: `item:${id}`, type: "step", label: `${w(id)} (${sign})`, value: s[s.plan].items[id], min: 0, max: most, step })),
        { id: "goal", type: "step", label: `${w("goal")} (${sign})`, value: s[s.plan].goal, min: 0, max: goalMost, step },
      ];
    }
    return [
      ...fields.controls(s, w, ["mode"]), money,
      { id: "settle", type: "button", label: w("settle"), icon: PiScalesBold, main: true },
      { id: "news", type: "choice", label: w("news"), value: s.news ?? "none", options: ["none", ...newsIds].map((id) => ({ id, label: named(w, id) })) },
      { id: "clear", type: "button", label: w("clear"), icon: PiArrowCounterClockwiseBold, disabled: !s.d && !s.s && s.price === MIDDLE.price },
      ...fields.controls(s, w, ["product", "slope", "ghost", "price", "d", "s"]),
    ];
  },
};

// An amount of money, with no more decimals than it needs.
const useMoney = ({ locale }, cur) => (n) => moneyFormat(locale, cur, Number.isInteger(n) ? 0 : CURRENCIES[cur].digits).format(n);
// A number that glides to its new value, so that the eye can follow what moved.
function useGlide(goal) {
  const [at, setAt] = useState(goal);
  const near = Math.abs(goal - at) < 0.02;
  const quiet = useRef(stillness());
  useFrame(!near && !quiet.current, (seconds) => setAt((old) => (Math.abs(goal - old) < 0.02 ? goal : old + (goal - old) * Math.min(1, seconds * 7))));
  useEffect(() => { if (quiet.current) setAt(goal); }, [goal]);
  return near || quiet.current ? goal : at;
}

// --- Supply and demand ----------------------------------------------------
const X = (amount) => 62 + amount * 4.1;
const Y = (price) => 352 - price * 16.4;
const Person = ({ x, y, got }) => <g transform={`translate(${x} ${y})`} opacity={got ? 1 : 0.95}><circle cy="-15" r="7" fill={got ? "#f3c49c" : "#e7cdb9"} stroke={got ? "none" : "#dc2626"} strokeWidth="1.500" /><path d="M-10 8V0Q-9 -7 0 -7T10 0V8Z" fill={got ? "#3b82f6" : "#fecaca"} stroke={got ? "none" : "#dc2626"} strokeWidth="1.500" /></g>;
const goods = {
  lemonade: <><path d="M-7 -14H7L5 8H-5Z" fill="#ffe96b" stroke="#d3a514" strokeWidth="1.500" /><path d="M-6.500 -9H6.500" stroke="#fff" strokeWidth="2" /><path d="M2 -14L6 -22" stroke="#e2473b" strokeWidth="2.500" strokeLinecap="round" /><circle cx="-5" cy="-14" r="5" fill="#ffd21f" stroke="#d3a514" /></>,
  bread: <><circle cy="-4" r="8" fill="none" stroke="#b86a25" strokeWidth="7.500" /><circle cy="-4" r="8" fill="none" stroke="#d98d3c" strokeWidth="4.500" strokeDasharray="3 3" /></>,
  book: <><rect x="-9" y="-17" width="18" height="24" rx="2" fill="#5b8def" /><rect x="-9" y="-17" width="4" height="24" fill="#2f5fb8" /><rect x="-2" y="-11" width="8" height="5" rx="1" fill="#fff" /></>,
};
function Trade({ tool }) {
  const { state: s, act, w, watching } = tool;
  const number = useNumber(tool);
  const [d, k, price] = [useGlide(s.d), useGlide(s.s), useGlide(s.price)];
  const held = useRef(null);
  const even = balance(s.d, s.s, s.slope);
  const [want, offer] = [wanted(s.price, s.d, s.slope), offered(s.price, s.s)];
  const gap = want - offer;
  const state = Math.abs(gap) < 1.5 ? "equal" : gap > 0 ? "shortage" : "surplus";
  const written = useMoney(tool, s.money);
  const unit = priceOf(s.money);
  const money = (n) => written(Number((n * unit).toFixed(2)));
  // On the graph the numbers must stay short: 10.000 → 10K.
  const brief = (n, most = 1) => new Intl.NumberFormat(tool.locale, { maximumFractionDigits: most, ...(unit >= 1000 ? { notation: "compact" } : {}) }).format(n * unit);
  const slope = slopes[s.slope];
  // The lines from one edge of the graph to the other.
  const demand = (shift) => [0, TOP.price].map((p) => [MIDDLE.amount + shift - slope * (p - MIDDLE.price), p]);
  const supply = (shift) => [0, TOP.price].map((p) => [MIDDLE.amount + shift + SUPPLY * (p - MIDDLE.price), p]);
  const path = (list) => `M${list.map(([q, p]) => `${X(q)} ${Y(p)}`).join("L")}`;
  // The handles stand on the lines, where the other line is far away.
  const grip = { d: 4, s: 16 };
  const gripX = { d: X(MIDDLE.amount + d - slope * (grip.d - MIDDLE.price)), s: X(MIDDLE.amount + k + SUPPLY * (grip.s - MIDDLE.price)) };
  const [qd, qs] = [wanted(price, d, s.slope), offered(price, k)];
  const point = (type, { x, y }) => {
    if (type === "down") {
      held.current = ["d", "s"].map((id) => ({ id, far: Math.hypot(x - gripX[id], y - Y(grip[id])) })).find(({ far }) => far < 32) ?? (Math.abs(y - Y(price)) < 26 || x < 62 ? { id: "price" } : null);
      if (!held.current) return false;
      held.current.from = { x, d: s.d, s: s.s };
    } else if (type === "up") { held.current = null; return undefined; }
    const { id, from } = held.current ?? {};
    if (id === "price") act("price", clamp(Math.round(((352 - y) / 16.4) * 2) / 2, 1, 19));
    else if (id) act(id, from[id] + (x - from.x) / 4.1);
    return undefined;
  };
  const Row = ({ y, n, label, children, over }) => <g transform={`translate(0 ${y})`}><T x="556" y="0" anchor="start" size="s" style={{ fontWeight: 700 }} className="lab-sc-wide">{label}</T><T x="651" y="0" size="s" style={{ fontWeight: 800 }} className="lab-nh-slim">{label.split(": ")[1]}</T>{Array.from({ length: Math.min(12, Math.round(n / 10)) }, (_, at) => <g key={at} transform={`translate(${570 + (at % 6) * 31} ${33 + Math.floor(at / 6) * 38})`}>{children(at >= Math.round(over / 10))}</g>)}</g>;
  return (
    <>
      <p className="lab-sc-say" role="status" data-tone={state === "equal" ? "good" : "bad"}><b>{w(state)}</b><span>{w(`${state}Text`, { n: number(Math.abs(gap), 0) })}</span>{s.news && <span className="lab-nh-news"><strong>{named(w, s.news)}:</strong> {w(`t.${s.news}`)}</span>}</p>
      <Canvas width={760} height={394} label={w("graph")} onPoint={watching ? undefined : point}>
        <clipPath id="lab-nh-graph"><rect x="62" y="24" width="470" height="328" /></clipPath>
        <rect x="62" y="24" width="470" height="328" fill="#f8fafc" />
        {[5, 10, 15, 20].map((p) => <g key={p}><line x1="62" x2="532" y1={Y(p)} y2={Y(p)} stroke="#e2e8f0" /><T x="54" y={Y(p) + 5} anchor="end" size="s" soft>{brief(p)}</T></g>)}
        {[20, 40, 60, 80, 100].map((q) => <g key={q}><line x1={X(q)} x2={X(q)} y1="24" y2="352" stroke="#e2e8f0" /><T x={X(q)} y="371" size="s" soft>{q}</T></g>)}
        <g clipPath="url(#lab-nh-graph)">
          {state !== "equal" && <rect x={X(Math.min(qd, qs))} y={Y(price) - 9} width={Math.abs(qd - qs) * 4.1} height="18" fill={gap > 0 ? "#dc2626" : "#f59e0b"} opacity=".32" />}
          {s.ghost && (s.d || s.s) ? <g strokeDasharray="7 7" strokeWidth="2.500" fill="none" opacity=".55">{s.d !== 0 && <path d={path(demand(0))} stroke="#2563eb" />}{s.s !== 0 && <path d={path(supply(0))} stroke="#15803d" />}</g> : null}
          <path d={path(demand(d))} stroke="#2563eb" strokeWidth="5" /><path d={path(supply(k))} stroke="#15803d" strokeWidth="5" />
          <path d={`M62 ${Y(even.price)}H${X(even.amount)}V352`} stroke="#7c3aed" strokeWidth="2" strokeDasharray="4 6" fill="none" />
        </g>
        {s.ghost && s.d !== 0 && <Arrow x1={X(MIDDLE.amount - slope * (17 - 10)) + Math.sign(s.d) * 8} y1={Y(17)} x2={X(MIDDLE.amount - slope * 7 + d)} y2={Y(17)} color="#2563eb" width={3} head={11} />}
        {s.ghost && s.s !== 0 && <Arrow x1={X(MIDDLE.amount - 30) + Math.sign(s.s) * 8} y1={Y(4)} x2={X(MIDDLE.amount - 30 + k)} y2={Y(4)} color="#15803d" width={3} head={11} />}
        <Arrow x1={62} y1={352} x2={62} y2={10} color="#475569" width={3} /><Arrow x1={62} y1={352} x2={546} y2={352} color="#475569" width={3} />
        <T x="74" y="20" anchor="start" size="s">{`${w("price")} (${signOf(s.money)})`}</T><T x="532" y="388" anchor="end" size="s">{w("amount")}</T>
        <circle cx={X(even.amount)} cy={Y(even.price)} r="9" fill="#7c3aed" stroke="#fff" strokeWidth="3" /><T x={X(even.amount)} y={Y(even.price) - 17} halo color="#6d28d9" size="s" style={{ fontWeight: 800 }}>{`${w("point")} ${brief(even.price)}`}</T>
        <line x1="62" x2="532" y1={Y(price)} y2={Y(price)} stroke="#dc2626" strokeWidth="3" />
        {[[qd, "#2563eb"], [qs, "#15803d"]].map(([q, color]) => q <= TOP.amount && <circle key={color} cx={X(q)} cy={Y(price)} r="6" fill="#fff" stroke={color} strokeWidth="4" />)}
        <Handle x={62} y={Y(price)} label={w("moveP", { n: money(s.price) })} onKey={(dx, dy) => act("price", s.price + (dx - dy) * 0.5)}><rect x="-50" y="-15" width="58" height="30" rx="10" fill="#dc2626" stroke="#fff" strokeWidth="2.500" /><T x="-21" y="6" color="#fff" style={{ fontWeight: 800, fontSize: brief(price).length > 4 ? 13 : undefined }}>{brief(price)}</T></Handle>
        {[["d", "#2563eb", "demand", "moveD"], ["s", "#15803d", "supply", "moveS"]].map(([id, color, name, label]) => gripX[id] < 540 && gripX[id] > 66 && <Handle key={id} x={gripX[id]} y={Y(grip[id])} label={w(label)} onKey={(dx) => act(id, s[id] + dx)}><circle r="17" fill={color} stroke="#fff" strokeWidth="3" /><path d="M-9 0l5 -5v10zM9 0l-5 -5v10z" fill="#fff" /><T x={id === "d" ? 22 : -22} y={id === "d" ? -16 : -14} anchor={id === "d" ? "start" : "end"} halo color={color} style={{ fontWeight: 800 }}>{w(name)}</T></Handle>)}
        <rect x="548" y="24" width="206" height="328" rx="14" fill="#fdf8ec" />
        <Row y={48} n={want} over={offer} label={`${w("people")}: ${number(want, 0)}`}>{(late) => <Person x={0} y={0} got={!late} />}</Row>
        <path d="M552 166H750" stroke="#b9803f" strokeWidth="7" /><path d="M548 162H754L746 148H556Z" fill="#e2604a" /><path d="M576 148L570 162h22l3 -14zM616 148L613 162h22l1 -14zM656 148v14h22l-3 -14zM697 148l4 14h22l-6 -14z" fill="#fff" />
        <Row y={194} n={offer} over={want} label={`${w("goods")}: ${number(offer, 0)}`}>{(late) => <g opacity={late ? 0.45 : 1}>{goods[s.product]}{late && <path d="M-11 10H11" stroke="#f59e0b" strokeWidth="3.500" />}</g>}</Row>
        <T x="651" y="340" size="s" soft className="lab-sc-wide">{w("pieces")}</T>
      </Canvas>
      <Facts items={[{ label: w("wanted"), value: number(want, 0), color: "#2563eb" }, { label: w("offered"), value: number(offer, 0), color: "#15803d" }, { label: w("sold"), value: number(Math.min(want, offer), 0) }, { label: w("takings"), value: money(s.price * Math.min(want, offer)) }, { label: w("elastic"), value: want > 0 ? number(elasticity(s.price, s.d, s.slope), 2) : "—" }]} />
    </>
  );
}

// --- Budget ---------------------------------------------------------------
const icons = { snack: PiCookieDuotone, travel: PiBusDuotone, supplies: PiBackpackDuotone, games: PiGameControllerDuotone, treats: PiIceCreamDuotone, saving: PiPiggyBankDuotone, rent: PiHouseLineDuotone, groceries: PiForkKnifeDuotone, bills: PiLightningDuotone, transport: PiBusDuotone, fun: PiFilmSlateDuotone, clothing: PiTShirtDuotone };
const tones = { need: "#2f7dc4", want: "#e58a2b", save: "#2f9e63" };
const arc = (from, to, r, thick) => {
  const at = (part, radius) => [Math.sin(part * 2 * Math.PI) * radius, -Math.cos(part * 2 * Math.PI) * radius].map((v) => v.toFixed(2)).join(" ");
  const end = Math.min(to, from + 0.9999);
  const big = end - from > 0.5 ? 1 : 0;
  return `M${at(from, r)}A${r} ${r} 0 ${big} 1 ${at(end, r)}L${at(end, r - thick)}A${r - thick} ${r - thick} 0 ${big} 0 ${at(from, r - thick)}Z`;
};
function Budget({ tool }) {
  const { state: s, act, w, watching } = tool;
  const plan = s[s.plan];
  const { most, step, goalMost } = plans[s.money][s.plan];
  const extra = s.event ? eventAmount(s.plan, plan.income, s.event, s.money) : 0;
  const all = summary(s.plan, { ...plan, income: plan.income + extra });
  const money = useMoney(tool, s.money);
  const state = all.left < 0 ? "bad" : all.left === 0 ? "fine" : "good";
  const size = Math.max(all.need + all.want + all.save, plan.income + extra, 1);
  let from = 0;
  const slices = Object.entries(plan.items).filter(([, amount]) => amount > 0).map(([id, amount]) => { const one = { id, amount, from, to: from + amount / size }; from = one.to; return one; });
  const percent = new Intl.NumberFormat(tool.locale, { style: "percent", maximumFractionDigits: 0 });
  const filled = all.turns ? Math.min(1, all.save / Math.max(1, plan.goal)) : 0;
  return (
    <>
      <p className="lab-sc-say" role="status" data-tone={state === "bad" ? "bad" : "good"}><b>{w(state)}</b><span>{w(`${state}Text`)}</span>{s.event && <span className="lab-nh-news"><strong>{w(s.event)}</strong> {extra > 0 ? "+" : "−"}{money(Math.abs(extra))}</span>}</p>
      <div className="lab-nh-budget">
        <div className="lab-nh-chart">
          <svg viewBox="-112 -112 224 224" role="img" aria-label={w("donut")}>
            <circle r="92" fill="none" stroke="#e8edf3" strokeWidth="34" />
            {slices.map(({ id, from: a, to, amount }) => { const mid = ((a + to) / 2) * 2 * Math.PI; const Icon = icons[id]; return <g key={id}><path d={arc(a, to, 109, 34)} fill={tones[kindOf(s.plan, id)]} stroke="#fff" strokeWidth="2.500" />{amount / size > 0.07 && <Icon x={Math.sin(mid) * 92 - 11} y={-Math.cos(mid) * 92 - 11} width="22" height="22" color="#fff" />}</g>; })}
            <text y="-20" textAnchor="middle" className="lab-nh-small">{w(all.left < 0 ? "short" : "left")}</text>
            <text y="14" textAnchor="middle" className="lab-nh-sum" data-bad={all.left < 0 || undefined}>{money(Math.abs(all.left))}</text>
            <text y="40" textAnchor="middle" className="lab-nh-small">{`${w("expenses")}: ${money(all.spent)}`}</text>
          </svg>
          <ul>{["need", "want", "save"].map((kind) => <li key={kind} style={{ "--c": tones[kind] }}><i />{w(kind)}<b>{percent.format(all[kind] / Math.max(1, plan.income + extra))}</b></li>)}</ul>
        </div>
        <div className="lab-nh-items">
          {Object.entries(plan.items).map(([id, amount]) => { const Icon = icons[id]; return <div key={id} style={{ "--c": tones[kindOf(s.plan, id)] }}><Icon aria-hidden="true" />{watching ? <p>{w(id)} <b>{money(amount)}</b></p> : <Slide label={w(id)} value={amount} min={0} max={Math.max(amount, Math.round((most * 0.4) / step) * step)} step={step} show={money} onChange={(value) => act(`item:${id}`, value)} />}</div>; })}
        </div>
      </div>
      <div className="lab-nh-goal">
        <PiPiggyBankDuotone aria-hidden="true" />
        <div>{!watching && <Slide label={w("goal")} value={plan.goal} min={0} max={goalMost} step={step * 10} show={money} onChange={(value) => act("goal", value)} />}<p>{all.turns === null ? w(all.left < 0 ? "noneLeft" : "noGoal") : w(s.plan === "pocket" ? "inWeeks" : "inMonths", { n: all.turns })}</p><span><i style={{ width: `${filled * 100}%` }} /></span></div>
      </div>
    </>
  );
}

export default function Market() {
  const tool = useTool(def);
  const { state: s, w } = tool;
  const trade = s.mode === "trade";
  const own = [...Object.keys(plans[s.money][s.plan].items).map((id) => `item:${id}`), "goal"];
  return (
    <Lab tool={tool} drag={{ y: "price" }} without={trade ? ["price", "d", "s"] : own} more={["product", "slope", "ghost"]} hint={trade ? w("hintTrade") : undefined} note={w(trade ? "noteTrade" : "noteBudget")} title={w(s.mode)}>
      {trade ? <Trade tool={tool} /> : <Budget tool={tool} />}
    </Lab>
  );
}
