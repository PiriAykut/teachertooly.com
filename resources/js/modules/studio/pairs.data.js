// Ready pairs for the card tools, "one=other|one=other", in the language of the lesson.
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
export const PAIR_SETS = ["opposites", "synonyms", "times", "capitals", "foreign"];
export const pairsOf = (id, lang) => lists[lang === "tr" ? "tr" : "en"][id].split("|").map((pair) => { const [a, b] = pair.split("="); return { a, b }; });
// The names of the sets, [Turkish, English]; the foreign words are English ones in a Turkish lesson.
export const pairWords = {
  ready: ["Hazır Set", "Ready Set"], readyAsk: ["Kartların yerine bu set gelsin mi?", "Replace the cards with this set?"],
  opposites: ["Zıt Anlamlılar", "Opposites"], synonyms: ["Eş Anlamlılar", "Synonyms"], times: ["Çarpım Tablosu", "Times Tables"], capitals: ["Başkentler", "Capitals"], foreign: ["İngilizce Kelimeler", "Spanish Words"],
};
