// The countries of the map (pages/admin/worldMap.data.js): continent, capital, longitude and
// latitude of the capital. "English~Turkish" where the two differ. After the numbers:
//   !  no question is asked about the capital (it is disputed, shared or being moved)
//   t  a territory: part of another state, never asked about
// A country is filed under the continent most of it, or its capital, is in as school atlases
// usually have it: a simplification for Türkiye, Russia, Kazakhstan, Egypt and others.
const rows = `
AE AS Abu Dhabi~Abu Dabi 54.37 24.45
AF AS Kabul~Kâbil 69.17 34.53
AL EU Tirana~Tiran 19.82 41.33
AM AS Yerevan~Erivan 44.51 40.18
AO AF Luanda 13.23 -8.84
AR SA Buenos Aires -58.38 -34.60
AT EU Vienna~Viyana 16.37 48.21
AU OC Canberra 149.13 -35.28
AZ AS Baku~Bakü 49.87 40.41
BA EU Sarajevo~Saraybosna 18.41 43.86
BD AS Dhaka~Dakka 90.41 23.81
BE EU Brussels~Brüksel 4.35 50.85
BF AF Ouagadougou~Vagadugu -1.52 12.37
BG EU Sofia~Sofya 23.32 42.70
BI AF Gitega 29.92 -3.43
BJ AF Porto-Novo 2.60 6.50
BN AS Bandar Seri Begawan 114.94 4.89
BO SA Sucre -65.26 -19.04 !
BR SA Brasilia -47.88 -15.79
BS NA Nassau -77.34 25.06
BT AS Thimphu 89.64 27.47
BW AF Gaborone 25.91 -24.65
BY EU Minsk 27.57 53.90
BZ NA Belmopan -88.77 17.25
CA NA Ottawa -75.70 45.42
CD AF Kinshasa~Kinşasa 15.31 -4.32
CF AF Bangui 18.56 4.37
CG AF Brazzaville~Brazavil 15.27 -4.26
CH EU Bern 7.45 46.95
CI AF Yamoussoukro -5.28 6.82
CL SA Santiago -70.65 -33.46
CM AF Yaoundé~Yaounde 11.52 3.87
CN AS Beijing~Pekin 116.40 39.90
CO SA Bogotá~Bogota -74.08 4.61
CR NA San José~San Jose -84.09 9.93
CU NA Havana -82.37 23.13
CY AS Nicosia~Lefkoşa 33.36 35.17
CZ EU Prague~Prag 14.42 50.08
DE EU Berlin 13.40 52.52
DJ AF Djibouti~Cibuti 43.15 11.59
DK EU Copenhagen~Kopenhag 12.57 55.68
DO NA Santo Domingo -69.93 18.49
DZ AF Algiers~Cezayir 3.06 36.75
EC SA Quito -78.47 -0.18
EE EU Tallinn 24.75 59.44
EG AF Cairo~Kahire 31.24 30.04
EH AF - -13.20 27.15 !t
ER AF Asmara 38.93 15.32
ES EU Madrid -3.70 40.42
ET AF Addis Ababa 38.75 9.03
FI EU Helsinki 24.94 60.17
FJ OC Suva 178.44 -18.14
FK SA Stanley -57.85 -51.70 t
FR EU Paris 2.35 48.86
GA AF Libreville 9.45 0.39
GB EU London~Londra -0.13 51.51
GE AS Tbilisi~Tiflis 44.79 41.72
GH AF Accra~Akra -0.19 5.60
GL NA Nuuk -51.72 64.18 t
GM AF Banjul -16.58 13.45
GN AF Conakry~Konakri -13.68 9.54
GQ AF Malabo 8.78 3.75 !
GR EU Athens~Atina 23.73 37.98
GT NA Guatemala City~Guatemala -90.51 14.63
GW AF Bissau -15.60 11.86
GY SA Georgetown -58.16 6.80
HN NA Tegucigalpa -87.21 14.08
HR EU Zagreb 15.98 45.81
HT NA Port-au-Prince -72.34 18.54
HU EU Budapest~Budapeşte 19.04 47.50
ID AS Jakarta~Cakarta 106.85 -6.21 !
IE EU Dublin -6.26 53.35
IL AS Jerusalem (disputed)~Kudüs (tartışmalı) 35.22 31.78 !
IN AS New Delhi~Yeni Delhi 77.21 28.61
IQ AS Baghdad~Bağdat 44.37 33.31
IR AS Tehran~Tahran 51.39 35.69
IS EU Reykjavik~Reykjavik -21.94 64.15
IT EU Rome~Roma 12.50 41.90
JM NA Kingston -76.79 17.97
JO AS Amman 35.93 31.95
JP AS Tokyo 139.69 35.69
KE AF Nairobi 36.82 -1.29
KG AS Bishkek~Bişkek 74.59 42.87
KH AS Phnom Penh 104.92 11.56
KP AS Pyongyang 125.75 39.03
KR AS Seoul~Seul 126.98 37.57
KW AS Kuwait City~Kuveyt 47.98 29.37
KZ AS Astana 71.43 51.13
LA AS Vientiane 102.60 17.97
LB AS Beirut~Beyrut 35.50 33.89
LK AS Sri Jayawardenepura Kotte 79.89 6.89 !
LR AF Monrovia -10.80 6.30
LS AF Maseru 27.48 -29.31
LT EU Vilnius 25.28 54.69
LU EU Luxembourg~Lüksemburg 6.13 49.61
LV EU Riga 24.11 56.95
LY AF Tripoli~Trablus 13.18 32.89
MA AF Rabat -6.84 34.02
MD EU Chișinău~Kişinev 28.86 47.01
ME EU Podgorica~Podgoritsa 19.26 42.44
MG AF Antananarivo 47.52 -18.91
MK EU Skopje~Üsküp 21.43 41.99
ML AF Bamako -8.00 12.64
MM AS Naypyidaw~Nepido 96.13 19.76
MN AS Ulaanbaatar~Ulan Batur 106.91 47.92
MR AF Nouakchott~Nuakşot -15.98 18.08
MW AF Lilongwe 33.79 -13.97
MX NA Mexico City~Meksiko -99.13 19.43
MY AS Kuala Lumpur 101.69 3.14
MZ AF Maputo 32.58 -25.97
NA AF Windhoek 17.08 -22.56
NC OC Nouméa~Noumea 166.45 -22.27 t
NE AF Niamey 2.11 13.51
NG AF Abuja 7.49 9.06
NI NA Managua -86.25 12.14
NL EU Amsterdam 4.90 52.37
NO EU Oslo 10.75 59.91
NP AS Kathmandu~Katmandu 85.32 27.72
NZ OC Wellington 174.78 -41.29
OM AS Muscat~Maskat 58.41 23.59
PA NA Panama City~Panama -79.52 8.98
PE SA Lima -77.04 -12.05
PG OC Port Moresby 147.18 -9.44
PH AS Manila 120.98 14.60
PK AS Islamabad~İslamabad 73.05 33.68
PL EU Warsaw~Varşova 21.01 52.23
PR NA San Juan -66.11 18.47 t
PS AS Ramallah (seat of government)~Ramallah (yönetim merkezi) 35.20 31.90 !
PT EU Lisbon~Lizbon -9.14 38.72
PY SA Asunción~Asuncion -57.58 -25.26
QA AS Doha 51.53 25.29
RO EU Bucharest~Bükreş 26.10 44.43
RS EU Belgrade~Belgrad 20.45 44.79
RU EU Moscow~Moskova 37.62 55.76
RW AF Kigali 30.06 -1.94
SA AS Riyadh~Riyad 46.68 24.71
SB OC Honiara 159.95 -9.43
SD AF Khartoum~Hartum 32.53 15.50
SE EU Stockholm 18.07 59.33
SI EU Ljubljana 14.51 46.06
SK EU Bratislava 17.11 48.15
SL AF Freetown -13.23 8.48
SN AF Dakar -17.44 14.69
SO AF Mogadishu~Mogadişu 45.32 2.05
SR SA Paramaribo -55.17 5.85
SS AF Juba~Cuba 31.58 4.85
SV NA San Salvador -89.19 13.69
SY AS Damascus~Şam 36.29 33.51
SZ AF Mbabane 31.13 -26.32
TD AF N'Djamena~Encemine 15.04 12.13
TF AF - 69.20 -49.35 !t
TG AF Lomé~Lome 1.22 6.13
TH AS Bangkok 100.50 13.76
TJ AS Dushanbe~Duşanbe 68.79 38.56
TL AS Dili 125.57 -8.56
TM AS Ashgabat~Aşkabat 58.38 37.95
TN AF Tunis~Tunus 10.18 36.81
TR AS Ankara 32.85 39.93
TT NA Port of Spain -61.52 10.65
TW AS Taipei 121.56 25.03 !
TZ AF Dodoma 35.74 -6.17
UA EU Kyiv~Kiev 30.52 50.45
UG AF Kampala 32.58 0.35
US NA Washington, D.C. -77.04 38.91
UY SA Montevideo -56.16 -34.90
UZ AS Tashkent~Taşkent 69.24 41.30
VE SA Caracas~Karakas -66.90 10.48
VN AS Hanoi 105.83 21.03
VU OC Port Vila 168.32 -17.73
XK EU Pristina~Priştine 21.17 42.66
YE AS Sanaa~Sana 44.21 15.35
ZA AF Pretoria 28.19 -25.75 !
ZM AF Lusaka 28.28 -15.42
ZW AF Harare 31.05 -17.83
x-N.Cyprus AS Nicosia~Lefkoşa 33.36 35.19 !t
x-Somaliland AF Hargeisa 44.06 9.56 !t`;

export const PLACES = Object.fromEntries(rows.trim().split("\n").map((row) => {
  const [, id, continent, city, lon, lat, mark = ""] = row.match(/^(\S+) (\S\S) (.+?) (-?[\d.]+) (-?[\d.]+)(?: ([!t]+))?$/);
  const [en, tr = en] = city.split("~");
  return [id.replace("N.Cyprus", "N. Cyprus"), { continent, capital: city === "-" ? null : { en, tr }, lon: Number(lon), lat: Number(lat), ask: !mark, territory: mark.includes("t") }];
}));

// Countries with land on a second continent too.
export const TWO_SIDED = { TR: "EU", RU: "AS", KZ: "EU", EG: "AS" };
// Known to most classes: the first round of questions.
export const WELL_KNOWN = "TR DE FR IT ES GB GR RU UA PL NL BE SE NO FI PT CH AT BG RO IR IQ SY EG SA CN JP IN KR PK AZ GE KZ UZ US CA MX BR AR CL PE CO VE CU AU NZ MA DZ TN LY NG KE ET MG SD SO VN TH PH ID MN IS IE HU CZ".split(" ");

// Names Intl has in a form schools do not use, or does not have at all.
const named = {
  tr: { CD: "Demokratik Kongo Cumhuriyeti", CG: "Kongo Cumhuriyeti", CI: "Fildişi Sahili", MM: "Myanmar", TL: "Doğu Timor", PS: "Filistin", "x-N. Cyprus": "Kuzey Kıbrıs Türk Cumhuriyeti", "x-Somaliland": "Somaliland" },
  en: { CD: "DR Congo", CG: "Republic of the Congo", MM: "Myanmar", PS: "Palestine", TR: "Türkiye", "x-N. Cyprus": "Northern Cyprus", "x-Somaliland": "Somaliland" },
};
const tools = new Map();
export function countryName(id, lang, locale = lang) {
  const own = named[lang]?.[id] ?? (id.startsWith("x-") ? named.en[id] : null);
  if (own) return own;
  if (!tools.has(locale)) tools.set(locale, new Intl.DisplayNames([locale, "en"], { type: "region" }));
  return tools.get(locale).of(id);
}

// A coarse outline of Antarctica, which the map's drawing leaves out: longitude, latitude.
export const ANTARCTICA = [-180, -78.2, -165, -78.3, -158, -77.8, -150, -76.8, -145, -75.5, -136, -74.5, -125, -73.8, -114, -73.8, -103, -74.6, -100, -72.5, -90, -72.8, -80, -73, -74, -73.4, -68, -72.4, -67.5, -69, -67, -67, -63, -64.8, -57.5, -63.3, -57, -64, -60.5, -66, -61, -69, -61, -73, -62, -75, -58, -76, -50, -77.8, -40, -78, -35, -78, -27, -76.3, -20, -74, -12, -71.5, 0, -70, 10, -70.2, 20, -70, 30, -69.5, 39, -69, 45, -67.7, 52, -65.9, 57, -66.7, 65, -67.7, 70, -68.5, 73, -69.8, 78, -68.5, 87, -66.8, 95, -66.5, 102, -65.8, 110, -66.3, 120, -66.9, 130, -66.2, 137, -66.4, 145, -67.2, 153, -68.5, 160, -69.7, 166, -70.6, 171, -71.5, 169, -74, 165, -75.5, 166, -77.5, 180, -78.2];

export const CONTINENTS = {
  EU: { tr: "Avrupa", en: "Europe", at: [20, 50], color: "#a78bfa" }, AS: { tr: "Asya", en: "Asia", at: [90, 45], color: "#fbbf24" }, AF: { tr: "Afrika", en: "Africa", at: [20, 5], color: "#fb923c" },
  NA: { tr: "Kuzey Amerika", en: "North America", at: [-102, 45], color: "#4ade80" }, SA: { tr: "Güney Amerika", en: "South America", at: [-59, -14], color: "#f472b6" }, OC: { tr: "Okyanusya", en: "Oceania", at: [134, -25], color: "#2dd4bf" },
  AN: { tr: "Antarktika", en: "Antarctica", at: [60, -82], color: "#e2e8f0" },
};
export const OCEANS = {
  pacific: { tr: "Büyük Okyanus", en: "Pacific Ocean", at: [-150, 2] }, atlantic: { tr: "Atlas Okyanusu", en: "Atlantic Ocean", at: [-35, 22] }, indian: { tr: "Hint Okyanusu", en: "Indian Ocean", at: [77, -18] },
  arctic: { tr: "Arktik Okyanusu", en: "Arctic Ocean", at: [0, 84] }, southern: { tr: "Güney Okyanusu", en: "Southern Ocean", at: [-110, -63] },
};
