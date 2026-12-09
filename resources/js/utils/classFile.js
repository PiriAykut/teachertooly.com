// Students from an Excel (.xlsx) or CSV file, read here in the browser: the file itself is
// never sent anywhere. Each student becomes one line, "number name" when the file has school
// numbers, otherwise just the name.

const MAX_BYTES = 5 * 1024 * 1024;

const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/[._:]/g, " ").replace(/\s+/g, " ").trim();

// Column titles, folded. "Sıra no" is only the row's place in the list, never the school number.
const TITLES = {
  order: /^(s|sira)( no| numarasi)?$|^#$|^no sira$/,
  number: /^((okul|ogrenci) ?)?(no|numara|numarasi|nu)$|^(school|student|roll)? ?(no|number|id)$/,
  full: /^(ogrenci(nin)? )?(adi? ?(ve )?soyadi?|isim( soyisim)?)$|^(full |student |student's )?name$|^ogrenci$|^nombre completo$/,
  first: /^(ogrenci )?(adi?)$|^first ?name$|^nombre$|^vorname$|^prenom$/,
  last: /^(ogrenci )?soyadi?$|^(last|sur) ?name$|^apellidos?$|^nachname$|^nom$/,
};

// The template's two titles (and its file name) in each language of the site. A filled-in
// template is recognised by them, whatever language the page is in when it is uploaded.
const TEMPLATE = {
  en: ["School number", "Full name", "class-list"],
  tr: ["Okul No", "Ad Soyad", "sinif-listesi"],
  es: ["Número escolar", "Nombre completo", "lista-de-clase"],
  de: ["Schülernummer", "Vor- und Nachname", "klassenliste"],
  fr: ["Numéro d'élève", "Nom et prénom", "liste-de-classe"],
  pt: ["Número escolar", "Nome completo", "lista-da-turma"],
  ru: ["Номер ученика", "Имя и фамилия", "spisok-klassa"],
  ar: ["الرقم المدرسي", "الاسم الكامل", "class-list"],
  hi: ["स्कूल नंबर", "पूरा नाम", "class-list"],
  bn: ["স্কুল নম্বর", "পুরো নাম", "class-list"],
  id: ["Nomor induk", "Nama lengkap", "daftar-kelas"],
  ur: ["اسکول نمبر", "پورا نام", "class-list"],
  ja: ["学籍番号", "氏名", "class-list"],
  it: ["Numero di matricola", "Nome e cognome", "elenco-classe"],
  nl: ["Leerlingnummer", "Volledige naam", "klassenlijst"],
};
const TEMPLATE_TITLES = new Map(Object.values(TEMPLATE).flatMap(([number, full]) => [[fold(number), "number"], [fold(full), "full"]]));

const kindOf = (cell) => TEMPLATE_TITLES.get(fold(cell)) ?? Object.keys(TITLES).find((kind) => TITLES[kind].test(fold(cell)));

// The title row, looked for near the top (school lists often start with the school's name).
function findHeader(rows) {
  for (let at = 0; at < Math.min(rows.length, 15); at += 1) {
    const columns = {};
    rows[at].forEach((cell, index) => {
      const kind = kindOf(cell);
      if (kind && columns[kind] === undefined) columns[kind] = index;
    });
    if (columns.full !== undefined || columns.first !== undefined) return { at, columns };
  }
  return null;
}

const isNumber = (cell) => /^\d{1,12}$/.test(cell);
const isName = (cell) => /\p{L}/u.test(cell);

// Without titles: letters are the name, and a column of digits that is not just 1, 2, 3…
// is the school number.
function guessColumns(rows) {
  const width = Math.max(...rows.map((row) => row.length));
  const columns = { names: [] };
  for (let index = 0; index < width; index += 1) {
    const cells = rows.map((row) => row[index] ?? "").filter(Boolean);
    if (!cells.length) continue;
    if (cells.every(isNumber)) {
      const counting = cells.every((cell, i) => Number(cell) === i + 1);
      if (!counting && columns.number === undefined) columns.number = index;
    } else if (cells.filter(isName).length >= cells.length / 2) columns.names.push(index);
  }
  return columns;
}

export function studentsFrom(table) {
  const rows = table.map((row) => Array.from(row, (cell) => String(cell ?? "").replace(/\s+/g, " ").trim())).filter((row) => row.some(Boolean));
  if (!rows.length) return [];
  const header = findHeader(rows);
  const body = header ? rows.slice(header.at + 1) : rows;
  if (!body.length) return [];
  const columns = header ? header.columns : guessColumns(body);
  const nameColumns = header
    ? (columns.full !== undefined ? [columns.full] : [columns.first, columns.last].filter((index) => index !== undefined))
    : columns.names;
  return body.map((row) => {
    const name = nameColumns.map((index) => row[index] ?? "").filter(isName).join(" ");
    const number = columns.number === undefined ? "" : (row[columns.number] ?? "").replace(/\.0+$/, "");
    if (!name) return "";
    return (isNumber(number) ? `${number} ${name}` : name).slice(0, 120);
  }).filter(Boolean);
}

export function csvRows(text) {
  const firstLine = text.slice(0, text.indexOf("\n") + 1 || text.length);
  const separator = [";", "\t", ","].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = [[""]];
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const row = rows.at(-1);
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { row[row.length - 1] += '"'; i += 1; } else if (char === '"') quoted = false;
      else row[row.length - 1] += char;
    } else if (char === '"') quoted = true;
    else if (char === separator) row.push("");
    else if (char === "\n") rows.push([""]);
    else if (char !== "\r") row[row.length - 1] += char;
  }
  return rows;
}

// Excel in Turkish saves CSV in the Windows code page, not in UTF-8.
function textOf(bytes) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1254").decode(bytes);
  }
}

// The first sheet of an .xlsx file (a zip of XML files) as rows of texts.
async function xlsxRows(bytes) {
  const { unzipSync, strFromU8 } = await import("fflate");
  const files = unzipSync(bytes, { filter: (file) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(file.name) && file.originalSize < 20 * 1024 * 1024 });
  const xml = (name) => (files[name] ? new DOMParser().parseFromString(strFromU8(files[name]), "application/xml") : null);
  const all = (node, tag) => (node ? [...node.getElementsByTagNameNS("*", tag)] : []);

  const sheet = all(xml("xl/workbook.xml"), "sheet")[0];
  const link = sheet?.getAttribute("r:id");
  const target = all(xml("xl/_rels/workbook.xml.rels"), "Relationship").find((item) => item.getAttribute("Id") === link)?.getAttribute("Target");
  const path = target ? (target.startsWith("/") ? target.slice(1) : `xl/${target}`) : "xl/worksheets/sheet1.xml";
  const page = xml(path);
  if (!page) throw new Error("no sheet");

  // A text may be in pieces (bold parts); phonetic guides (rPh) are not part of it.
  const joined = (node) => all(node, "t").filter((t) => t.parentNode.localName !== "rPh").map((t) => t.textContent).join("");
  const shared = all(xml("xl/sharedStrings.xml"), "si").map(joined);
  return all(page, "row").map((row) => {
    const cells = [];
    all(row, "c").forEach((cell, position) => {
      const letters = (cell.getAttribute("r") ?? "").match(/^[A-Z]+/)?.[0];
      const index = letters ? [...letters].reduce((n, letter) => n * 26 + letter.charCodeAt(0) - 64, 0) - 1 : position;
      const type = cell.getAttribute("t");
      const value = all(cell, "v")[0]?.textContent ?? "";
      cells[index] = type === "s" ? shared[Number(value)] ?? "" : type === "inlineStr" ? joined(cell) : value;
    });
    return cells;
  });
}

// Gives the students of a file; fails with "old" for the old .xls format and "bad" for a
// file that cannot be read.
export async function readClassFile(file) {
  if (file.size > MAX_BYTES) throw new Error("bad");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const zip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  // The old binary Excel format starts like this.
  if (bytes[0] === 0xd0 && bytes[1] === 0xcf) throw new Error("old");
  try {
    return studentsFrom(zip ? await xlsxRows(bytes) : csvRows(textOf(bytes).replace(/^\uFEFF/, "")));
  } catch {
    throw new Error("bad");
  }
}

const escape = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// "A", "B", … "Z", "AA" for the column at this place (from 0).
const columnName = (index) => (index < 26 ? "" : columnName(Math.floor(index / 26) - 1)) + String.fromCharCode(65 + (index % 26));

// A one-sheet .xlsx file. `rows[0]` is the title row (bold, stays while scrolling, as do the
// first `fixed` columns); numbers stay numbers. `widths` are the column widths.
export async function xlsxBytes(rows, widths, fixed = 0) {
  const { zipSync, strToU8 } = await import("fflate");
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rels = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const type = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  const links = (items) => `${head}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${items
    .map(([kind, target], i) => `<Relationship Id="rId${i + 1}" Type="${rels}/${kind}" Target="${target}"/>`).join("")}</Relationships>`;
  const cell = (value, column, row) => {
    const ref = `${columnName(column)}${row + 1}`;
    const style = row === 0 ? ' s="1"' : "";
    if (typeof value === "number") return `<c r="${ref}"${style}><v>${value}</v></c>`;
    return value === "" || value == null ? "" : `<c r="${ref}" t="inlineStr"${style}><is><t>${escape(value)}</t></is></c>`;
  };
  const pane = fixed ? ` xSplit="${fixed}" ySplit="1" topLeftCell="${columnName(fixed)}2" activePane="bottomRight"` : ' ySplit="1" topLeftCell="A2" activePane="bottomLeft"';
  const cols = widths.map((width, i) => `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`).join("");
  const data = rows.map((row, r) => `<row r="${r + 1}">${row.map((value, c) => cell(value, c, r)).join("")}</row>`).join("");
  const files = {
    "[Content_Types].xml": `${head}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    "_rels/.rels": links([["officeDocument", "xl/workbook.xml"]]),
    "xl/workbook.xml": `${head}<workbook xmlns="${main}" xmlns:r="${rels}"><sheets><sheet name="TeacherTooly" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": links([["worksheet", "worksheets/sheet1.xml"], ["styles", "styles.xml"]]),
    "xl/styles.xml": `${head}<styleSheet xmlns="${main}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    "xl/worksheets/sheet1.xml": `${head}<worksheet xmlns="${main}"><sheetViews><sheetView workbookViewId="0"><pane${pane} state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>${cols}</cols><sheetData>${data}</sheetData></worksheet>`,
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, text]) => [path, strToU8(text)])));
}

export function downloadXlsx(name, bytes) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// The "school number" and "full name" titles in the page's language.
export const studentTitles = (lang) => (TEMPLATE[lang] ?? TEMPLATE.en).slice(0, 2);

// The empty template: the two titles in bold and nothing else, so no sample student can end
// up in a class by mistake. Gives back { name, bytes }.
export async function classTemplate(lang) {
  const [number, full, file] = TEMPLATE[lang] ?? TEMPLATE.en;
  return { name: `${file}.xlsx`, bytes: await xlsxBytes([[number, full]], [18, 40]) };
}
