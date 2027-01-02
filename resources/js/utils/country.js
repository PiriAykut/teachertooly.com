// The country this device is in, without asking anyone: from its time zone (which follows where it
// is), and when that says nothing, from the region of the browser's language ("de-AT").

// country, then its time zones: the capital's first. Old and new names of a zone are both here.
const places = { A: "America", E: "Europe", S: "Asia", F: "Africa", P: "Pacific", L: "Atlantic" };
const rows = `
AD E/Andorra|AE S/Dubai|AF S/Kabul|AG A/Antigua|AI A/Anguilla|AL E/Tirane|AM S/Yerevan|AO F/Luanda
AR A/Argentina/Buenos_Aires A/Argentina/La_Rioja A/Argentina/Rio_Gallegos A/Argentina/Salta A/Argentina/San_Juan A/Argentina/San_Luis A/Argentina/Tucuman A/Argentina/Ushuaia A/Buenos_Aires A/Catamarca A/Cordoba A/Jujuy A/Mendoza A/Argentina/Catamarca A/Argentina/Cordoba A/Argentina/Jujuy A/Argentina/Mendoza
AS P/Pago_Pago|AT E/Vienna
AU Australia/Sydney Antarctica/Macquarie Australia/Adelaide Australia/Brisbane Australia/Broken_Hill Australia/Darwin Australia/Eucla Australia/Hobart Australia/Lindeman Australia/Lord_Howe Australia/Melbourne Australia/Perth
AW A/Aruba|AX E/Mariehamn|AZ S/Baku|BA E/Sarajevo|BB A/Barbados|BD S/Dhaka|BE E/Brussels|BF F/Ouagadougou|BG E/Sofia|BH S/Bahrain|BI F/Bujumbura|BJ F/Porto-Novo
BL A/St_Barthelemy|BM L/Bermuda|BN S/Brunei|BO A/La_Paz|BQ A/Kralendijk
BR A/Sao_Paulo A/Araguaina A/Bahia A/Belem A/Boa_Vista A/Campo_Grande A/Cuiaba A/Eirunepe A/Fortaleza A/Maceio A/Manaus A/Noronha A/Porto_Velho A/Recife A/Rio_Branco A/Santarem
BS A/Nassau|BT S/Thimphu|BW F/Gaborone|BY E/Minsk|BZ A/Belize
CA A/Toronto A/Blanc-Sablon A/Cambridge_Bay A/Coral_Harbour A/Creston A/Dawson A/Dawson_Creek A/Edmonton A/Fort_Nelson A/Glace_Bay A/Goose_Bay A/Halifax A/Inuvik A/Iqaluit A/Moncton A/Rankin_Inlet A/Regina A/Resolute A/St_Johns A/Swift_Current A/Vancouver A/Whitehorse A/Winnipeg A/Atikokan
CC Indian/Cocos|CD F/Kinshasa F/Lubumbashi|CF F/Bangui|CG F/Brazzaville|CH E/Zurich|CI F/Abidjan|CK P/Rarotonga|CL A/Santiago A/Coyhaique A/Punta_Arenas P/Easter
CM F/Douala|CN S/Shanghai S/Urumqi|CO A/Bogota|CR A/Costa_Rica|CU A/Havana|CV L/Cape_Verde|CW A/Curacao|CX Indian/Christmas|CY S/Nicosia S/Famagusta|CZ E/Prague
DE E/Berlin E/Busingen|DJ F/Djibouti|DK E/Copenhagen|DM A/Dominica|DO A/Santo_Domingo|DZ F/Algiers|EC A/Guayaquil P/Galapagos|EE E/Tallinn|EG F/Cairo|EH F/El_Aaiun
ER F/Asmera F/Asmara|ES E/Madrid F/Ceuta L/Canary|ET F/Addis_Ababa|FI E/Helsinki|FJ P/Fiji|FK L/Stanley|FM P/Pohnpei P/Kosrae P/Ponape P/Truk P/Chuuk|FO L/Faeroe L/Faroe
FR E/Paris|GA F/Libreville|GB E/London|GD A/Grenada|GE S/Tbilisi|GF A/Cayenne|GG E/Guernsey|GH F/Accra|GI E/Gibraltar
GL A/Nuuk A/Danmarkshavn A/Godthab A/Scoresbysund A/Thule|GM F/Banjul|GN F/Conakry|GP A/Guadeloupe|GQ F/Malabo|GR E/Athens|GS L/South_Georgia|GT A/Guatemala|GU P/Guam
GW F/Bissau|GY A/Guyana|HK S/Hong_Kong|HN A/Tegucigalpa|HR E/Zagreb|HT A/Port-au-Prince|HU E/Budapest|ID S/Jakarta S/Jayapura S/Makassar S/Pontianak|IE E/Dublin
IL S/Jerusalem|IM E/Isle_of_Man|IN S/Calcutta S/Kolkata|IO Indian/Chagos|IQ S/Baghdad|IR S/Tehran|IS L/Reykjavik|IT E/Rome|JE E/Jersey|JM A/Jamaica|JO S/Amman|JP S/Tokyo
KE F/Nairobi|KG S/Bishkek|KH S/Phnom_Penh|KI P/Tarawa P/Enderbury P/Kiritimati P/Kanton|KM Indian/Comoro|KN A/St_Kitts|KP S/Pyongyang|KR S/Seoul|KW S/Kuwait|KY A/Cayman
KZ S/Almaty S/Aqtau S/Aqtobe S/Atyrau S/Oral S/Qostanay S/Qyzylorda|LA S/Vientiane|LB S/Beirut|LC A/St_Lucia|LI E/Vaduz|LK S/Colombo|LR F/Monrovia|LS F/Maseru|LT E/Vilnius
LU E/Luxembourg|LV E/Riga|LY F/Tripoli|MA F/Casablanca|MC E/Monaco|MD E/Chisinau|ME E/Podgorica|MF A/Marigot|MG Indian/Antananarivo|MH P/Majuro P/Kwajalein|MK E/Skopje
ML F/Bamako|MM S/Rangoon S/Yangon|MN S/Ulaanbaatar S/Hovd|MO S/Macau|MP P/Saipan|MQ A/Martinique|MR F/Nouakchott|MS A/Montserrat|MT E/Malta|MU Indian/Mauritius
MV Indian/Maldives|MW F/Blantyre
MX A/Mexico_City A/Bahia_Banderas A/Cancun A/Chihuahua A/Ciudad_Juarez A/Hermosillo A/Matamoros A/Mazatlan A/Merida A/Monterrey A/Ojinaga A/Tijuana
MY S/Kuala_Lumpur S/Kuching|MZ F/Maputo|NA F/Windhoek|NC P/Noumea|NE F/Niamey|NF P/Norfolk|NG F/Lagos|NI A/Managua|NL E/Amsterdam|NO E/Oslo|NP S/Katmandu S/Kathmandu
NR P/Nauru|NU P/Niue|NZ P/Auckland P/Chatham|OM S/Muscat|PA A/Panama|PE A/Lima|PF P/Tahiti P/Gambier P/Marquesas|PG P/Port_Moresby P/Bougainville|PH S/Manila|PK S/Karachi
PL E/Warsaw|PM A/Miquelon|PN P/Pitcairn|PR A/Puerto_Rico|PS S/Hebron S/Gaza|PT E/Lisbon L/Azores L/Madeira|PW P/Palau|PY A/Asuncion|QA S/Qatar|RE Indian/Reunion
RO E/Bucharest|RS E/Belgrade
RU E/Moscow S/Anadyr S/Barnaul S/Chita S/Irkutsk S/Kamchatka S/Khandyga S/Krasnoyarsk S/Magadan S/Novokuznetsk S/Novosibirsk S/Omsk S/Sakhalin S/Srednekolymsk S/Tomsk S/Ust-Nera S/Vladivostok S/Yakutsk S/Yekaterinburg E/Astrakhan E/Kaliningrad E/Kirov E/Samara E/Saratov E/Ulyanovsk E/Volgograd
RW F/Kigali|SA S/Riyadh|SB P/Guadalcanal|SC Indian/Mahe|SD F/Khartoum|SE E/Stockholm|SG S/Singapore|SH L/St_Helena|SI E/Ljubljana|SJ Arctic/Longyearbyen|SK E/Bratislava
SL F/Freetown|SM E/San_Marino|SN F/Dakar|SO F/Mogadishu|SR A/Paramaribo|SS F/Juba|ST F/Sao_Tome|SV A/El_Salvador|SX A/Lower_Princes|SY S/Damascus|SZ F/Mbabane
TC A/Grand_Turk|TD F/Ndjamena|TF Indian/Kerguelen|TG F/Lome|TH S/Bangkok|TJ S/Dushanbe|TK P/Fakaofo|TL S/Dili|TM S/Ashgabat|TN F/Tunis|TO P/Tongatapu|TR E/Istanbul
TT A/Port_of_Spain|TV P/Funafuti|TW S/Taipei|TZ F/Dar_es_Salaam|UA E/Kiev E/Simferopol E/Kyiv|UG F/Kampala
UM P/Midway P/Wake|US A/New_York A/Adak A/Anchorage A/Boise A/Chicago A/Denver A/Detroit A/Indiana/Knox A/Indiana/Marengo A/Indiana/Petersburg A/Indiana/Tell_City A/Indiana/Vevay A/Indiana/Vincennes A/Indiana/Winamac A/Indianapolis A/Juneau A/Kentucky/Monticello A/Los_Angeles A/Louisville A/Menominee A/Metlakatla A/Nome A/North_Dakota/Beulah A/North_Dakota/Center A/North_Dakota/New_Salem A/Phoenix A/Sitka A/Yakutat P/Honolulu A/Indiana/Indianapolis A/Kentucky/Louisville
UY A/Montevideo|UZ S/Tashkent S/Samarkand|VA E/Vatican|VC A/St_Vincent|VE A/Caracas|VG A/Tortola|VI A/St_Thomas|VN S/Saigon S/Ho_Chi_Minh|VU P/Efate|WF P/Wallis|WS P/Apia
YE S/Aden|YT Indian/Mayotte|ZA F/Johannesburg|ZM F/Lusaka|ZW F/Harare`;
const zonesOf = Object.fromEntries(rows.trim().split(/[|\n]/).map((row) => {
  const [id, ...zones] = row.split(" ");
  return [id, zones.map((zone) => zone.replace(/^([A-Z])\//, (_, part) => `${places[part]}/`))];
}));
export const zoneOf = (country) => zonesOf[country]?.[0] ?? null;
const countryOfZone = (zone) => Object.keys(zonesOf).find((id) => zonesOf[id].includes(zone)) ?? null;
export const userZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null; } catch { return null; } };

const regionOf = (tag, likely = false) => { try { const one = new Intl.Locale(tag); return (likely ? one.maximize() : one).region ?? null; } catch { return null; } };
// null when neither the time zone nor the language names a country.
export function knownCountry(zone = userZone(), tags = navigator.languages?.length ? navigator.languages : [navigator.language]) {
  return countryOfZone(zone) ?? tags.map((tag) => regionOf(tag)).find((id) => /^[A-Z]{2}$/.test(id ?? "")) ?? null;
}
// Always a country: at the last, the one where most speak the language.
export const userCountry = (lang = "en") => knownCountry() ?? regionOf(lang, true) ?? "US";

const tools = new Map();
export function regionName(id, locale) {
  try {
    if (!tools.has(locale)) tools.set(locale, new Intl.DisplayNames([locale, "en"], { type: "region" }));
    return tools.get(locale).of(id);
  } catch {
    return id;
  }
}
// Every word with a capital, as on all labels: "Türk Lirası".
export const titled = (text, locale) => text.replace(/(^|[\s(-])(\p{Ll})/gu, (_, before, letter) => before + letter.toLocaleUpperCase(locale));
